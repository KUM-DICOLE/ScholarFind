from django.urls import path
from .views import (
    NotificationPreferenceView,
    AppearanceSettingsView,
    PrivacySettingsView,
    PasswordChangeView,
    AccountDeleteView,
)

# All routes mount under  /api/settings/  in the project urls.py
urlpatterns = [
    # Notification preferences
    path("notifications/",     NotificationPreferenceView.as_view(), name="settings-notifications"),

    # Appearance (theme + language)
    path("appearance/",        AppearanceSettingsView.as_view(),     name="settings-appearance"),

    # Privacy
    path("privacy/",           PrivacySettingsView.as_view(),        name="settings-privacy"),

    # Password change
    path("password/change/",   PasswordChangeView.as_view(),         name="settings-password-change"),

    # Account deletion
    path("account/",           AccountDeleteView.as_view(),          name="settings-account-delete"),
]