from django.db import models
from django.conf import settings


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION PREFERENCES
# ─────────────────────────────────────────────────────────────────────────────

class NotificationPreference(models.Model):
    """
    Per-user notification toggle settings.
    One row per user — created automatically via signal on registration.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notification_preference",
    )

    # Channel toggles
    email_enabled   = models.BooleanField(default=True)
    push_enabled    = models.BooleanField(default=False)

    # Type toggles
    notify_deadlines   = models.BooleanField(default=True)
    notify_matches     = models.BooleanField(default=True)
    weekly_digest      = models.BooleanField(default=False)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Notification Preference"
        verbose_name_plural = "Notification Preferences"

    def __str__(self):
        return f"NotifPrefs({self.user.email})"


# ─────────────────────────────────────────────────────────────────────────────
#  APPEARANCE SETTINGS
# ─────────────────────────────────────────────────────────────────────────────

class AppearanceSettings(models.Model):
    THEME_CHOICES = [
        ("light",  "Light"),
        ("dark",   "Dark"),
        ("system", "System"),
    ]
    LANGUAGE_CHOICES = [
        ("en", "English"),
        ("fr", "Français"),
        ("es", "Español"),
        ("pt", "Português"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="appearance_settings",
    )
    theme    = models.CharField(max_length=10, choices=THEME_CHOICES,    default="system")
    language = models.CharField(max_length=10, choices=LANGUAGE_CHOICES, default="en")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Appearance Setting"
        verbose_name_plural = "Appearance Settings"

    def __str__(self):
        return f"Appearance({self.user.email}) — {self.theme}/{self.language}"


# ─────────────────────────────────────────────────────────────────────────────
#  PRIVACY SETTINGS
# ─────────────────────────────────────────────────────────────────────────────

class PrivacySettings(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="privacy_settings",
    )
    profile_visible  = models.BooleanField(
        default=True,
        help_text="Allow other users to view this user's general academic profile",
    )
    activity_visible = models.BooleanField(
        default=False,
        help_text="Show when the user was last active on the platform",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name        = "Privacy Setting"
        verbose_name_plural = "Privacy Settings"

    def __str__(self):
        return f"Privacy({self.user.email})"