from django.contrib import admin
from .models import (
    Opportunity, UserProfile, Recommendation,
    ActivityLog, Notification,
    NewsletterSubscriber, 
)

@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display   = ("title", "type", "host_country", "field", "deadline", "is_active", "days_left")
    list_filter    = ("type", "host_country", "field", "is_active")
    search_fields  = ("title", "description", "host_country")
    list_editable  = ("is_active",)
    ordering       = ("deadline",)
    date_hierarchy = "deadline"

    @admin.display(description="Days Left")
    def days_left(self, obj):
        d = obj.days_left
        return f"{d}d" if d is not None else "Expired"


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display  = ("user", "field_of_study", "nationality", "degree_level", "gpa", "profile_completion")
    list_filter   = ("degree_level", "nationality")
    search_fields = ("user__email", "user__username", "field_of_study", "nationality")
    readonly_fields = ("profile_completion", "created_at", "updated_at")

    actions = ["recalculate_completion"]

    @admin.action(description="Recalculate profile completion for selected users")
    def recalculate_completion(self, request, queryset):
        for profile in queryset:
            profile.calculate_completion()
        self.message_user(request, f"Recalculated completion for {queryset.count()} profiles.")


@admin.register(Recommendation)
class RecommendationAdmin(admin.ModelAdmin):
    list_display  = ("user", "opportunity", "match_score", "created_at")
    list_filter   = ("match_score",)
    search_fields = ("user__email", "opportunity__title")
    ordering      = ("-match_score",)
    raw_id_fields = ("user", "opportunity")


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display  = ("user", "activity_type", "text", "created_at")
    list_filter   = ("activity_type",)
    search_fields = ("user__email", "text")
    readonly_fields = ("created_at",)


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display   = ("user", "type", "text", "is_read", "created_at")
    list_filter    = ("type", "is_read")
    search_fields  = ("user__email", "text")
    list_editable  = ("is_read",)
    readonly_fields = ("created_at",)

    actions = ["mark_all_read"]

    @admin.action(description="Mark selected notifications as read")
    def mark_all_read(self, request, queryset):
        updated = queryset.update(is_read=True)
        self.message_user(request, f"Marked {updated} notifications as read.")


@admin.register(NewsletterSubscriber)
class NewsletterSubscriberAdmin(admin.ModelAdmin):
    list_display  = ("email", "created_at")
    search_fields = ("email",)
    readonly_fields = ("created_at",)


