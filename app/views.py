from django.shortcuts import render,redirect
from django.contrib.auth import authenticate, login ,logout
from django.views.decorators.csrf import ensure_csrf_cookie
from django.core.paginator import Paginator
from django.contrib import messages
from django.http import JsonResponse
from django.db import IntegrityError
from django.db.models import Q
from django.db.models import Sum
from django.views.decorators.http import require_POST
from django.db import transaction
from .models import *
import qrcode
import barcode
from io import BytesIO
from barcode.writer import ImageWriter
from PIL import Image, ImageDraw, ImageFont
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.core.files.base import ContentFile
from qrcode.image.styledpil import StyledPilImage
from qrcode.image.styles.moduledrawers import RoundedModuleDrawer, SquareModuleDrawer
from qrcode.image.styles.colormasks import SolidFillColorMask
import zipfile
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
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
            registration = BizconRegistration.objects.create(
                full_name=full_name,
                phone_number=full_phone_number,
                adults_count=adults_count,
                kids_count=kids_count,
                address=address
            )

            request.session['registered_phone'] = registration.phone_number

            return redirect('registration_success')

        except IntegrityError:
            messages.error(request, 'Phone number already exists.')
            return redirect('home')

    return redirect('home')

# ==========================================
# REGISTRATION SUCCESS PAGE
# ==========================================


def registration_success(request):

    phone_number = request.session.pop('registered_phone', '')

    return render(request, 'registration_success.html', {
        'phone_number': phone_number
    })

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

    registrations = BizconRegistration.objects.all()

    # Total registrations
    total_registrations = registrations.count()

    # Total adults
    total_adults = registrations.aggregate(
        total=Sum('adults_count')
    )['total'] or 0

    # Total kids
    total_kids = registrations.aggregate(
        total=Sum('kids_count')
    )['total'] or 0

    # Total participants = Registrations + Adults + Kids
    total_participants = total_registrations + total_adults + total_kids

    # Total Check-in
    total_checkins = Scanner_db.objects.filter(
        is_registered=True
    ).count()

    # Total Food Taken
    total_food_taken = Scanner_db.objects.filter(
        food_taken=True
    ).count()

    # Latest registrations
    recent_registrations = registrations.order_by('-created_at')[:10]

    context = {
        'total_participants': total_participants,
        'total_registrations': total_registrations,
        'total_adults': total_adults,
        'total_kids': total_kids,
        'total_checkins': total_checkins,
        'total_food_taken': total_food_taken,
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



# ==========================================
# SCANNER MANAGEMENT
# ==========================================

def scanner_management(request):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    scanners = Scanner_db.objects.select_related(
        'registration'
    ).all().order_by('-created_at')

    registrations = list(
        BizconRegistration.objects.order_by('created_at').values_list(
            'id', flat=True
        )
    )

    registration_sl_numbers = {
        registration_id: index
        for index, registration_id in enumerate(registrations, start=1)
    }

    for scanner in scanners:
        scanner.registration_sl_no = (
            registration_sl_numbers.get(scanner.registration_id)
            if scanner.registration_id else None
        )

    context = {
        'scanners': scanners,
        'total_scanners': scanners.count(),
        'total_qr': scanners.exclude(qrcode_image='').count(),
        'total_barcodes': scanners.exclude(barcode_image='').count(),
        'assigned_scanners': scanners.filter(registration__isnull=False).count(),
        'available_scanners': scanners.filter(registration__isnull=True).count(),
    }

    return render(request, 'scanner_management.html', context)

# ==========================================
# BULK GENERATE QR CODE / BARCODE
# ==========================================

@require_POST
def generate_scanners(request):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    quantity = request.POST.get('quantity', '').strip()

    prefix = 'I2K27'

    try:
        quantity = int(quantity)

        if quantity < 1 or quantity > 500:
            raise ValueError

    except ValueError:
        messages.error(request, 'Enter a quantity between 1 and 500.')
        return redirect('scanner_management')

    existing_numbers = []

    for scanner in Scanner_db.objects.filter(label__startswith=prefix):

        suffix = scanner.label[len(prefix):]

        if suffix.isdigit():
            existing_numbers.append(int(suffix))

    start_number = max(existing_numbers, default=0) + 1

    for i in range(quantity):

        scanner_id = f'{prefix}{start_number + i:03d}'

        scanner = Scanner_db.objects.create(
            label=scanner_id,
            registration=None
        )

        save_scanner_image(scanner)
        save_barcode_image(scanner)

    messages.success(
        request,
        f'{quantity} scanners generated successfully.'
    )

    return redirect('scanner_management')


# ==========================================
# GENERATE AND SAVE QR CODE
# ==========================================

def save_scanner_image(scanner):

    qrurl = scanner.label

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=14,
        border=4
    )

    qr.add_data(qrurl)
    qr.make(fit=True)

    img = qr.make_image(
        image_factory=StyledPilImage,
        module_drawer=RoundedModuleDrawer(),
        eye_drawer=SquareModuleDrawer(),
        color_mask=SolidFillColorMask(
            front_color=(0, 0, 0),
            back_color=(255, 255, 255)
        )
    ).convert("RGB")

    draw = ImageDraw.Draw(img)

    scanner_name = str(scanner.label or "").strip().upper()

    font = ImageFont.load_default(size=22)

    bbox = draw.textbbox((0, 0), scanner_name, font=font)

    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    center_x = img.width // 2
    center_y = img.height // 2

    padding_x = 18
    padding_y = 12

    box_width = text_width + padding_x * 2
    box_height = text_height + padding_y * 2

    left = center_x - box_width // 2
    top = center_y - box_height // 2
    right = center_x + box_width // 2
    bottom = center_y + box_height // 2

    draw.rounded_rectangle(
        (left, top, right, bottom),
        radius=12,
        fill="#ffffff"
    )

    draw.text(
        (
            center_x - text_width // 2 - bbox[0],
            center_y - text_height // 2 - bbox[1]
        ),
        scanner_name,
        font=font,
        fill="#000000"
    )

    filename = f'{scanner.label}.png'

    buffer = BytesIO()

    img.save(buffer, format='PNG')
    buffer.seek(0)

    scanner.qrcode_image.save(
        filename,
        ContentFile(buffer.read()),
        save=True
    )

    buffer.close()


