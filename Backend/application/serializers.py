from rest_framework import serializers
from .models import Profile, Application


class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Profile
        fields = [
            "id",
            "username",
            "full_name",
            "email",
            "gpa",
            "major",
            "nationality",
            "study_level",
            "field_of_interest",
            "funding_preferences",
            "bio",
            "linkedin",
            "notifications_email",
            "notifications_deadline",
            "notifications_new_matches",
            "profile_complete",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["profile_complete", "created_at", "updated_at"]


class ApplicationSerializer(serializers.ModelSerializer):
    opp_id = serializers.IntegerField(
        source="opportunity_id", read_only=True, allow_null=True
    )

    class Meta:
        model = Application
        fields = [
            "id",
            "opp_id",
            "opportunity",
            "title",
            "amount",
            "deadline",
            "host_country",
            "match_score",
            "stage",
            "notes",
            "added",
            "user",
        ]
        read_only_fields = ["user", "added"]