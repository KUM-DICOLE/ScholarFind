from django.shortcuts import render
from rest_framework import generics, permissions
from rest_framework.response import Response
from .models import Profile, Application
from .serializers import ProfileSerializer, ApplicationSerializer


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    GET    /api/profile/     → retrieve current user's profile
    PATCH  /api/profile/     → update profile (matches frontend handleSave)
    """
    serializer_class = ProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        profile, created = Profile.objects.get_or_create(
            user=self.request.user,
            defaults={"email": self.request.user.email},
        )
        return profile


class ApplicationListCreateView(generics.ListCreateAPIView):
    """
    GET    /api/applications/     → list my applications
    POST   /api/applications/     → create new application
    """
    serializer_class = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ApplicationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/applications/<id>/  → retrieve one
    PATCH  /api/applications/<id>/  → update stage / notes
    DELETE /api/applications/<id>/  → remove
    """
    serializer_class = ApplicationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(user=self.request.user)