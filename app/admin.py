from django.contrib import admin

# Register your models here.

from .models import BizconRegistration


@admin.register(BizconRegistration)
class BizconRegistrationAdmin(admin.ModelAdmin):

    list_display = (
        'full_name',
        'phone_number',
        'email_address',
        'created_at',
    )

    search_fields = (
        'full_name',
        'phone_number',
        'email_address',
    )

    list_filter = ('created_at',)