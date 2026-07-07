from django.contrib import admin
from .models import Notification, NotificationSettings


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display    = ("user", "type", "title", "is_read", "created_at")
    list_filter     = ("type", "is_read")
    search_fields   = ("user__email", "user__username", "title", "body")
    list_editable   = ("is_read",)
    readonly_fields = ("created_at",)
    ordering        = ("-created_at",)
    raw_id_fields   = ("user",)
    date_hierarchy  = "created_at"

    actions = ["mark_selected_read", "mark_selected_unread"]

    @admin.action(description="Mark selected notifications as read")
    def mark_selected_read(self, request, queryset):
        updated = queryset.update(is_read=True)
        self.message_user(request, f"Marked {updated} notification(s) as read.")

    @admin.action(description="Mark selected notifications as unread")
    def mark_selected_unread(self, request, queryset):
        updated = queryset.update(is_read=False)
        self.message_user(request, f"Marked {updated} notification(s) as unread.")

    # Shortcut: push a notification to a user from the admin changelist
    @admin.action(description="Send a test 'match' notification to selected users' records")
    def send_test_notification(self, request, queryset):
        from .views import create_notification
        count = 0
        seen_users = set()
        for notif in queryset:
            if notif.user_id not in seen_users:
                create_notification(
                    notif.user,
                    "system",
                    "Test notification from admin",
                    body="This is a test notification sent from the Django admin panel.",
                    link="/notifications",
                )
                seen_users.add(notif.user_id)
                count += 1
        self.message_user(request, f"Sent test notification to {count} user(s).")


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION SETTINGS
# ─────────────────────────────────────────────────────────────────────────────

@admin.register(NotificationSettings)
class NotificationSettingsAdmin(admin.ModelAdmin):
    list_display  = (
        "user", "email_enabled", "in_app_enabled",
        "notify_matches", "notify_deadlines",
        "deadline_alert_days", "updated_at",
    )
    list_filter   = ("email_enabled", "in_app_enabled", "notify_deadlines")
    search_fields = ("user__email", "user__username")
    list_editable = ("email_enabled", "in_app_enabled", "deadline_alert_days")
    readonly_fields = ("updated_at",)
    raw_id_fields = ("user",)