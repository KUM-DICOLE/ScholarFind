from django.db.models.signals import post_save
from django.dispatch import receiver
from django.conf import settings


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def bootstrap_user_settings(sender, instance, created, **kwargs):
    """
    When a new user registers, create default rows for all three
    settings models so every GET endpoint always returns something
    without requiring a separate setup step.
    """
    if not created:
        return

    from .models import NotificationPreference, AppearanceSettings, PrivacySettings

    NotificationPreference.objects.get_or_create(user=instance)
    AppearanceSettings.objects.get_or_create(user=instance)
    PrivacySettings.objects.get_or_create(user=instance)