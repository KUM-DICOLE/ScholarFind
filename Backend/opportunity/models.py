from django.conf import settings
from django.db import models


class Opportunity(models.Model):
    CATEGORY_CHOICES = [
        ("scholarship", "Scholarship"),
        ("internship", "Internship"),
        ("grant", "Grant"),
    ]

    TYPE_CHOICES = [
        ("Full Funding", "Full Funding"),
        ("Merit-Based", "Merit-Based"),
        ("Need-Based", "Need-Based"),
        ("Research Funding", "Research Funding"),
        ("Paid Internship", "Paid Internship"),
        ("Research Grant", "Research Grant"),
        ("EU Funded", "EU Funded"),
        ("Merit + Need", "Merit + Need"),
    ]

    STUDY_LEVEL_CHOICES = [
        ("Undergraduate", "Undergraduate"),
        ("Masters", "Masters"),
        ("PhD", "PhD"),
        ("Postdoc", "Postdoc"),
        ("Undergraduate/Masters", "Undergraduate/Masters"),
        ("Masters/PhD", "Masters/PhD"),
        ("PhD/Postdoc", "PhD/Postdoc"),
    ]

    # ── Core fields (match frontend data shape exactly) ──────────────────────
    title                  = models.CharField(max_length=300, blank=True)
    category               = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="scholarship", db_index=True)
    organization           = models.CharField(max_length=200, blank=True)
    description            = models.TextField(blank=True)
    amount                 = models.CharField(max_length=100, blank=True)   
    deadline               = models.DateField(null=True, blank=True)
    gpa_required           = models.CharField(max_length=10, blank=True)    
    type                   = models.CharField(max_length=50, choices=TYPE_CHOICES, blank=True)
    study_level            = models.CharField(max_length=50, choices=STUDY_LEVEL_CHOICES, blank=True)
    host_country           = models.CharField(max_length=100, blank=True)
    duration               = models.CharField(max_length=100, blank=True)   
    nationality_restriction = models.CharField(max_length=200, blank=True)
    url                    = models.URLField(max_length=500, blank=True)
    renewable              = models.BooleanField(default=False)

    # Stored as JSON arrays: ["Engineering", "Computer Science"]
    major_keywords  = models.JSONField(default=list, blank=True)
    eligibility     = models.JSONField(default=list, blank=True)  
    benefits        = models.JSONField(default=list, blank=True)   

    # ── AI-computed match score (0–100, updated per user or globally) ─────────
    match_score = models.IntegerField(default=0)

    # ── Source tracking ───────────────────────────────────────────────────────
    SOURCE_CHOICES = [
        ("commonwealth", "Commonwealth"),
        ("daad", "DAAD"),
        ("mastercard", "Mastercard Foundation"),
        ("hawaii", "University of Hawaii"),
        ("manual", "Manual Entry"),
        ("web", "Web Search (AI Chat)"), 
    ]
    source        = models.CharField(max_length=30, choices=SOURCE_CHOICES, default="manual")
    source_id     = models.CharField(max_length=200, blank=True)   
    last_scraped  = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-match_score", "deadline"]
        indexes = [
            models.Index(fields=["category", "deadline"]),
            models.Index(fields=["source"]),
        ]
        # Prevent duplicate entries from the same source
        unique_together = [("source", "source_id")]

    def __str__(self):
        return f"[{self.category}] {self.title}"


class Bookmark(models.Model):
    user        = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookmarks"        
    )
    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name="bookmarked_by"   
    )
    created_at  = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("user", "opportunity")]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} → {self.opportunity.title}"

class ScrapeLog(models.Model):
    """Audit trail for each scraping run."""

    STATUS_CHOICES = [
        ("running", "Running"),
        ("success", "Success"),
        ("failed", "Failed"),
        ("partial", "Partial"),
    ]

    source      = models.CharField(max_length=30)
    status      = models.CharField(max_length=10, choices=STATUS_CHOICES, default="running")
    started_at  = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    items_found = models.IntegerField(default=0)
    items_saved = models.IntegerField(default=0)
    error_msg   = models.TextField(blank=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self):
        return f"{self.source} – {self.status} @ {self.started_at:%Y-%m-%d %H:%M}"