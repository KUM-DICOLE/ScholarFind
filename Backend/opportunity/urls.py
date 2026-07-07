from django.urls import path
from . import views
from .views import SaveExternalOpportunityView

urlpatterns = [
    # ── Opportunities ─────────────────────────────────────────────────────────
    path("opportunities/", views.OpportunityListView.as_view(),   name="opportunity-list"),
    path("opportunities/<int:pk>/", views.OpportunityDetailView.as_view(), name="opportunity-detail"),

    # ── Bookmarks ─────────────────────────────────────────────────────────────
    # GET + POST
    path("bookmarks/", views.BookmarkListCreateView.as_view(), name="bookmark-list-create"),
    # DELETE  (matches the JS: DELETE /api/bookmarks/<opportunity_id>/)
    path("bookmarks/<int:opportunity_id>/", views.BookmarkDeleteView.as_view(), name="bookmark-delete"),

    # ── Admin / scraping ──────────────────────────────────────────────────────
    path("scrape/", views.trigger_scrape, name="trigger-scrape"),
    path("scrape/logs/", views.scrape_logs,    name="scrape-logs"),
    path("opportunities/save-external/", SaveExternalOpportunityView.as_view(), name="save-external"),
]