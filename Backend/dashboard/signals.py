# from django.db.models.signals import post_save
# from django.dispatch import receiver
# from django.conf import settings
                        

# @receiver(post_save, sender=settings.AUTH_USER_MODEL)
# def create_user_profile_and_notification(sender, instance, created, **kwargs):
#     """
#     When a new user registers:
#     1. Auto-create their UserProfile.
#     2. Create a welcome Notification.
#     3. Create an empty ChatSession.
#     """
#     if not created:
#         return

#     # Import here to avoid circular imports at module level
#     from .models import UserProfile, Notification                
#     from chatAI.models import ChatSession 

#     UserProfile.objects.get_or_create(user=instance)

#     Notification.objects.create(
#         user=instance,
#         type="system",
#         text=(
#             f"Welcome to ScholarFind, {instance.username or instance.email.split('@')[0]}! "
#             "Complete your profile to unlock personalised matches."
#         ),
#     )

#     ChatSession.objects.get_or_create(user=instance)

from django.db.models.signals import post_save
from django.dispatch import receiver
from django.conf import settings


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_user_profile_and_notification(sender, instance, created, **kwargs):
    """
    When a new user registers:
    1. Auto-create their UserProfile.
    2. Create a welcome Notification.
    3. Create an empty ChatSession.
    """
    if not created:
        return

    from .models import UserProfile, Notification
    from chatAI.models import ChatSession

    UserProfile.objects.get_or_create(user=instance)

    Notification.objects.create(
        user=instance,
        type="system",
        text=(
            f"Welcome to ScholarFind, "
            f"{instance.username or instance.email.split('@')[0]}! "
            "Complete your profile to unlock personalised matches."
        ),
    )

    ChatSession.objects.get_or_create(
        user=instance,
        is_active=True,
        defaults={
            "preference_weights": {},
            "exclusions":         [],
            "profile_snapshot":   {},
        },
    )