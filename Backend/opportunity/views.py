from django.shortcuts import render
from django.db.models import Q
from django.utils.text import slugify
from django.utils.dateparse import parse_date
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView

from .models import Opportunity, Bookmark, ScrapeLog
from .serializers import (
    OpportunityListSerializer,
    OpportunityDetailSerializer,
    BookmarkSerializer,
    ScrapeLogSerializer,
)


class OpportunityPagination(PageNumberPagination):
    page_size             = 12
    page_size_query_param = "page_size"
    max_page_size         = 50


class OpportunityListView(generics.ListAPIView):
    """
    GET /api/opportunities/
    Query params:
      search    : free-text search across title, description, keywords
      category  : scholarship | internship | grant
      type      : Full Funding | Merit-Based | …
      level     : Undergraduate | Masters | PhD | Postdoc
      region    : Africa | Asia | Europe | North America | Global
      sort      : match (default) | deadline
      page / page_size

    Web-search fallback
    ───────────────────
    When `search` is provided but produces zero DB rows, the view
    automatically calls `search_and_persist()` which:
      1. Asks Gemini (with Google Search grounding) for matching results.
      2. Upserts each result into the Opportunity table.
      3. Re-runs the DB query so the response shape is identical to a
         normal DB hit — the frontend needs no changes.

    The fallback is skipped when:
      - No search term is given (browsing the full catalog).
      - The DB already has results for this query.
      - Gemini / the network is unavailable (degrades to empty result set).
    """

    serializer_class   = OpportunityListSerializer
    pagination_class   = OpportunityPagination
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = Opportunity.objects.all()
        category = self.request.query_params.get("category")
        if category in ("scholarship", "internship", "grant"):
            qs = qs.filter(category=category)
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(organization__icontains=search)
                | Q(host_country__icontains=search)
                | Q(major_keywords__icontains=search)
            )

        opp_type = self.request.query_params.get("type")
        if opp_type:
            qs = qs.filter(type=opp_type)
        level = self.request.query_params.get("level")
        if level:
            qs = qs.filter(study_level__icontains=level)
        region = self.request.query_params.get("region")
        REGION_MAP = {
            "Africa":        ["Africa", "African", "Sub-Saharan"],
            "Asia":          ["Asia", "Asian", "Indo-Pacific"],
            "Europe":        ["Europe", "EU", "European"],
            "North America": ["USA", "Canada", "US/Canada", "North America"],
            "Global":        ["Worldwide", "All countries", "Open", "Global"],
        }
        if region and region in REGION_MAP:
            region_q = Q()
            for kw in REGION_MAP[region]:
                region_q |= Q(nationality_restriction__icontains=kw)
                region_q |= Q(host_country__icontains=kw)
            qs = qs.filter(region_q)
        sort = self.request.query_params.get("sort", "match")
        if sort == "deadline":
            from django.db.models.functions import Coalesce
            from django.db.models import Value
            import datetime
            qs = qs.order_by(
                Coalesce("deadline", Value(datetime.date(9999, 12, 31))).asc()
            )
        else:
            qs = qs.order_by("-match_score", "deadline")

        return qs

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        search   = request.query_params.get("search", "").strip()
        if search and not queryset.exists():
            level = request.query_params.get("level", "")
            self._web_fallback(search, level)
            queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            response   = self.get_paginated_response(serializer.data)
            # Tell the frontend whether these results came from the web
            response.data["web_search_used"] = getattr(self, "_used_web_search", False)
            return response

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def _web_fallback(self, query: str, study_level: str = "") -> None:
        """
        Call search_and_persist and flip the flag so the response can
        tell the frontend it triggered a live web search.
        """
        try:
            from .web_search import search_and_persist
            results = search_and_persist(query, study_level)
            self._used_web_search = bool(results)
        except Exception as exc:
            print(f"OpportunityListView web fallback error: {exc}")
            self._used_web_search = False


class OpportunityDetailView(generics.RetrieveAPIView):
    """GET /api/opportunities/<id>/"""

    queryset           = Opportunity.objects.all()
    serializer_class   = OpportunityDetailSerializer
    permission_classes = [AllowAny]


