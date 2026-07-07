from django.db import models
from django.conf import settings  

class ChatSession(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chat_sessions",
        db_index=True,             
    )
    preference_weights = models.JSONField(default=dict, blank=True)
    exclusions = models.JSONField(default=list, blank=True)
    profile_snapshot = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)  
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"Session {self.id} — {self.user.username}"


class ChatMessage(models.Model):
    SENDER_CHOICES = [("user", "User"), ("bot", "Bot")]

    session = models.ForeignKey(
        ChatSession,
        on_delete=models.CASCADE,
        related_name="messages",
        db_index=True,              # ← speeds up history loading
    )
    sender = models.CharField(max_length=10, choices=SENDER_CHOICES)
    text = models.TextField()
    recommendations = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.sender}: {self.text[:60]}"