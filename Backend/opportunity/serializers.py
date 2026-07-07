from rest_framework import serializers
from .models import Opportunity, Bookmark, ScrapeLog


# ── Opportunity ───────────────────────────────────────────────────────────────

class OpportunityListSerializer(serializers.ModelSerializer):
    """Lightweight serializer used by the card grid (Opportunities.jsx)."""

    days_left = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            "id", "category", "title", "organization",
            "amount", "deadline", "days_left",
            "type", "study_level", "host_country", "duration",
            "nationality_restriction", "major_keywords",
            "match_score", "url", "renewable",
        ]

    def get_days_left(self, obj):
        if not obj.deadline:
            return None
        from django.utils import timezone
        delta = obj.deadline - timezone.now().date()
        return delta.days


class OpportunityDetailSerializer(serializers.ModelSerializer):
    """Full serializer used by OpportunityDetail.jsx (includes eligibility & benefits)."""

    days_left = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            "id", "category", "title", "organization", "description",
            "amount", "deadline", "days_left", "gpa_required",
            "type", "study_level", "host_country", "duration",
            "nationality_restriction", "major_keywords",
            "eligibility", "benefits",
            "match_score", "url", "renewable",
            "source", "last_scraped",
        ]

    def get_days_left(self, obj):
        if not obj.deadline:
            return None
        from django.utils import timezone
        delta = obj.deadline - timezone.now().date()
        return delta.days


class BookmarkSerializer(serializers.ModelSerializer):
    opportunity_id = serializers.IntegerField(source="opportunity.id", read_only=True)
    opportunity    = OpportunityListSerializer(read_only=True)

    class Meta:
        model  = Bookmark
        fields = ["id", "opportunity_id", "opportunity", "created_at"]
        read_only_fields = ["id", "created_at"]

    def create(self, validated_data):
        user        = self.context["request"].user
        opportunity = validated_data["opportunity"]
        bookmark, _ = Bookmark.objects.get_or_create(user=user, opportunity=opportunity)
        return bookmark
# ── ScrapeLog (admin / debug endpoint) ───────────────────────────────────────

class ScrapeLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScrapeLog
        fields = "__all__"