class BookmarkListCreateView(generics.ListCreateAPIView):
    serializer_class   = BookmarkSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Bookmark.objects.filter(user=self.request.user)
            .select_related("opportunity")
            .order_by("-created_at")
        )

    def create(self, request, *args, **kwargs):
        # Accept opportunity_id directly — bypass the serializer write field
        opp_id = request.data.get("opportunity_id")
        if not opp_id:
            return Response(
                {"error": "opportunity_id is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            opportunity = Opportunity.objects.get(id=opp_id)
        except Opportunity.DoesNotExist:
            return Response(
                {"error": f"Opportunity {opp_id} not found"},
                status=status.HTTP_404_NOT_FOUND,
            )
        bookmark, created = Bookmark.objects.get_or_create(
            user=request.user,
            opportunity=opportunity,
        )
        return Response(
            BookmarkSerializer(bookmark, context={"request": request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

class BookmarkDeleteView(generics.DestroyAPIView):
    """DELETE /api/bookmarks/<opportunity_id>/"""

    permission_classes = [IsAuthenticated]

    def get_object(self):
        return generics.get_object_or_404(
            Bookmark,
            user=self.request.user,
            opportunity_id=self.kwargs["opportunity_id"],
        )

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["POST"])
@permission_classes([IsAdminUser])
def trigger_scrape(request):
    """
    POST /api/scrape/
    Body (optional): { "sources": ["commonwealth", "daad", "mastercard", "hawaii"] }
    """
    from .tasks import (
        scrape_commonwealth,
        scrape_daad,
        scrape_mastercard,
        scrape_hawaii,
    )

    TASK_MAP = {
        "commonwealth": scrape_commonwealth,
        "daad":         scrape_daad,
        "mastercard":   scrape_mastercard,
        "hawaii":       scrape_hawaii,
    }

    sources = request.data.get("sources", list(TASK_MAP.keys()))
    invalid = [s for s in sources if s not in TASK_MAP]
    if invalid:
        return Response(
            {"error": f"Unknown sources: {invalid}. Valid: {list(TASK_MAP.keys())}"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    task_ids = {}
    for source in sources:
        result = TASK_MAP[source].delay()
        task_ids[source] = result.id

    return Response(
        {"message": "Scraping tasks enqueued.", "task_ids": task_ids},
        status=status.HTTP_202_ACCEPTED,
    )


@api_view(["GET"])
@permission_classes([IsAdminUser])
def scrape_logs(request):
    """GET /api/scrape/logs/ — last 50 scraping runs."""
    logs = ScrapeLog.objects.all()[:50]
    return Response(ScrapeLogSerializer(logs, many=True).data)

class SaveExternalOpportunityView(APIView):
    """
    POST /api/opportunities/save-external/
    Upserts a web-found scholarship into the Opportunity table.
    Returns the opportunity id so the frontend can bookmark it immediately.

    Also exposes `save_external` as a static method so GeminiChatView
    can call it directly without an HTTP round-trip.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        result = self.save_external(request.data)
        if "error" in result:
            return Response(result, status=status.HTTP_400_BAD_REQUEST)
        code = status.HTTP_201_CREATED if result.get("created") else status.HTTP_200_OK
        return Response(result, status=code)

    @staticmethod
    def save_external(data: dict) -> dict:
        """
        Reusable upsert — called from the API view AND from GeminiChatView.
        Dedup key: source="web"  +  source_id=slugify(title+host_country).
        """
        title = data.get("title", "").strip()
        if not title:
            return {"error": "title is required"}

        host_country = data.get("host_country", "Various")
        source_id    = slugify(f"{title}-{host_country}")[:200]

        raw_deadline = data.get("deadline")
        deadline = None
        if raw_deadline and raw_deadline not in ("Rolling", "Varies", ""):
            try:
                deadline = parse_date(str(raw_deadline)[:10])
            except Exception:
                deadline = None

        # Infer category from the type string
        raw_type = data.get("type", "")
        if "internship" in raw_type.lower():
            category = "internship"
        elif "grant" in raw_type.lower():
            category = "grant"
        else:
            category = "scholarship"

        obj, created = Opportunity.objects.get_or_create(
            source="web",
            source_id=source_id,
            defaults={
                "title":                   title,
                "host_country":            host_country,
                "amount":                  data.get("amount", ""),
                "deadline":                deadline,
                "type":                    raw_type or "Unknown",
                "description":             data.get("description", ""),
                "url":                     data.get("url", ""),
                "organization":            data.get("organization", ""),
                "category":                category,
                "study_level":             data.get("study_level", ""),
                "eligibility":             [],
                "major_keywords":          [],
                "benefits":                [],
                "nationality_restriction": "",
                "match_score":             75,
            },
        )

        return {"id": obj.id, "title": obj.title, "created": created}