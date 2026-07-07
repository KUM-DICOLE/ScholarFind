from rest_framework import serializers
from .models import Notification, NotificationSettings

class NotificationSerializer(serializers.ModelSerializer):
    """
    Full serializer — used for list and detail responses.
    Exposes `time` (ISO string) and `unread` (bool) as computed properties
    so the frontend Notifications.jsx can use them directly without any
    field renaming.
    """
    time   = serializers.ReadOnlyField()   
    unread = serializers.ReadOnlyField()   

    class Meta:
        model  = Notification
        fields = [
            "id", "type", "title", "body", "link",
            "is_read", "unread", "time", "created_at",
        ]
        read_only_fields = ["id", "unread", "time", "created_at"]


class NotificationMarkReadSerializer(serializers.ModelSerializer):
    """Used only for PATCH .../read/ — flips is_read to True."""
    class Meta:
        model  = Notification
        fields = ["is_read"]


class NotificationStatsSerializer(serializers.Serializer):
    total     = serializers.IntegerField()
    unread    = serializers.IntegerField()
    deadlines = serializers.IntegerField()
    matches   = serializers.IntegerField()


class NotificationSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model  = NotificationSettings
        fields = [
            "id",
            "email_enabled", "in_app_enabled",
            "notify_matches", "notify_deadlines",
            "notify_tips", "notify_milestones", "notify_saved",
            "deadline_alert_days",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]