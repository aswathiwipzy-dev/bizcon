from django.shortcuts import render,redirect
from django.contrib.auth import authenticate, login ,logout
from django.views.decorators.csrf import ensure_csrf_cookie
from django.core.paginator import Paginator
from django.contrib import messages
from django.http import JsonResponse
from django.db import IntegrityError
from django.db.models import Q

from .models import BizconRegistration

# Create your views here.

# ==========================================
# PUBLIC REGISTRATION PAGE
# ==========================================

@ensure_csrf_cookie
def home(request):
    return render(request, 'home.html')

# ==========================================
# CHECK DUPLICATE PHONE NUMBER AND EMAIL
# ==========================================

def check_phone_email(request):

    # Get the complete international phone number from AJAX
    phone = request.GET.get('phone', '').strip()
    email = request.GET.get('email', '').strip()

    response = {
        'phone_exists': False,
        'email_exists': False
    }

    # Check duplicate phone number, including older records
    if phone:
        if phone.startswith('+91'):
            # Check both international format and old 10-digit format
            response['phone_exists'] = BizconRegistration.objects.filter(
                phone_number__in=[phone, phone[3:]]
            ).exists()
        else:
            response['phone_exists'] = BizconRegistration.objects.filter(
                phone_number=phone
            ).exists()

    # Check duplicate email address
    if email:
        response['email_exists'] = BizconRegistration.objects.filter(
            email_address__iexact=email
        ).exists()

    return JsonResponse(response)

# ==========================================
# SAVE REGISTRATION DETAILS
# ==========================================

def register(request):

    if request.method == 'POST':

        full_name = request.POST.get('full_name', '').strip()
        country_code = request.POST.get('country_code', '').strip()
        mobile_number = request.POST.get('phone_number', '').strip()
        email = request.POST.get('email_address', '').strip()
        address = request.POST.get('address', '').strip()

        # Allow only country codes available in the registration form
        allowed_country_codes = [
            '+91', '+1', '+44', '+971', '+966', '+974',
            '+965', '+968', '+973', '+61', '+65', '+60', '+94'
        ]

        # Check whether all required fields are provided
        if not all([
            full_name, country_code, mobile_number, email, address
        ]):
            messages.error(request, 'Please fill in all required fields.')
            return redirect('home')

        # Validate selected country code
        if country_code not in allowed_country_codes:
            messages.error(request, 'Please select a valid country code.')
            return redirect('home')

        # Validate mobile number format
        if not mobile_number.isdigit():
            messages.error(request, 'Please enter a valid mobile number.')
            return redirect('home')

        # Indian mobile numbers must contain 10 digits and start with 6-9
        if country_code == '+91':
            if len(mobile_number) != 10 or mobile_number[0] not in '6789':
                messages.error(
                    request,
                    'Please enter a valid 10-digit Indian mobile number.'
                )
                return redirect('home')

        # For other countries, accept 4-15 local digits as a basic check
        elif len(mobile_number) < 4 or len(mobile_number) > 15:
            messages.error(request, 'Please enter a valid mobile number.')
            return redirect('home')

        # Combine country code and mobile number
        full_phone_number = country_code + mobile_number

        # E.164 allows a maximum of 15 digits
        if len(full_phone_number.replace('+', '')) > 15:
            messages.error(request, 'Phone number is too long.')
            return redirect('home')

        # Check duplicate phone number and email
        # Check duplicate phone number, including older Indian records
        if country_code == '+91':
            phone_exists = BizconRegistration.objects.filter(
                phone_number__in=[full_phone_number, mobile_number]
            ).exists()
        else:
            phone_exists = BizconRegistration.objects.filter(
                phone_number=full_phone_number
            ).exists()

        if phone_exists:
            messages.error(request, 'Phone number already exists.')
            return redirect('home')

        if BizconRegistration.objects.filter(
            email_address__iexact=email
        ).exists():
            messages.error(request, 'Email address already exists.')
            return redirect('home')

        try:
            # Save registration details with country code
            BizconRegistration.objects.create(
                full_name=full_name,
                phone_number=full_phone_number,
                email_address=email,
                address=address
            )

            return redirect('registration_success')

        except IntegrityError:
            messages.error(
                request,
                'Phone number or email already exists.'
            )
            return redirect('home')

    return redirect('home')