# ==========================================
# GENERATE AND SAVE BARCODE
# ==========================================

def save_barcode_image(scanner):

    try:
        font = ImageFont.truetype("arial.ttf", 24)
    except OSError:
        font = ImageFont.load_default()

    text = scanner.label or str(scanner.code)

    code128 = barcode.get_barcode_class('code128')

    barcode_object = code128(
        text,
        writer=ImageWriter()
    )

    image = barcode_object.render(
        writer_options={
            'write_text': False,
            'module_width': 0.3,
            'module_height': 20,
            'quiet_zone': 6,
        }
    ).convert('RGB')

    bbox = ImageDraw.Draw(image).textbbox(
        (0, 0), text, font=font
    )

    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]

    new_image = Image.new(
        'RGB',
        (image.width, image.height + text_height + 20),
        'white'
    )

    new_image.paste(image, (0, 0))

    draw = ImageDraw.Draw(new_image)

    x = (new_image.width - text_width) // 2
    y = image.height + 5

    draw.text(
        (x - bbox[0], y - bbox[1]),
        text,
        fill='black',
        font=font
    )

    buffer = BytesIO()

    new_image.save(buffer, format='PNG')
    buffer.seek(0)

    scanner.barcode_image.save(
        f'barcode_{scanner.label}.png',
        ContentFile(buffer.read()),
        save=True
    )

    buffer.close()


# ==========================================
# DOWNLOAD QR CODE / BARCODE
# ==========================================

def download_scanner(request, scanner_id, code_type):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    scanner = get_object_or_404(Scanner_db, id=scanner_id)

    if code_type == 'qr':

        if not scanner.qrcode_image:
            save_scanner_image(scanner)

        image = scanner.qrcode_image
        filename = f'{scanner.label}.png'

    elif code_type == 'barcode':

        if not scanner.barcode_image:
            save_barcode_image(scanner)

        image = scanner.barcode_image
        filename = f'barcode_{scanner.label}.png'

    else:
        return HttpResponse('Invalid code type', status=400)

    with image.open('rb') as file:
        response = HttpResponse(
            file.read(),
            content_type='image/png'
        )

    response['Content-Disposition'] = f'attachment; filename="{filename}"'

    return response


# ==========================================
# VIEW SCANNER IMAGE
# ==========================================

def scanner_image(request, scanner_id):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    scanner = get_object_or_404(Scanner_db, id=scanner_id)

    if not scanner.qrcode_image:
        save_scanner_image(scanner)

    return redirect(scanner.qrcode_image.url)


# ==========================================
# BULK DOWNLOAD QR CODE / BARCODE
# ==========================================

def download_all_scanners(request):

    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    if request.method != 'POST':
        return redirect('scanner_management')

    code_type = request.POST.get('code_type')

    if code_type not in ['qr', 'barcode']:
        messages.error(request, 'Please select a valid code type.')
        return redirect('scanner_management')

    scanners = Scanner_db.objects.all().order_by('label')

    if not scanners.exists():
        messages.error(request, 'No scanners available for download.')
        return redirect('scanner_management')

    zip_buffer = BytesIO()

    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:

        for scanner in scanners:

            if code_type == 'qr':

                if not scanner.qrcode_image:
                    save_scanner_image(scanner)

                image = scanner.qrcode_image
                filename = f'{scanner.label}.png'

            else:

                if not scanner.barcode_image:
                    save_barcode_image(scanner)

                image = scanner.barcode_image
                filename = f'barcode_{scanner.label}.png'

            if image:
                with image.open('rb') as image_file:
                    zip_file.writestr(
                        filename,
                        image_file.read()
                    )

    zip_buffer.seek(0)

    filename = (
        'ICONIC_2K27_QR_Codes.zip'
        if code_type == 'qr'
        else 'ICONIC_2K27_Barcodes.zip'
    )

    response = HttpResponse(
        zip_buffer.getvalue(),
        content_type='application/zip'
    )

    response['Content-Disposition'] = f'attachment; filename="{filename}"'

    return response

