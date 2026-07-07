from django.contrib import admin
from .models import NotificationPreference, AppearanceSettings, PrivacySettings


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION PREFERENCES
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(NotificationPreference)
class NotificationPreferenceAdmin(admin.ModelAdmin):
    list_display  = (
        "user", "email_enabled", "push_enabled",
        "notify_deadlines", "notify_matches",
        "weekly_digest", "updated_at",
    )
    list_filter   = ("email_enabled", "push_enabled", "notify_matches", "notify_deadlines")
    search_fields = ("user__email", "user__username")
    list_editable = (
        "email_enabled", "push_enabled",
        "notify_deadlines", "notify_matches", "weekly_digest",
    )
    readonly_fields = ("updated_at",)
    raw_id_fields   = ("user",)


# ─────────────────────────────────────────────────────────────────────────────
#  APPEARANCE SETTINGS
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(AppearanceSettings)
class AppearanceSettingsAdmin(admin.ModelAdmin):
    list_display  = ("user", "theme", "language", "updated_at")
    list_filter   = ("theme", "language")
    search_fields = ("user__email", "user__username")
    list_editable = ("theme", "language")
    readonly_fields = ("updated_at",)
    raw_id_fields   = ("user",)


# ─────────────────────────────────────────────────────────────────────────────
#  PRIVACY SETTINGS
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(PrivacySettings)
class PrivacySettingsAdmin(admin.ModelAdmin):
    list_display  = ("user", "profile_visible", "activity_visible", "updated_at")
    list_filter   = ("profile_visible", "activity_visible")
    search_fields = ("user__email", "user__username")
    list_editable = ("profile_visible", "activity_visible")
    readonly_fields = ("updated_at",)
    raw_id_fields   = ("user",)