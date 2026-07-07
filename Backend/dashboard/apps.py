from django.apps import AppConfig


class DashboardConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name               = "dashboard"
    verbose_name       = "Dashboard"

    def ready(self):
        # Import signals so they register when Django starts
        import dashboard.signals  # noqa: F401