# ==========================================
# DOWNLOAD ALL REGISTRATIONS - EXCEL
# ==========================================

def export_registrations_excel(request):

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

    workbook = Workbook()
    worksheet = workbook.active
    worksheet.title = 'Registrations'

    headers = [
        'Sl.No',
        'Full Name',
        'Phone Number',
        'Adults',
        'Kids',
        'Address',
        'Registered Date'
    ]

    worksheet.append(headers)

    for cell in worksheet[1]:
        cell.font = Font(bold=True, color='FFFFFF')
        cell.fill = PatternFill(
            start_color='07165F',
            end_color='07165F',
            fill_type='solid'
        )
        cell.alignment = Alignment(horizontal='center')

    for index, registration in enumerate(registrations, start=1):
        worksheet.append([
            index,
            registration.full_name,
            registration.phone_number,
            registration.adults_count or 0,
            registration.kids_count or 0,
            registration.address,
            registration.created_at.strftime('%d-%m-%Y %H:%M')
            if registration.created_at else ''
        ])

    column_widths = {
        'A': 10,
        'B': 25,
        'C': 20,
        'D': 12,
        'E': 12,
        'F': 40,
        'G': 22,
    }

    for column, width in column_widths.items():
        worksheet.column_dimensions[column].width = width

    worksheet.freeze_panes = 'A2'
    worksheet.auto_filter.ref = worksheet.dimensions

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    response = HttpResponse(
        output.getvalue(),
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )

    response['Content-Disposition'] = (
        'attachment; filename="ICONIC_2K27_Registrations.xlsx"'
    )

    return response


def registration_detail(request, registration_id):
    if not request.user.is_authenticated or not request.user.is_superuser:
        return redirect('biz_admin_login')

    registration = get_object_or_404(
        BizconRegistration,
        id=registration_id
    )

    scanners = Scanner_db.objects.filter(
        registration=registration
    ).order_by('created_at')

    members = []

    members.append({
        'label': 'Registrar',
        'scanner': scanners[0] if scanners.exists() else None
    })

    for i in range(1, registration.adults_count + 1):
        members.append({
            'label': f'Adult {i}',
            'scanner': None
        })

    for i in range(1, registration.kids_count + 1):
        members.append({
            'label': f'Kids {i}',
            'scanner': None
        })

    return render(request, 'registration_detail.html', {
        'registration': registration,
        'scanners': scanners,
        'members': members,
    })

@require_POST
def admin_scanner_action(request, registration_id):
    if not request.user.is_authenticated or not request.user.is_superuser:
        return JsonResponse({
            'success': False,
            'message': 'Unauthorized access.'
        }, status=403)

    registration = get_object_or_404(
        BizconRegistration,
        id=registration_id
    )

    action = request.POST.get('action')
    scanner_id = request.POST.get('scanner_id')
    scanner_code = request.POST.get('scanner_code', '').strip()

    old_scanner = get_object_or_404(
        Scanner_db,
        id=scanner_id,
        registration=registration
    )

    if action == 'remove':
        old_scanner.registration = None
        old_scanner.is_registered = False
        old_scanner.registration_completed = False
        old_scanner.save(update_fields=[
            'registration',
            'is_registered',
            'registration_completed'
        ])

        return JsonResponse({
            'success': True,
            'message': 'Scanner removed successfully.'
        })

    if action == 'reupload':
        if not scanner_code:
            return JsonResponse({
                'success': False,
                'message': 'Please scan or enter Scanner ID.'
            })

        new_scanner = Scanner_db.objects.filter(
            label=scanner_code
        ).first()

        if not new_scanner:
            return JsonResponse({
                'success': False,
                'message': 'Invalid scanner QR.'
            })

        if new_scanner.id != old_scanner.id and new_scanner.registration_id:
            return JsonResponse({
                'success': False,
                'message': 'This scanner is already assigned.'
            })

        old_scanner.registration = None
        old_scanner.is_registered = False
        old_scanner.registration_completed = False
        old_scanner.save(update_fields=[
            'registration',
            'is_registered',
            'registration_completed'
        ])

        new_scanner.registration = registration
        new_scanner.is_registered = True
        new_scanner.registration_completed = True
        new_scanner.save(update_fields=[
            'registration',
            'is_registered',
            'registration_completed'
        ])

        return JsonResponse({
            'success': True,
            'message': 'Scanner re-uploaded successfully.',
            'scanner_id': new_scanner.label,
            'qr_url': (
                new_scanner.qrcode_image.url
                if new_scanner.qrcode_image else ''
            ),
            'scanner_db_id': new_scanner.id
        })

    return JsonResponse({
        'success': False,
        'message': 'Invalid action.'
    })