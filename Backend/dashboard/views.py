from django.shortcuts import render
from opportunity.models import Bookmark
# Create your views here.
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Opportunity, UserProfile, Recommendation,
    ActivityLog, Notification,
    NewsletterSubscriber, 
)
from .serializers import (
    OpportunitySerializer, UserProfileSerializer, RecommendationSerializer,
    BookmarkSerializer, DeadlineSerializer, ActivityLogSerializer,
    NotificationSerializer, NotificationUpdateSerializer,
    DashboardStatsSerializer, NewsletterSerializer,
   
)

#  HELPERS
def _log_activity(user, activity_type, text, opportunity=None):
    """Convenience wrapper: create an ActivityLog entry."""
    ActivityLog.objects.create(
        user=user,
        activity_type=activity_type,
        text=text,
        opportunity=opportunity,
    )


def _get_or_create_profile(user):
    profile, _ = UserProfile.objects.get_or_create(user=user)
    return profile


class UserProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile    = _get_or_create_profile(request.user)
        serializer = UserProfileSerializer(profile, context={"request": request})
        return Response(serializer.data)

    def patch(self, request):
        profile    = _get_or_create_profile(request.user)
        serializer = UserProfileSerializer(
            profile, data=request.data, partial=True, context={"request": request}
        )
        if serializer.is_valid():
            serializer.save()
            _log_activity(request.user, "profile", "Profile updated successfully")
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user  = request.user
        today = timezone.now().date()

        # Recommendations for this user
        recs = Recommendation.objects.filter(user=user).select_related("opportunity")

        total_matches = recs.count()
        saved_count   = Bookmark.objects.filter(user=user).count()

        scores        = [r.match_score for r in recs]
        avg_match     = round(sum(scores) / len(scores)) if scores else 0
        best_match    = max(scores) if scores else 0

        # Expiring within 30 days
        expiring_soon = sum(
            1 for r in recs
            if r.opportunity.deadline
            and 0 <= (r.opportunity.deadline - today).days <= 30
        )

        # Profile completion
        profile    = _get_or_create_profile(user)
        completion = profile.profile_completion

        # Top award (highest match_score opportunity amount)
        top_rec    = recs.order_by("-match_score").first()
        top_award  = top_rec.opportunity.amount if top_rec else "N/A"

        # Distinct countries in recommendations
        countries  = (
            recs.values_list("opportunity__host_country", flat=True)
            .distinct()
            .count()
        )

        data = {
            "total_matches":      total_matches,
            "saved_count":        saved_count,
            "avg_match":          avg_match,
            "expiring_soon":      expiring_soon,
            "best_match":         best_match,
            "profile_completion": completion,
            "top_award":          top_award,
            "countries":          countries,
        }
        return Response(DashboardStatsSerializer(data).data)


class RecommendationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        recs = (
            Recommendation.objects
            .filter(user=request.user)
            .select_related("opportunity")
            .order_by("-match_score")
        )
        serializer = RecommendationSerializer(recs, many=True)
        return Response(serializer.data)


class BookmarkListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        bookmarks  = Bookmark.objects.filter(user=request.user).select_related("opportunity")
        serializer = BookmarkSerializer(bookmarks, many=True, context={"request": request})
        return Response(serializer.data)

    def post(self, request):
        serializer = BookmarkSerializer(data=request.data, context={"request": request})
        if serializer.is_valid():
            bookmark = serializer.save()
            _log_activity(
                request.user,
                "bookmark",
                f"You saved {bookmark.opportunity.title}",
                opportunity=bookmark.opportunity,
            )
            return Response(
                BookmarkSerializer(bookmark, context={"request": request}).data,
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BookmarkDeleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, opportunity_id):
        try:
            bookmark = Bookmark.objects.get(user=request.user, opportunity_id=opportunity_id)
        except Bookmark.DoesNotExist:
            return Response({"detail": "Bookmark not found."}, status=status.HTTP_404_NOT_FOUND)

        opp_title = bookmark.opportunity.title
        bookmark.delete()
        _log_activity(request.user, "bookmark", f"You removed {opp_title} from saved list")
        return Response(status=status.HTTP_204_NO_CONTENT)


class UpcomingDeadlinesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from opportunity.models import Bookmark
        today = timezone.now().date()

        # Get opportunity IDs bookmarked by this user
        bookmarked_opp_ids = Bookmark.objects.filter(
            user=request.user
        ).values_list("opportunity_id", flat=True)

        # Use dashboard's Opportunity model filtered by those IDs
        opps = (
            Opportunity.objects
            .filter(
                id__in=bookmarked_opp_ids,
                deadline__gte=today,
                is_active=True,
            )
            .order_by("deadline")[:10]
        )
        serializer = DeadlineSerializer(opps, many=True)
        return Response(serializer.data)


class ActivityFeedView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        logs       = ActivityLog.objects.filter(user=request.user)[:20]
        serializer = ActivityLogSerializer(logs, many=True)
        return Response(serializer.data)


class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifs     = Notification.objects.filter(user=request.user)[:30]
        serializer = NotificationSerializer(notifs, many=True)
        return Response(serializer.data)


class NotificationUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        try:
            notif = Notification.objects.get(pk=pk, user=request.user)
        except Notification.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = NotificationUpdateSerializer(notif, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(NotificationSerializer(notif).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class NewsletterView(APIView):
    # Allow unauthenticated so even landing-page visitors can subscribe
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = NewsletterSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"detail": "Subscribed successfully!"},
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)



