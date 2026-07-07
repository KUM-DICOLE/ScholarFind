# main urls.py
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def api_root(request):
    return JsonResponse({
        "status": "ok",
        "message": "Scholarship Aggregator API",
        "version": "1.0",
        "endpoints": {
            "admin":         "/admin/",
            "auth":          "/api/auth/",           # Knox built-in endpoints
            "register":      "/api/register/",
            "login":         "/api/login/",
            "opportunities": "/api/opportunities/",
            "bookmarks":     "/api/bookmarks/",
            "profile":       "/api/profile/",
            "applications":  "/api/applications/",
            "users":         "/api/users/",
            "dashboard":     "/api/dashboard/",
            "settings":      "/api/settings/",
            "notifications": "/api/notifications/",
        },
    })


urlpatterns = [
    path("", api_root, name="api-root"),
    path("admin/", admin.site.urls),
    
    # Knox built-in URLs (logout, etc.)
    path("api/auth/", include("knox.urls")),
    
    # Your custom auth endpoints
    path("api/", include("users.urls")),
    path("api/", include("opportunity.urls")),
    path("api/", include("application.urls")),
    path("api/", include("chatAI.urls")),
    path("api/dashboard/", include("dashboard.urls")),
    path("api/settings/", include("user_settings.urls")),
    path("api/notifications/", include("notifications.urls")),
]