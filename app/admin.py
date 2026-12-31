from django.contrib import admin
from .models import BizconRegistration


class BizconRegistrationAdmin(admin.ModelAdmin):

    list_display = (
        'full_name',
        'phone_number',
        'adults_count',
        'kids_count',
        'address',
        'created_at',
    )

    search_fields = (
        'full_name',
        'phone_number',
        'address',
    )

    list_filter = ('created_at',)


admin.site.register(BizconRegistration, BizconRegistrationAdmin)