# import os
# from celery import Celery

# os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

# app = Celery("opportunity")
# app.config_from_object("django.conf:settings", namespace="CELERY")
# app.autodiscover_tasks()

"""
auth/celery.py
──────────────
Celery application entry point for the ScholarFind backend.
The project is named "auth" so this file lives at auth/celery.py.
"""

import os
from celery import Celery

# Tell Celery which Django settings module to use
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "auth.settings")

app = Celery("auth")

# Read Celery config from Django settings (keys prefixed with CELERY_)
app.config_from_object("django.conf:settings", namespace="CELERY")

# Auto-discover tasks in all INSTALLED_APPS
app.autodiscover_tasks()


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f"Request: {self.request!r}")