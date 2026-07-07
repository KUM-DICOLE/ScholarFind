from django.db.models.signals import post_save
from django.dispatch import receiver
from django.conf import settings


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def bootstrap_notification_settings(sender, instance, created, **kwargs):
    """
    When a new user registers:
    1. Create their NotificationSettings row (with defaults).
    2. Create a welcome notification.
    """
    if not created:
        return

    from .models import Notification, NotificationSettings

    # Create notification preferences with sensible defaults
    NotificationSettings.objects.get_or_create(user=instance)

    # Welcome notification — appears immediately in the Notifications page
    display_name = (
        instance.username
        if instance.username
        else instance.email.split("@")[0]
    )

    Notification.objects.create(
        user=instance,
        type="milestone",
        title=f"🎉 Welcome to ScholarFind, {display_name}!",
        body=(
            "Your account is ready. Complete your profile to unlock personalised "
            "scholarship matches and get deadline alerts tailored to you."
        ),
        link="/profile",
    )

    Notification.objects.create(
        user=instance,
        type="tip",
        title="Tip: Add your GPA for better matches",
        body=(
            "Students who add their GPA receive up to 40% more relevant scholarship "
            "recommendations. Head to your profile to get started."
        ),
        link="/profile",
    )