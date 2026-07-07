from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    Opportunity, UserProfile, Recommendation,
     ActivityLog, Notification,
    NewsletterSubscriber, 
)
from opportunity.models import Bookmark
User = get_user_model()


class OpportunitySerializer(serializers.ModelSerializer):
    days_left = serializers.ReadOnlyField()

    class Meta:
        model  = Opportunity
        fields = [
            "id", "title", "amount", "deadline", "type",
            "host_country", "field", "description", "url",
            "is_active", "days_left", "created_at",
        ]


class UserProfileSerializer(serializers.ModelSerializer):
    # Expose the user's username and email (read-only) alongside profile data
    username   = serializers.CharField(source="user.username", read_only=True)
    email      = serializers.EmailField(source="user.email",    read_only=True)

    class Meta:
        model  = UserProfile
        fields = [
            "id", "username", "email",
            "gpa", "field_of_study", "nationality", "degree_level",
            "bio", "profile_picture", "profile_completion",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "username", "email", "profile_completion", "created_at", "updated_at"]

    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        # Recalculate completion after every update
        instance.calculate_completion()
        return instance


class RecommendationSerializer(serializers.ModelSerializer):
    # Inline the opportunity so the frontend gets everything in one response
    id           = serializers.IntegerField(source="opportunity.id",           read_only=True)
    title        = serializers.CharField(source="opportunity.title",           read_only=True)
    amount       = serializers.CharField(source="opportunity.amount",          read_only=True)
    deadline     = serializers.DateField(source="opportunity.deadline",        read_only=True)
    type         = serializers.CharField(source="opportunity.type",            read_only=True)
    host_country = serializers.CharField(source="opportunity.host_country",    read_only=True)
    field        = serializers.CharField(source="opportunity.field",           read_only=True)
    description  = serializers.CharField(source="opportunity.description",     read_only=True)
    url          = serializers.URLField(source="opportunity.url",              read_only=True)
    days_left    = serializers.ReadOnlyField(source="opportunity.days_left")

    class Meta:
        model  = Recommendation
        fields = [
            "id", "title", "amount", "deadline", "type",
            "host_country", "field", "description", "url",
            "match_score", "reason", "days_left", "created_at",
        ]


class BookmarkSerializer(serializers.ModelSerializer):
    opportunity_id   = serializers.IntegerField(write_only=True)
    # Return opportunity detail on read
    opportunity      = OpportunitySerializer(read_only=True)

    class Meta:
        model  = Bookmark
        fields = ["id", "opportunity_id", "opportunity", "created_at"]
        read_only_fields = ["id", "opportunity", "created_at"]

    def validate_opportunity_id(self, value):
        if not Opportunity.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError("Opportunity not found or inactive.")
        return value

    def create(self, validated_data):
        opp_id = validated_data.pop("opportunity_id")
        opp    = Opportunity.objects.get(pk=opp_id)
        user   = self.context["request"].user
        bookmark, _ = Bookmark.objects.get_or_create(user=user, opportunity=opp)
        return bookmark


class DeadlineSerializer(serializers.ModelSerializer):
    days_left = serializers.ReadOnlyField()

    class Meta:
        model  = Opportunity
        fields = ["id", "title", "deadline", "days_left"]

class ActivityLogSerializer(serializers.ModelSerializer):
    time     = serializers.ReadOnlyField(source="time_ago")
    # Map internal type to icon colour hints used by the frontend
    color    = serializers.SerializerMethodField()
    icon     = serializers.SerializerMethodField()

    class Meta:
        model  = ActivityLog
        fields = ["id", "activity_type", "text", "time", "color", "icon", "created_at"]

    def get_color(self, obj):
        return {
            "bookmark":  "#f0a500",
            "ai_match":  "#3d5af1",
            "profile":   "#059669",
            "deadline":  "#dc2626",
            "view":      "#0891b2",
            "apply":     "#7c3aed",
        }.get(obj.activity_type, "#8fa3bf")

    def get_icon(self, obj):
        """Return a string icon name; the frontend maps this to a Lucide icon."""
        return {
            "bookmark":  "BookmarkIcon",
            "ai_match":  "Sparkles",
            "profile":   "CheckCircle",
            "deadline":  "AlertTriangle",
            "view":      "Eye",
            "apply":     "Award",
        }.get(obj.activity_type, "Bell")



class NotificationSerializer(serializers.ModelSerializer):
    time = serializers.ReadOnlyField(source="time_ago")

    class Meta:
        model  = Notification
        fields = ["id", "text", "type", "is_read", "time", "created_at"]


class NotificationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Notification
        fields = ["is_read"]


class DashboardStatsSerializer(serializers.Serializer):
    """Read-only aggregate stats — built in the view, not a model."""
    total_matches      = serializers.IntegerField()
    saved_count        = serializers.IntegerField()
    avg_match          = serializers.IntegerField()
    expiring_soon      = serializers.IntegerField()
    best_match         = serializers.IntegerField()
    profile_completion = serializers.IntegerField()
    top_award          = serializers.CharField()
    countries          = serializers.IntegerField()



class NewsletterSerializer(serializers.ModelSerializer):
    class Meta:
        model  = NewsletterSubscriber
        fields = ["id", "email", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_email(self, value):
        if NewsletterSubscriber.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email is already subscribed.")
        return value


