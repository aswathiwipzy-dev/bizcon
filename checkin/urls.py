from django.urls import path
from . import views

urlpatterns = [
    path('', views.checkin_login, name='checkin_login'),
    path('home/', views.checkin_home, name='checkin_home'),
    path('verify/', views.checkin_verify, name='checkin_verify'),
    path('home/<str:phone_number>/', views.checkin_result, name='checkin_result'),
]