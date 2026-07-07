from django.apps import AppConfig


class SettingsAppConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    # The Django app name must NOT clash with Django's built-in 'django.conf'.
    # We name the Python package  user_settings  (see setup guide).
    name         = "user_settings"
    verbose_name = "User Settings"

    def ready(self):
        import user_settings.signals  