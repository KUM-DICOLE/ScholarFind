from django.contrib import admin


from .models import ChatSession, ChatMessage


class ChatMessageInline(admin.TabularInline):
    model = ChatMessage
    extra = 0
    readonly_fields = ["sender", "text", "created_at"]
    can_delete = False


@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "is_active", "profile_complete_display", "created_at", "updated_at"]
    list_filter = ["is_active", "created_at"]
    search_fields = ["user__username", "user__email"]
    inlines = [ChatMessageInline]

    def profile_complete_display(self, obj):
        snap = obj.profile_snapshot or {}
        filled = sum(1 for v in snap.values() if v)
        return f"{filled}/{len(snap) if snap else 0} fields"

    profile_complete_display.short_description = "Profile"


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ["session", "sender", "text_preview", "created_at"]
    list_filter = ["sender", "created_at"]

    def text_preview(self, obj):
        return obj.text[:80]

    text_preview.short_description = "Message"