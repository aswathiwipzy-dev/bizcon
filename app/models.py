from django.db import models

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