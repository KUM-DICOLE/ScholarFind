from rest_framework import serializers
from .models import NotificationPreference, AppearanceSettings, PrivacySettings


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION PREFERENCES
# ─────────────────────────────────────────────────────────────────────────────

class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model  = NotificationPreference
        fields = [
            "id",
            "email_enabled",
            "push_enabled",
            "notify_deadlines",
            "notify_matches",
            "weekly_digest",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]


# ─────────────────────────────────────────────────────────────────────────────
#  APPEARANCE
# ─────────────────────────────────────────────────────────────────────────────

class AppearanceSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model  = AppearanceSettings
        fields = ["id", "theme", "language", "updated_at"]
        read_only_fields = ["id", "updated_at"]

    def validate_theme(self, value):
        allowed = [c[0] for c in AppearanceSettings.THEME_CHOICES]
        if value not in allowed:
            raise serializers.ValidationError(
                f"Invalid theme '{value}'. Choose from: {allowed}"
            )
        return value

    def validate_language(self, value):
        allowed = [c[0] for c in AppearanceSettings.LANGUAGE_CHOICES]
        if value not in allowed:
            raise serializers.ValidationError(
                f"Invalid language '{value}'. Choose from: {allowed}"
            )
        return value


# ─────────────────────────────────────────────────────────────────────────────
#  PRIVACY
# ─────────────────────────────────────────────────────────────────────────────

class PrivacySettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model  = PrivacySettings
        fields = ["id", "profile_visible", "activity_visible", "updated_at"]
        read_only_fields = ["id", "updated_at"]


# ─────────────────────────────────────────────────────────────────────────────
#  PASSWORD CHANGE
# ─────────────────────────────────────────────────────────────────────────────

class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, min_length=1)
    new_password     = serializers.CharField(write_only=True, min_length=8)
    confirm          = serializers.CharField(write_only=True, min_length=8)

    def validate(self, data):
        if data["new_password"] != data["confirm"]:
            raise serializers.ValidationError(
                {"confirm": "New passwords do not match."}
            )
        return data