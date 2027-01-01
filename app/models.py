from django.db import models
import uuid

# Create your models here.

# Participant registration details

class BizconRegistration(models.Model):
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=16, unique=True)
    adults_count = models.PositiveIntegerField(default=1)
    kids_count = models.PositiveIntegerField(default=0)
    address = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.full_name

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Registration'
        verbose_name_plural = 'Registrations'


class Scanner_db(models.Model):
    COLOR_CODES = (
        ('RED', 'Red'),
        ('GREEN', 'Green'),
        ('YELLOW', 'Yellow'),
        ('PURPLE', 'Purple'),
        ('BLUE', 'Blue'),
    )

    code = models.UUIDField(default=uuid.uuid4,unique=True,editable=False) 
    registration = models.ForeignKey(BizconRegistration,on_delete=models.SET_NULL,null=True,blank=True,related_name='scanners')
    color_code = models.CharField(max_length=20,choices=COLOR_CODES,null=True,blank=True)
    # Registration Status
    is_registered = models.BooleanField(default=False)
    # Registration Check-in
    registration_completed = models.BooleanField(default=False)
    # Food Status
    food_taken = models.BooleanField(default=False)
    # Entry Check-in
    is_checked_in = models.BooleanField(default=False)
    registration_scanned_at = models.DateTimeField(null=True,blank=True)
    food_counter_scanned_at = models.DateTimeField(null=True,blank=True) 
    qrcode_image = models.ImageField(upload_to='scanners/qr_codes/',null=True,blank=True)
    barcode_image = models.ImageField(upload_to='scanners/barcodes/',null=True,blank=True)
    label = models.CharField(max_length=50,unique=True,null=True,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
       return self.label or str(self.code)


    