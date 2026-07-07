from django.contrib import admin
from .models import Profile, Application


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = [
        "user",
        "full_name",
        "email",
        "study_level",
        "major",
        "nationality",
        "profile_complete",
        "updated_at",
    ]
    list_filter = ["study_level", "major", "nationality"]
    search_fields = ["user__username", "full_name", "email"]


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = [
        "user",
        "title",
        "stage",
        "deadline",
        "host_country",
        "added",
    ]
    list_filter = ["stage", "host_country"]
    search_fields = ["user__username", "title"]