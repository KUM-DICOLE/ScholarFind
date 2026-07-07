# from django.urls import path
# from .views import (
#     UserProfileView,
#     DashboardStatsView,
#     RecommendationListView,
#     BookmarkListCreateView,
#     BookmarkDeleteView,
#     UpcomingDeadlinesView,
#     ActivityFeedView,
#     NotificationListView,
#     NotificationUpdateView,
#     NewsletterView,
    
# )

# # All routes are mounted under  /api/dashboard/  in the project urls.py
# urlpatterns = [
#     # Profile
#     path("profile/",                    UserProfileView.as_view(),          name="dashboard-profile"),

#     # Stats
#     path("stats/",                      DashboardStatsView.as_view(),       name="dashboard-stats"),

#     # Recommendations
#     path("recommendations/",            RecommendationListView.as_view(),   name="dashboard-recommendations"),

#     # Bookmarks
#     path("bookmarks/",                  BookmarkListCreateView.as_view(),   name="dashboard-bookmarks"),
#     path("bookmarks/<int:opportunity_id>/", BookmarkDeleteView.as_view(),   name="dashboard-bookmark-delete"),

#     # Deadlines
#     path("deadlines/",                  UpcomingDeadlinesView.as_view(),    name="dashboard-deadlines"),

#     # Activity feed
#     path("activity/",                   ActivityFeedView.as_view(),         name="dashboard-activity"),

#     # Notifications
#     path("notifications/",              NotificationListView.as_view(),     name="dashboard-notifications"),
#     path("notifications/<int:pk>/",     NotificationUpdateView.as_view(),   name="dashboard-notification-update"),

#     # Newsletter
#     path("newsletter/",                 NewsletterView.as_view(),           name="dashboard-newsletter"),

#     # # AI Chat
#     # path("chat/",                       ChatView.as_view(),                 name="dashboard-chat"),
# ]

from django.urls import path
from chatAI.views import GeminiChatView   # ← import from chatAI
from .views import (
    UserProfileView, DashboardStatsView, RecommendationListView,
    BookmarkListCreateView, BookmarkDeleteView,
    UpcomingDeadlinesView, ActivityFeedView,
    NotificationListView, NotificationUpdateView, NewsletterView,
)

urlpatterns = [
    path("profile/",                  UserProfileView.as_view(),         name="dashboard-profile"),
    path("stats/",                    DashboardStatsView.as_view(),      name="dashboard-stats"),
    path("recommendations/",          RecommendationListView.as_view(),  name="dashboard-recommendations"),
    path("bookmarks/",                BookmarkListCreateView.as_view(),  name="dashboard-bookmarks"),
    path("bookmarks/<int:opportunity_id>/", BookmarkDeleteView.as_view(), name="dashboard-bookmark-delete"),
    path("deadlines/",                UpcomingDeadlinesView.as_view(),   name="dashboard-deadlines"),
    path("activity/",                 ActivityFeedView.as_view(),        name="dashboard-activity"),
    path("notifications/",            NotificationListView.as_view(),    name="dashboard-notifications"),
    path("notifications/<int:pk>/",   NotificationUpdateView.as_view(),  name="dashboard-notification-update"),
    path("newsletter/",               NewsletterView.as_view(),          name="dashboard-newsletter"),
    path("chat/",                     GeminiChatView.as_view(),          name="dashboard-chat"),  # ← uses chatAI
]