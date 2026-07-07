from django.urls import path
from .views import ProfileView, ApplicationListCreateView, ApplicationDetailView

urlpatterns = [
    path("profile/", ProfileView.as_view(), name="profile"),
    path("applications/", ApplicationListCreateView.as_view(), name="applications"),
    path("applications/<int:pk>/", ApplicationDetailView.as_view(), name="application-detail"),
]