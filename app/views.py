from django.shortcuts import render,redirect
from django.contrib.auth import authenticate, login ,logout
from django.views.decorators.csrf import ensure_csrf_cookie
from django.core.paginator import Paginator
from django.contrib import messages
from django.http import JsonResponse
from django.db import IntegrityError
from django.db.models import Q
from django.db.models import Sum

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
    phone = request.GET.get('phone', '').strip()

    response = {
        'phone_exists': False
    }

    if phone:
        if phone.startswith('+91'):
            response['phone_exists'] = BizconRegistration.objects.filter(
                phone_number__in=[phone, phone[3:]]
            ).exists()
        else:
            response['phone_exists'] = BizconRegistration.objects.filter(
                phone_number=phone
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
        adults_count = request.POST.get('adults_count', '').strip()
        kids_count = request.POST.get('kids_count', '').strip()
        address = request.POST.get('address', '').strip()

        allowed_country_codes = [
            '+91', '+1', '+44', '+971', '+966', '+974',
            '+965', '+968', '+973', '+61', '+65', '+60', '+94'
        ]

        # Required fields validation
        if not all([
            full_name, country_code, mobile_number,
            adults_count, kids_count, address
        ]):
            messages.error(request, 'Please fill in all required fields.')
            return redirect('home')

        # Validate adults and kids count
        try:
            adults_count = int(adults_count)
            kids_count = int(kids_count)

            if adults_count < 1 or kids_count < 0:
                raise ValueError

        except ValueError:
            messages.error(request, 'Please enter valid adults and kids count.')
            return redirect('home')

        # Validate country code
        if country_code not in allowed_country_codes:
            messages.error(request, 'Please select a valid country code.')
            return redirect('home')

        # Validate mobile number
        if not mobile_number.isdigit():
            messages.error(request, 'Please enter a valid mobile number.')
            return redirect('home')

        if country_code == '+91':
            if len(mobile_number) != 10 or mobile_number[0] not in '6789':
                messages.error(
                    request,
                    'Please enter a valid 10-digit Indian mobile number.'
                )
                return redirect('home')

        elif len(mobile_number) < 4 or len(mobile_number) > 15:
            messages.error(request, 'Please enter a valid mobile number.')
            return redirect('home')

        full_phone_number = country_code + mobile_number

        if len(full_phone_number.replace('+', '')) > 15:
            messages.error(request, 'Phone number is too long.')
            return redirect('home')

        # Check duplicate phone number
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

        try:
            BizconRegistration.objects.create(
                full_name=full_name,
                phone_number=full_phone_number,
                adults_count=adults_count,
                kids_count=kids_count,
                address=address
            )

            return redirect('registration_success')

        except IntegrityError:
            messages.error(request, 'Phone number already exists.')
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

    # Total registrations
    total_registrations = BizconRegistration.objects.count()

    # Total adults
    total_adults = BizconRegistration.objects.aggregate(
        total=Sum('adults_count')
    )['total'] or 0

    # Total kids
    total_kids = BizconRegistration.objects.aggregate(
        total=Sum('kids_count')
    )['total'] or 0

    # Total participants
    total_participants = total_adults + total_kids

    # Latest registrations
    recent_registrations = BizconRegistration.objects.all().order_by('-created_at')[:10]

    # Dashboard data
    context = {
        'total_registrations': total_registrations,
        'total_adults': total_adults,
        'total_kids': total_kids,
        'total_participants': total_participants,
        'recent_registrations': recent_registrations,
    }

    return render(request, 'dashboard.html', context)

# ==========================================
# VIEW ALL REGISTRATIONS
# ==========================================

def registrations_list(request):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    search_query = request.GET.get('q', '').strip()

    registrations = BizconRegistration.objects.all()

    if search_query:
        registrations = registrations.filter(
            Q(full_name__icontains=search_query) |
            Q(phone_number__icontains=search_query) |
            Q(address__icontains=search_query)
        )

    registrations = registrations.order_by('created_at')

    paginator = Paginator(registrations, 25)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)

    context = {
        'registrations': page_obj,
        'total_registrations': paginator.count,
        'page_obj': page_obj,
        'search_query': search_query,
    }

    return render(request, 'registrations.html', context)

# ==========================================
# FILTERING - RANDOM PARTICIPANTS
# ==========================================

def filtering(request):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    random_participants = list(
        BizconRegistration.objects.order_by('?')[:3]
    )

    all_participants_json = list(
        BizconRegistration.objects.values(
            'id',
            'full_name',
            'phone_number',
            'adults_count',
            'kids_count',
            'address',
            'created_at'
        )
    )

    selected_participants_json = [
        {
            'id': participant.id,
            'full_name': participant.full_name,
            'phone_number': participant.phone_number,
            'adults_count': participant.adults_count,
            'kids_count': participant.kids_count,
            'address': participant.address,
            'created_at': participant.created_at,
        }
        for participant in random_participants
    ]

    context = {
        'random_participants': random_participants,
        'all_participants_json': all_participants_json,
        'selected_participants_json': selected_participants_json,
    }

    return render(request, 'filtering.html', context)