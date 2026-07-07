
from django.urls import path
from .views import GeminiChatView

urlpatterns = [
    # Matches frontend call to POST /api/chat/
    path("chat/", GeminiChatView.as_view(), name="gemini-chat"),
]