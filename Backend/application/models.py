from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.conf import settings  # ← USE THIS instead of auth.User


class Profile(models.Model):
    STUDY_LEVELS = [
        ("Undergraduate", "Undergraduate"),
        ("Masters", "Masters"),
        ("PhD", "PhD"),
        ("Postdoc", "Postdoc"),
    ]

    MAJORS = [
        ("Computer Science", "Computer Science"),
        ("Engineering", "Engineering"),
        ("Medicine", "Medicine"),
        ("Business", "Business"),
        ("Law", "Law"),
        ("Social Sciences", "Social Sciences"),
        ("Arts & Humanities", "Arts & Humanities"),
        ("Natural Sciences", "Natural Sciences"),
    ]

    NATIONALITIES = [
        ("Cameroonian", "Cameroonian"),
        ("Nigerian", "Nigerian"),
        ("Kenyan", "Kenyan"),
        ("Ghanaian", "Ghanaian"),
        ("South African", "South African"),
        ("Ethiopian", "Ethiopian"),
        ("Senegalese", "Senegalese"),
        ("Other African", "Other African"),
        ("Asian", "Asian"),
        ("European", "European"),
        ("Latin American", "Latin American"),
    ]

    # ← FIXED: use settings.AUTH_USER_MODEL instead of User
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )

    full_name = models.CharField(max_length=255, blank=True)
    email = models.EmailField(blank=True)
    bio = models.TextField(blank=True)
    linkedin = models.URLField(blank=True)

    gpa = models.CharField(max_length=50, blank=True)
    major = models.CharField(max_length=100, blank=True, choices=MAJORS)
    nationality = models.CharField(max_length=100, blank=True, choices=NATIONALITIES)
    study_level = models.CharField(max_length=50, blank=True, choices=STUDY_LEVELS)

    field_of_interest = models.JSONField(default=list, blank=True)
    funding_preferences = models.JSONField(default=list, blank=True)

    notifications_email = models.BooleanField(default=True)
    notifications_deadline = models.BooleanField(default=True)
    notifications_new_matches = models.BooleanField(default=True)

    profile_complete = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.user.username}'s profile"

    def save(self, *args, **kwargs):
        fields = [
            self.full_name,
            self.email,
            self.gpa,
            self.major,
            self.nationality,
            self.study_level,
            self.bio,
        ]
        interests = (
            self.field_of_interest
            if isinstance(self.field_of_interest, list) and len(self.field_of_interest) > 0
            else None
        )
        filled = sum(1 for f in fields if f) + (1 if interests else 0)
        total = len(fields) + 1
        self.profile_complete = int((filled / total) * 100) if total else 0
        super().save(*args, **kwargs)


class Application(models.Model):
    STAGES = [
        ("Interested", "Interested"),
        ("In Progress", "In Progress"),
        ("Submitted", "Submitted"),
        ("Awaiting", "Awaiting"),
        ("Accepted", "Accepted"),
        ("Rejected", "Rejected"),
    ]

    # ← FIXED
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="applications",
    )

    opportunity = models.ForeignKey(
        "opportunity.Opportunity",
        on_delete=models.CASCADE,
        related_name="user_applications",
        null=True,
        blank=True,
    )

    title = models.CharField(max_length=255)
    amount = models.CharField(max_length=100, blank=True)
    deadline = models.DateField(null=True, blank=True)
    host_country = models.CharField(max_length=100, blank=True)
    match_score = models.PositiveIntegerField(default=0)

    stage = models.CharField(
        max_length=20, choices=STAGES, default="Interested"
    )
    notes = models.TextField(blank=True)
    added = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-added"]

    def __str__(self):
        return f"{self.user.username} — {self.title}"


# ── Signals ─────────────────────────────────────────────────────────────────
@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance, email=instance.email)


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def save_user_profile(sender, instance, **kwargs):
    if hasattr(instance, "profile"):
        instance.profile.save()