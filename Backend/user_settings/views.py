from django.shortcuts import render
from django.contrib.auth import get_user_model
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import NotificationPreference, AppearanceSettings, PrivacySettings
from .serializers import (
    NotificationPreferenceSerializer,
    AppearanceSettingsSerializer,
    PrivacySettingsSerializer,
    PasswordChangeSerializer,
)

User = get_user_model()


# ─────────────────────────────────────────────────────────────────────────────
#  HELPERS
# ─────────────────────────────────────────────────────────────────────────────

def _get_or_create(model, user):
    obj, _ = model.objects.get_or_create(user=user)
    return obj


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION PREFERENCES
#  GET  /api/settings/notifications/
#  PATCH /api/settings/notifications/
# ─────────────────────────────────────────────────────────────────────────────

class NotificationPreferenceView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        obj = _get_or_create(NotificationPreference, request.user)
        return Response(NotificationPreferenceSerializer(obj).data)

    def patch(self, request):
        obj        = _get_or_create(NotificationPreference, request.user)
        serializer = NotificationPreferenceSerializer(
            obj, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
#  APPEARANCE SETTINGS
#  GET   /api/settings/appearance/
#  PATCH /api/settings/appearance/
# ─────────────────────────────────────────────────────────────────────────────

class AppearanceSettingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        obj = _get_or_create(AppearanceSettings, request.user)
        return Response(AppearanceSettingsSerializer(obj).data)

    def patch(self, request):
        obj        = _get_or_create(AppearanceSettings, request.user)
        serializer = AppearanceSettingsSerializer(
            obj, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
#  PRIVACY SETTINGS
#  GET   /api/settings/privacy/
#  PATCH /api/settings/privacy/
# ─────────────────────────────────────────────────────────────────────────────

class PrivacySettingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        obj = _get_or_create(PrivacySettings, request.user)
        return Response(PrivacySettingsSerializer(obj).data)

    def patch(self, request):
        obj        = _get_or_create(PrivacySettings, request.user)
        serializer = PrivacySettingsSerializer(
            obj, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
#  PASSWORD CHANGE
#  POST /api/settings/password/change/
# ─────────────────────────────────────────────────────────────────────────────

class PasswordChangeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        current = serializer.validated_data["current_password"]
        new_pw  = serializer.validated_data["new_password"]

        # Verify current password
        if not user.check_password(current):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Prevent reusing the same password
        if user.check_password(new_pw):
            return Response(
                {"error": "New password must be different from your current password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_pw)
        user.save(update_fields=["password"])

        # Knox: invalidate ALL existing tokens so other sessions are logged out
        try:
            from knox.models import AuthToken
            AuthToken.objects.filter(user=user).delete()
        except Exception:
            pass

        return Response(
            {"detail": "Password updated successfully. Please log in again."},
            status=status.HTTP_200_OK,
        )


# ─────────────────────────────────────────────────────────────────────────────
#  ACCOUNT DELETION
#  DELETE /api/settings/account/
# ─────────────────────────────────────────────────────────────────────────────

class AccountDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        user = request.user
        # Revoke all tokens first
        try:
            from knox.models import AuthToken
            AuthToken.objects.filter(user=user).delete()
        except Exception:
            pass
        # Hard-delete the user (CASCADE removes all related rows)
        user.delete()
        return Response(
            {"detail": "Account permanently deleted."},
            status=status.HTTP_200_OK,
        )