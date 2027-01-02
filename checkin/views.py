from django.shortcuts import render, redirect
from django.conf import settings
from django.contrib import messages
from app.models import *
from django.http import JsonResponse


def checkin_login(request):
    if request.method == 'POST':
        password = request.POST.get('password')

        if password == settings.PASSWORD:
            request.session['checkin_login'] = True
            return redirect('checkin_home')

        return render(request, 'checkin/login.html', {
            'error': 'Invalid password'
        })

    return render(request, 'checkin/login.html')


def checkin_home(request):
    if not request.session.get('checkin_login'):
        return redirect('checkin_login')

    return render(request, 'checkin/home.html')


def checkin_verify(request):
    if not request.session.get('checkin_login'):
        return redirect('checkin_login')

    if request.method == 'POST':
        phone_number = request.POST.get('phone_number', '').strip()

        phone_number = ''.join(
            char for char in phone_number if char.isdigit()
        )

        if len(phone_number) == 12 and phone_number.startswith('91'):
            phone_number = phone_number[2:]

        if len(phone_number) != 10:
            messages.error(request, 'Enter a valid 10-digit phone number.')
            return redirect('checkin_home')

        return redirect('checkin_result', phone_number=phone_number)

    return redirect('checkin_home')


def checkin_result(request, phone_number):

    is_ajax = (
        request.headers.get('X-Requested-With') == 'XMLHttpRequest'
    )

    if not request.session.get('checkin_login'):
        if is_ajax:
            return JsonResponse({
                'success': False,
                'message': 'Session expired. Please login again.'
            }, status=401)

        return redirect('checkin_login')

    registration = BizconRegistration.objects.filter(
        phone_number__in=[
            phone_number,
            f'+91{phone_number}',
            f'+91 {phone_number}',
            f'91{phone_number}'
        ]
    ).first()

    if not registration:
        if is_ajax:
            return JsonResponse({
                'success': False,
                'message': 'Registration not found.'
            }, status=404)

        return render(request, 'checkin/result.html', {
            'error': 'Registration not found',
            'phone_number': phone_number
        })

    session_key = f'checkin_members_{registration.id}'
    assigned_members = request.session.get(session_key, {}).copy()

    member_details = [
        {
            'key': 'registrar',
            'label': 'Registrar'
        }
    ]

    for i in range(1, registration.adults_count + 1):
        member_details.append({
            'key': f'adult_{i}',
            'label': f'Adult {i}'
        })

    for i in range(1, registration.kids_count + 1):
        member_details.append({
            'key': f'kid_{i}',
            'label': f'Kids {i}'
        })

    valid_members = [
        member['key'] for member in member_details
    ]

    def scan_error(message, status=400):
        if is_ajax:
            return JsonResponse({
                'success': False,
                'message': message
            }, status=status)

        messages.error(request, message)

        return redirect(
            'checkin_result',
            phone_number=phone_number
        )

    if request.method == 'POST':

        action = request.POST.get('action', '').strip()
        member_key = request.POST.get('member_key', '').strip()

        # REMOVE / RE-UPLOAD INDIVIDUAL SCANNER
        if action in ['remove', 'reupload']:

            if member_key not in valid_members:
                return scan_error('Invalid member.')

            scanner_code = assigned_members.get(member_key)

            if not scanner_code:
                return scan_error('Scanner not assigned.')

            Scanner_db.objects.filter(
                label=scanner_code,
                registration=registration
            ).update(
                registration=None,
                is_registered=False,
                registration_completed=False
            )

            assigned_members.pop(member_key, None)

            request.session[session_key] = assigned_members
            request.session.modified = True

            if is_ajax:
                return JsonResponse({
                    'success': True,
                    'message': 'Scanner reset successfully.',
                    'member_key': member_key
                })

            return redirect(
                'checkin_result',
                phone_number=phone_number
            )

        # FINAL SUBMIT - PARTIAL REGISTRATION ALLOWED
        if action == 'submit':

            if not assigned_members:
                return scan_error('Please scan at least one member.')

            if is_ajax:
                return JsonResponse({
                    'success': True,
                    'message': 'Participants registered successfully.'
                })

            return redirect('checkin_home')

        # SCAN NEW QR
        scanner_code = request.POST.get(
            'scanner_code', ''
        ).strip()

        if member_key not in valid_members:
            return scan_error('Invalid member.')

        if assigned_members.get(member_key):
            return scan_error(
                'This member already has a scanner.'
            )

        if not scanner_code:
            return scan_error(
                'Please scan or enter Scanner ID.'
            )

        try:
            scanner = Scanner_db.objects.get(label=scanner_code)

        except Scanner_db.DoesNotExist:
            return scan_error('Invalid scanner QR.')

        if scanner.registration_id:
            return scan_error(
                'This scanner is already assigned.'
            )

        if scanner_code in assigned_members.values():
            return scan_error(
                'This scanner is already assigned to another member.'
            )

        scanner.registration = registration
        scanner.is_registered = True
        scanner.registration_completed = True

        scanner.save(update_fields=[
            'registration',
            'is_registered',
            'registration_completed'
        ])

        assigned_members[member_key] = scanner_code

        request.session[session_key] = assigned_members
        request.session.modified = True

        if is_ajax:
            return JsonResponse({
                'success': True,
                'message': 'Scanner assigned successfully.',
                'scanner_id': scanner.label,
                'qr_url': (
                    scanner.qrcode_image.url
                    if scanner.qrcode_image else ''
                ),
                'member_key': member_key
            })

        messages.success(
            request,
            'Scanner assigned successfully.'
        )

        return redirect(
            'checkin_result',
            phone_number=phone_number
        )

    members = []

    for member in member_details:

        scanner_code = assigned_members.get(member['key'])
        scanner = None

        if scanner_code:
            scanner = Scanner_db.objects.filter(
                label=scanner_code,
                registration=registration
            ).first()

        members.append({
            'key': member['key'],
            'label': member['label'],
            'scanner': scanner,
            'scanner_image': (
                scanner.qrcode_image.url
                if scanner and scanner.qrcode_image
                else None
            ),
            'scanner_id': scanner.label if scanner else None
        })

    total_members = len(members)

    registered_members = sum(
        1 for member in members if member['scanner']
    )

    return render(request, 'checkin/result.html', {
        'registration': registration,
        'members': members,
        'phone_number': phone_number,
        'total_members': total_members,
        'registered_members': registered_members,
        'all_registered': (
            total_members > 0 and
            registered_members == total_members
        )
    })