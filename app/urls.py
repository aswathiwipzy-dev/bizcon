
from django.urls import path
from . import views


urlpatterns = [

    # Public registration page
    path('', views.home, name='home'),

    # Check duplicate phone number and email
    path('check-phone-email/', views.check_phone_email, name='check_phone_email'),

    # Submit registration details
    path('register/', views.register, name='register'),

    # Registration success page
    path('registration-success/', views.registration_success, name='registration_success'),

    # BIZCON Admin Login
    path('biz-admin/', views.biz_admin_login, name='biz_admin_login'),

    # BIZCON Admin Dashboard
    path('biz-admin/dashboard/', views.biz_admin_dashboard, name='biz_admin_dashboard'),

    # View all registrations
    path('biz-admin/registrations/',views.registrations_list,name='registrations_list'),
    # Download registrations as Excel
    path('biz-admin/registrations/export/', views.export_registrations_excel,name='export_registrations_excel' ),
    # Admin logout
    path('biz-admin/logout/',views.biz_admin_logout,name='biz_admin_logout'),
    # Filtering - Random Participants
    path('biz-admin/filtering/', views.filtering, name='filtering'),
    # Scanner Management
    path('biz-admin/scanners/',views.scanner_management,name='scanner_management'),
    # Bulk Generate
    path('biz-admin/scanners/generate/',views.generate_scanners,name='generate_scanners'),
    # Scanner Image
    path('biz-admin/scanners/image/<int:scanner_id>/',views.scanner_image,name='scanner_image'),
    path('biz-admin/scanners/download/<int:scanner_id>/<str:code_type>/',views.download_scanner,name='download_scanner'),
    path('biz-admin/scanners/download-all/',views.download_all_scanners,name='download_all_scanners'),
    path('biz-admin/registrations/<int:registration_id>/',views.registration_detail,name='registration_detail'),
    path(
    'biz-admin/registrations/<int:registration_id>/scanner-action/',
    views.admin_scanner_action,
    name='admin_scanner_action'
),

]


