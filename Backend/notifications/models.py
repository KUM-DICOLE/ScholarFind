from django.db import models
from django.conf import settings
from django.utils import timezone


class Notification(models.Model):
    TYPE_CHOICES = [
        ("match",     "New Match"),
        ("deadline",  "Deadline Alert"),
        ("saved",     "Saved"),
        ("tip",       "Tip"),
        ("milestone", "Milestone"),
        ("system",    "System"),
    ]

    user       = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notif_app_notifications",
    )
    type       = models.CharField(max_length=20, choices=TYPE_CHOICES, default="system")

    # Title is the short headline shown bold in the row
    title      = models.CharField(max_length=300)
    # Body is the longer descriptive text
    body       = models.TextField(blank=True)
    # Internal link the user is taken to when clicking the notification
    link       = models.CharField(max_length=300, blank=True, default="/dashboard")

    is_read    = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering            = ["-created_at"]
        verbose_name_plural = "Notifications"
        indexes             = [
            models.Index(fields=["user", "is_read"]),
            models.Index(fields=["user", "type"]),
        ]

    def __str__(self):
        status = "read" if self.is_read else "unread"
        return f"[{self.type}] {self.user.email}: {self.title} ({status})"

    @property
    def time(self):
        """ISO 8601 string consumed by the frontend timeAgo() helper."""
        return self.created_at.isoformat()

    @property
    def unread(self):
        return not self.is_read


class NotificationSettings(models.Model):
    """
    Stores each user's notification preferences.
    One row per user, auto-created via signal on registration.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notification_settings",
    )

    # Channel toggles
    email_enabled  = models.BooleanField(default=True,  help_text="Send email notifications")
    in_app_enabled = models.BooleanField(default=True,  help_text="Show in-app notifications")

    # Type toggles
    notify_matches    = models.BooleanField(default=True)
    notify_deadlines  = models.BooleanField(default=True)
    notify_tips       = models.BooleanField(default=True)
    notify_milestones = models.BooleanField(default=True)
    notify_saved      = models.BooleanField(default=True)

    # Deadline alert lead time (days before deadline to send alert)
    deadline_alert_days = models.PositiveSmallIntegerField(
        default=7,
        help_text="How many days before a deadline to send an alert (e.g. 7, 14, 30)",
    )

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"NotificationSettings for {self.user.email}"