from django.contrib import admin
from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import *
from .views import RegisterView, LoginView, LogoutView

router = DefaultRouter()
router.register('register', RegisterView, basename='register'),
router.register('login', LoginView, basename='login'),

urlpatterns = router.urls

urlpatterns += [
    path('logout/', LogoutView.as_view(), name='knox-logout'),
]
