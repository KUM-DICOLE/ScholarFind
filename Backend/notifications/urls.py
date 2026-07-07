from django.urls import path
from .views import (
    NotificationListView,
    NotificationReadView,
    NotificationMarkAllReadView,
    NotificationDeleteView,
    NotificationClearAllView,
    NotificationStatsView,
    NotificationSettingsView,
)

# All routes mount under  /api/notifications/  in the project urls.py
urlpatterns = [
    # List all notifications
    path("",                   NotificationListView.as_view(),        name="notification-list"),

    # Stats strip
    path("stats/",             NotificationStatsView.as_view(),       name="notification-stats"),

    # Mark all read in one call
    path("mark-all-read/",     NotificationMarkAllReadView.as_view(), name="notification-mark-all-read"),

    # Clear all
    path("clear/",             NotificationClearAllView.as_view(),    name="notification-clear-all"),

    # Per-notification actions
    path("<int:pk>/read/",     NotificationReadView.as_view(),        name="notification-read"),
    path("<int:pk>/",          NotificationDeleteView.as_view(),      name="notification-delete"),

    # User preferences
    path("settings/",          NotificationSettingsView.as_view(),    name="notification-settings"),
]