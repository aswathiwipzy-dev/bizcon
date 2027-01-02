
from django.shortcuts import render, redirect
from django.conf import settings
from django.contrib import messages
from django.utils import timezone
from django.http import JsonResponse
from app.models import Scanner_db


def food_login(request):

    if request.method == 'POST':

        password = request.POST.get('password')

        if password == settings.PASSWORD:
            request.session['food_login'] = True
            return redirect('food_home')

        return render(request, 'food/login.html', {
            'error': 'Invalid password'
        })

    return render(request, 'food/login.html')


def food_home(request):

    if not request.session.get('food_login'):
        return redirect('food_login')

    if request.method == 'POST':

        scanner_id = request.POST.get('scanner_id', '').strip()

        is_ajax = request.headers.get(
            'X-Requested-With'
        ) == 'XMLHttpRequest'

        def send_response(success, message, status=200):
            if is_ajax:
                return JsonResponse({
                    'success': success,
                    'message': message
                }, status=status)

            if success:
                messages.success(request, message)
            else:
                messages.error(request, message)

            return redirect('food_home')

        if not scanner_id:
            return send_response(
                False,
                'Please enter Scanner ID.',
                400
            )

        try:
            scanner = Scanner_db.objects.select_related(
                'registration'
            ).get(label=scanner_id)

        except Scanner_db.DoesNotExist:
            return send_response(
                False,
                'Invalid Scanner ID.',
                404
            )

        if not scanner.registration:
            return send_response(
                False,
                'This Scanner ID is not assigned to any participant.',
                400
            )

        if scanner.food_taken:
            return send_response(
                False,
                'Food Already Taken!',
                409
            )

        scanner.food_taken = True
        scanner.food_counter_scanned_at = timezone.now()

        scanner.save(update_fields=[
            'food_taken',
            'food_counter_scanned_at'
        ])

        return send_response(
            True,
            f'{scanner.registration.full_name} - Food Taken Successfully!'
        )

    return render(request, 'food/home.html')
