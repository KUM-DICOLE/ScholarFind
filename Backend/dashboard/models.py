from django.db import models
from django.conf import settings
from django.utils import timezone


# ─────────────────────────────────────────────────────────────────────────────
#  SCHOLARSHIP / OPPORTUNITY
# ─────────────────────────────────────────────────────────────────────────────

class Opportunity(models.Model):
    FUNDING_TYPES = [
        ("Full Funding", "Full Funding"),
        ("Merit-Based",  "Merit-Based"),
        ("Research",     "Research"),
        ("Partial",      "Partial"),
    ]

    title        = models.CharField(max_length=300)
    amount       = models.CharField(max_length=100, help_text="e.g. '$18,000/yr' or 'Full Funding'")
    deadline     = models.DateField(null=True, blank=True)
    type         = models.CharField(max_length=50, choices=FUNDING_TYPES, default="Full Funding")
    host_country = models.CharField(max_length=100, blank=True)
    field        = models.CharField(max_length=100, blank=True, help_text="e.g. STEM, Any, Arts")
    description  = models.TextField(blank=True)
    url          = models.URLField(blank=True)
    is_active    = models.BooleanField(default=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Opportunities"

    def __str__(self):
        return self.title

    @property
    def days_left(self):
        if not self.deadline:
            return None
        delta = (self.deadline - timezone.now().date()).days
        return delta if delta >= 0 else None


# ─────────────────────────────────────────────────────────────────────────────
#  USER PROFILE  (extends the CustomUser from accounts app)
# ─────────────────────────────────────────────────────────────────────────────

class UserProfile(models.Model):
    user              = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="dashboard_profile",
    )
    gpa               = models.DecimalField(max_digits=3, decimal_places=2, null=True, blank=True)
    field_of_study    = models.CharField(max_length=150, blank=True)
    nationality       = models.CharField(max_length=100, blank=True)
    degree_level      = models.CharField(
        max_length=20,
        choices=[("bachelors","Bachelor's"),("masters","Master's"),("phd","PhD"),("other","Other")],
        blank=True,
    )
    bio               = models.TextField(blank=True)
    profile_picture   = models.ImageField(upload_to="profile_pictures/", null=True, blank=True)
    # Completion tracking (0–100)
    profile_completion = models.PositiveSmallIntegerField(default=0)
    created_at        = models.DateTimeField(auto_now_add=True)
    updated_at        = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Profile of {self.user.email}"

    def calculate_completion(self):
        """Recalculate and store the profile completion percentage."""
        fields = [self.gpa, self.field_of_study, self.nationality, self.degree_level, self.bio]
        filled = sum(1 for f in fields if f)
        pct    = int((filled / len(fields)) * 100)
        self.profile_completion = pct
        self.save(update_fields=["profile_completion"])
        return pct


# ─────────────────────────────────────────────────────────────────────────────
#  RECOMMENDATION
# ─────────────────────────────────────────────────────────────────────────────

class Recommendation(models.Model):
    user        = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="recommendations",
    )
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE)
    match_score = models.PositiveSmallIntegerField(default=0, help_text="0–100 AI match score")
    reason      = models.TextField(blank=True, help_text="Why this was recommended")
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering             = ["-match_score", "-created_at"]
        unique_together      = ("user", "opportunity")
        verbose_name_plural  = "Recommendations"

    def __str__(self):
        return f"{self.user.email} → {self.opportunity.title} ({self.match_score}%)"


# ─────────────────────────────────────────────────────────────────────────────
#  ACTIVITY LOG
# ─────────────────────────────────────────────────────────────────────────────

class ActivityLog(models.Model):
    ACTIVITY_TYPES = [
        ("bookmark",   "Bookmark"),
        ("ai_match",   "AI Match"),
        ("profile",    "Profile Update"),
        ("deadline",   "Deadline Alert"),
        ("view",       "Viewed Opportunity"),
        ("apply",      "Applied"),
    ]

    user         = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="activity_logs",
    )
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES)
    text          = models.CharField(max_length=300)
    opportunity   = models.ForeignKey(
        Opportunity, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at    = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering            = ["-created_at"]
        verbose_name_plural = "Activity Logs"

    def __str__(self):
        return f"[{self.activity_type}] {self.user.email}: {self.text}"

    @property
    def time_ago(self):
        """Human-readable time string like '2h ago'."""
        delta = timezone.now() - self.created_at
        seconds = int(delta.total_seconds())
        if seconds < 60:
            return "just now"
        if seconds < 3600:
            return f"{seconds // 60}m ago"
        if seconds < 86400:
            return f"{seconds // 3600}h ago"
        if seconds < 172800:
            return "Yesterday"
        return f"{seconds // 86400}d ago"


# ─────────────────────────────────────────────────────────────────────────────
#  NOTIFICATION
# ─────────────────────────────────────────────────────────────────────────────

class Notification(models.Model):
    NOTIF_TYPES = [
        ("match",    "Match"),
        ("deadline", "Deadline"),
        ("profile",  "Profile"),
        ("system",   "System"),
    ]

    user       = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    text       = models.CharField(max_length=300)
    type       = models.CharField(max_length=20, choices=NOTIF_TYPES, default="system")
    is_read    = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering            = ["-created_at"]
        verbose_name_plural = "Notifications"

    def __str__(self):
        status = "read" if self.is_read else "unread"
        return f"[{self.type}] {self.user.email}: {self.text} ({status})"

    @property
    def time_ago(self):
        delta   = timezone.now() - self.created_at
        seconds = int(delta.total_seconds())
        if seconds < 60:    return "just now"
        if seconds < 3600:  return f"{seconds // 60}m ago"
        if seconds < 86400: return f"{seconds // 3600}h ago"
        if seconds < 172800: return "Yesterday"
        return f"{seconds // 86400}d ago"


# ─────────────────────────────────────────────────────────────────────────────
#  NEWSLETTER SUBSCRIBER
# ─────────────────────────────────────────────────────────────────────────────

class NewsletterSubscriber(models.Model):
    email      = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email

