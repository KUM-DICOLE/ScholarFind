from django.shortcuts import render
from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import Notification, NotificationSettings
from .serializers import (
    NotificationSerializer,
    NotificationMarkReadSerializer,
    NotificationStatsSerializer,
    NotificationSettingsSerializer,
)


def _get_settings(user):
    settings_obj, _ = NotificationSettings.objects.get_or_create(user=user)
    return settings_obj


class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifs = Notification.objects.filter(user=request.user)
        serializer = NotificationSerializer(notifs, many=True)
        return Response(serializer.data)


class NotificationReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, user=request.user)
        except Notification.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        notif.is_read = True
        notif.save(update_fields=["is_read"])
        return Response(NotificationSerializer(notif).data)


class NotificationMarkAllReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(
            user=request.user, is_read=False
        ).update(is_read=True)
        return Response({"marked_read": updated})


class NotificationDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, user=request.user)
        except Notification.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        notif.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationClearAllView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        deleted_count, _ = Notification.objects.filter(user=request.user).delete()
        return Response({"deleted": deleted_count}, status=status.HTTP_200_OK)


class NotificationStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = Notification.objects.filter(user=request.user)

        data = {
            "total":     qs.count(),
            "unread":    qs.filter(is_read=False).count(),
            "deadlines": qs.filter(type="deadline").count(),
            "matches":   qs.filter(type="match").count(),
        }
        return Response(NotificationStatsSerializer(data).data)


class NotificationSettingsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        settings_obj = _get_settings(request.user)
        return Response(NotificationSettingsSerializer(settings_obj).data)

    def patch(self, request):
        settings_obj = _get_settings(request.user)
        serializer = NotificationSettingsSerializer(
            settings_obj, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


def create_notification(user, notif_type, title, body="", link="/dashboard"):
    """
    Call this from signals, management commands, or other views to push
    a notification to a user.

    Example:
        from notifications.views import create_notification
        create_notification(user, "match", "5 new scholarships found!", link="/opportunities")
    """
    # Respect the user's in-app preference
    try:
        prefs = user.notification_settings
        if not prefs.in_app_enabled:
            return None
        type_map = {
            "match":     prefs.notify_matches,
            "deadline":  prefs.notify_deadlines,
            "tip":       prefs.notify_tips,
            "milestone": prefs.notify_milestones,
            "saved":     prefs.notify_saved,
        }
        if not type_map.get(notif_type, True):
            return None
    except NotificationSettings.DoesNotExist:
        pass

    return Notification.objects.create(
        user=user,
        type=notif_type,
        title=title,
        body=body,
        link=link,
    )