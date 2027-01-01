
from django.shortcuts import render, redirect
from django.conf import settings
from django.contrib import messages
from app.models import *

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

        if not phone_number:
            return redirect('checkin_home')

        return redirect('checkin_result', phone_number=phone_number)

    return redirect('checkin_home')




def checkin_result(request, phone_number):
    if not request.session.get('checkin_login'):
        return redirect('checkin_login')

    registration = BizconRegistration.objects.filter(
        phone_number=phone_number
    ).first()

    if not registration:
        return render(request, 'checkin/result.html', {
            'error': 'Registration not found',
            'phone_number': phone_number
        })

    session_key = f'checkin_members_{registration.id}'
    assigned_members = request.session.get(session_key, {})

    # Member QR scanner assignment
    if request.method == 'POST':

        member_key = request.POST.get('member_key', '').strip()
        scanner_code = request.POST.get('scanner_code', '').strip()

        valid_members = ['registrar']

        valid_members += [
            f'adult_{i}'
            for i in range(1, registration.adults_count + 1)
        ]

        valid_members += [
            f'kid_{i}'
            for i in range(1, registration.kids_count + 1)
        ]

        if member_key not in valid_members:
            messages.error(request, 'Invalid member.')
            return redirect('checkin_result', phone_number=phone_number)

        # Prevent assigning another scanner to an already assigned member
        if assigned_members.get(member_key):
            messages.error(request, 'This member already has a scanner.')
            return redirect('checkin_result', phone_number=phone_number)

        try:
            scanner = Scanner_db.objects.get(label=scanner_code)
        except Scanner_db.DoesNotExist:
            messages.error(request, 'Invalid scanner QR.')
            return redirect('checkin_result', phone_number=phone_number)

        # Prevent scanner already assigned to another registration
        if scanner.registration_id and scanner.registration_id != registration.id:
            messages.error(request, 'Scanner already assigned to another registration.')
            return redirect('checkin_result', phone_number=phone_number)

        # Prevent same scanner being used for another member
        if scanner_code in assigned_members.values():
            messages.error(request, 'This scanner is already assigned.')
            return redirect('checkin_result', phone_number=phone_number)

        # Save registration in existing ForeignKey
        # Save registration and check-in status
        scanner.registration = registration
        scanner.is_registered = True
        scanner.registration_completed = True

        scanner.save(update_fields=[
            'registration',
            'is_registered',
            'registration_completed'
        ])

        # Temporary member mapping
        assigned_members[member_key] = scanner_code
        request.session[session_key] = assigned_members

        messages.success(request, 'Scanner assigned successfully.')

        return redirect('checkin_result', phone_number=phone_number)

    # Prepare member list with actual Scanner objects
    members = []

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

    for member in member_details:

        scanner_code = assigned_members.get(member['key'])

        scanner = None

        if scanner_code:
            scanner = Scanner_db.objects.filter(
                label=scanner_code
            ).first()

        members.append({
            'key': member['key'],
            'label': member['label'],
            'scanner': scanner,
            'scanner_image': (
                scanner.qrcode_image.url
                if scanner and scanner.qrcode_image
                else None
            )
        })

    return render(request, 'checkin/result.html', {
        'registration': registration,
        'members': members,
        'phone_number': phone_number
    })