# ==========================================
# REGISTRATION SUCCESS PAGE
# ==========================================

def registration_success(request):
    return render(request,'registration_success.html')

# ==========================================
# BIZCON ADMIN LOGIN
# ==========================================

@ensure_csrf_cookie
def biz_admin_login(request):

    # If admin is already logged in, open dashboard
    if request.user.is_authenticated and request.user.is_superuser:
        return redirect('biz_admin_dashboard')

    if request.method == 'POST':

        username = request.POST.get('username', '').strip()
        password = request.POST.get('password', '')

        # Verify credentials using Django authentication
        user = authenticate(
            request,
            username=username,
            password=password
        )

        # Allow only Django superusers
        if user is not None and user.is_superuser:

            login(request, user)

            # messages.success(request, 'Login successful!')
            return redirect('biz_admin_dashboard')

        else:
            messages.error(request, 'Invalid username or password.')

    return render(request, 'biz_admin_login.html')

# ==========================================
# BIZCON ADMIN LOGOUT
# ==========================================

def biz_admin_logout(request):

    # Logout only through POST request
    if request.method == 'POST':
        logout(request)
        messages.success(request, 'Logged out successfully.')
        return redirect('biz_admin_login')

    return redirect('biz_admin_dashboard')

# ==========================================
# BIZCON ADMIN DASHBOARD
# ==========================================

def biz_admin_dashboard(request):

    # Allow only logged-in superusers
    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    # Get total registration count
    total_registrations = BizconRegistration.objects.count()

    # Get latest registrations
    recent_registrations = BizconRegistration.objects.all()[:10]

    # Dashboard data
    context = {
        'total_registrations': total_registrations,
        'recent_registrations': recent_registrations,
    }

    return render(request, 'dashboard.html', context)

# ==========================================
# VIEW ALL REGISTRATIONS
# ==========================================

def registrations_list(request):
    # Allow only logged-in superusers
    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    # Get the search text entered by the admin
    search_query = request.GET.get('q', '').strip()

    # Get all registrations
    registrations = BizconRegistration.objects.all()

    # Search across name, phone, email and address
    if search_query:
        registrations = registrations.filter(
            Q(full_name__icontains=search_query) |
            Q(phone_number__icontains=search_query) |
            Q(email_address__icontains=search_query) |
            Q(address__icontains=search_query)
        )

    # Display registrations from oldest to newest
    registrations = registrations.order_by('created_at')

    # Display 25 registrations per page
    paginator = Paginator(registrations, 25)

    # Get the current page number
    page_number = request.GET.get('page')

    # Get registrations for the selected page
    page_obj = paginator.get_page(page_number)

    context = {
        'registrations': page_obj,
        'total_registrations': paginator.count,
        'page_obj': page_obj,
        'search_query': search_query,
    }

    # Check whether the request comes from AJAX live search
    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return render(request, 'registrations.html', context)

    # Load the complete page for normal requests
    return render(request, 'registrations.html', context)

# ==========================================
# FILTERING - RANDOM PARTICIPANTS
# ==========================================

def filtering(request):

    # Allow only logged-in superusers
    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    # Select three unique random participants
    random_participants = list(
        BizconRegistration.objects.order_by('?')[:3]
    )

    # Get all participants with their complete details for rolling animation
    all_participants_json = list(
        BizconRegistration.objects.values(
            'id',
            'full_name',
            'phone_number',
            'email_address',
            'address',
            'created_at'
        )
    )

    # Convert the three selected participants into JSON-serializable dictionaries
    selected_participants_json = [
        {
            'id': participant.id,
            'full_name': participant.full_name,
            'phone_number': participant.phone_number,
            'email_address': participant.email_address,
            'address': participant.address,
            'created_at': participant.created_at,
        }
        for participant in random_participants
    ]
    
    # Pass participant data to the template
    context = {
        'random_participants': random_participants,
        'all_participants_json': all_participants_json,
        'selected_participants_json': selected_participants_json,
    }

    return render(request, 'filtering.html', context)