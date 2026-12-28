from django.db import models

# Create your models here.

# Participant registration details

class BizconRegistration(models.Model):
    full_name = models.CharField(max_length=255)

    # Store the complete international phone number, including country code
    phone_number = models.CharField(max_length=16, unique=True)

    # Email address must be unique
    email_address = models.EmailField(unique=True)

    # Participant address
    address = models.TextField()

    # Registration date and time
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.full_name

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Registration'
        verbose_name_plural = 'Registrations'
