import json
import re
from django.db.models import Q
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from .models import ChatSession, ChatMessage
from .gemini_service import GeminiService
from .serializers import ChatRequestSerializer
from opportunity.views import SaveExternalOpportunityView
try:
    from opportunity.models import Opportunity as ScholarshipModel
except ImportError:
    ScholarshipModel = None


class GeminiChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user_message = serializer.validated_data["message"].strip()
        user = request.user

        session, _ = ChatSession.objects.get_or_create(
            user=user,
            is_active=True,
            defaults={"preference_weights": {}, "exclusions": [], "profile_snapshot": {}},
        )

        recent_msgs = list(
            reversed(ChatMessage.objects.filter(session=session).order_by("-created_at")[:10])
        )
        history_text = "".join(
            f"{'User' if m.sender == 'user' else 'Assistant'}: {m.text}\n"
            for m in recent_msgs
        )

        profile      = dict(session.profile_snapshot or {})
        exclusions   = list(session.exclusions or [])
        pref_weights = dict(session.preference_weights or {})
        self._extract_slots_and_commands(user_message, profile, exclusions, pref_weights)

        session.profile_snapshot   = profile
        session.exclusions         = exclusions
        session.preference_weights = pref_weights
        session.save()

        # db_scholarships  = self._query_scholarships(profile, exclusions, pref_weights)
        db_scholarships  = self._query_scholarships(profile, exclusions, pref_weights)
        web_scholarships = self._search_web_scholarships(user_message, profile)
        web_scholarships = self._persist_web_scholarships(web_scholarships)
        

        db_context  = self._build_db_context(db_scholarships)
        web_context = self._build_web_context(web_scholarships)

        system_instruction = (
            "You are ScholarFind AI, a knowledgeable scholarship assistant. "
            "Write detailed, well-formatted responses using markdown. "
            "Use ## for section headers, **bold** for scholarship names, and bullet points for details. "
            "For every scholarship include: name, amount, deadline, eligibility, country, and the official URL as a markdown link like [Apply Here](https://url.com). "
            "Be thorough — include 5-8 scholarships per response when available. "
            "Only use real URLs from the web search results provided. Never fabricate links."
        )

        master_prompt = (
            "CONVERSATION HISTORY:\n"
            + (history_text or "No prior messages.")
            + "\n\nUSER PROFILE (may be incomplete — that is fine):\n"
            + f"- GPA: {profile.get('gpa', 'Not provided')}\n"
            + f"- Major: {profile.get('major', 'Not provided')}\n"
            + f"- Study Level: {profile.get('study_level', 'Not provided')}\n"
            + f"- Nationality: {profile.get('nationality', 'Not provided')}\n"
            + f"- Funding Preferences: {profile.get('funding_preferences', 'Not provided')}\n"
            + f"- Fields of Interest: {profile.get('field_of_interest', 'Not provided')}\n"
            + "\nACTIVE PREFERENCES:\n"
            + f"- Priority Weights: {json.dumps(pref_weights) or 'None'}\n"
            + f"- Exclusions: {json.dumps(exclusions) or 'None'}\n"
            + "\nVERIFIED DATABASE SCHOLARSHIPS:\n"
            + db_context
            + "\n\nLIVE WEB SCHOLARSHIPS (from Google — include these with their real URLs):\n"
            + web_context
            + f"\n\nUSER MESSAGE: {user_message}\n"
            + "\nInstructions:\n"
            + "- Write a detailed markdown-formatted response with ## headers and bullet points.\n"
            + "- For each scholarship use this format:\n"
            + "  ## Scholarship Name\n"
            + "  - **Amount:** value\n"
            + "  - **Deadline:** date\n"
            + "  - **Country:** country\n"
            + "  - **Eligibility:** who can apply\n"
            + "  - [Apply Here](real_url_from_web_results)\n"
            + "- Group scholarships by category if helpful e.g. ## Full Funding, ## Research Grants.\n"
            + "- Use database results first, then web results.\n"
            + "- End with one short follow-up question to refine results further.\n"
            + "- Never invent URLs — only use links from the web search results provided above.\n"
        )

        try:
            gemini   = GeminiService()
            ai_reply = gemini.generate_text(
                prompt=master_prompt,
                system_instruction=system_instruction,
                enable_search=True,
            )

            ChatMessage.objects.create(session=session, sender="user", text=user_message)
            ChatMessage.objects.create(session=session, sender="bot",  text=ai_reply)

            recommendations = (
                self._serialize_db_recommendations(db_scholarships, profile, pref_weights)
                + self._serialize_web_recommendations(web_scholarships)
            )

            return Response({
                "reply": ai_reply,
                "recommendations": recommendations,
                "profile": profile,
                "session": {
                    "preference_weights": pref_weights,
                    "exclusions": exclusions,
                    "profile_snapshot": profile,
                },
                "meta": {
                    "db_count":        len(db_scholarships),
                    "web_count":       len(web_scholarships),
                    "used_web_search": True,
                },
            }, status=status.HTTP_200_OK)

        except Exception as e:
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                return Response(
                    {"error": "The AI is temporarily rate-limited. Please wait 1 minute and try again."},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )
            return Response(
                {"error": f"AI service error: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def _extract_slots_and_commands(self, message, profile, exclusions, pref_weights):
        msg = message.lower()

        if any(k in msg for k in ["gpa", "grade", "cgpa", "first class", "second class"]):
            if "first class" in msg:
                profile["gpa"] = "First Class"
            elif "second class upper" in msg or "2:1" in msg:
                profile["gpa"] = "Second Class Upper"
            else:
                m = re.search(r"(\d+\.?\d*)", msg)
                if m:
                    val = float(m.group(1))
                    if 0 <= val <= 4.5:
                        profile["gpa"] = str(val)

        for maj in [
            "computer science", "engineering", "medicine", "business", "law",
            "social sciences", "arts & humanities", "arts", "humanities",
            "biology", "physics", "chemistry", "mathematics", "economics",
            "data science", "artificial intelligence", "machine learning",
            "cybersecurity", "software engineering", "electrical engineering",
        ]:
            if maj in msg:
                profile["major"] = maj.title()
                break

        for lvl in ["undergraduate", "masters", "phd", "postdoc", "doctorate"]:
            if lvl in msg:
                profile["study_level"] = "PhD" if lvl in ("phd", "doctorate") else lvl.title()
                break

        for nat in [
            "cameroonian", "nigerian", "kenyan", "ghanaian", "south african",
            "ethiopian", "senegalese", "indian", "pakistani", "bangladeshi",
            "ugandan", "tanzanian", "zambian", "zimbabwean", "rwandan",
        ]:
            if nat in msg:
                profile["nationality"] = nat.title()
                break

        if any(k in msg for k in ["exclude", "don't want", "no ", "remove ", "avoid"]):
            for country, code in [
                ("united kingdom", "UK"), ("uk", "UK"),
                ("united states", "USA"), ("usa", "USA"), ("us", "USA"),
                ("canada", "Canada"), ("europe", "Europe"), ("australia", "Australia"),
            ]:
                if country in msg and code not in exclusions:
                    exclusions.append(code)

        if any(k in msg for k in ["prioritise", "prioritize", "important", "weight", "focus on"]):
            if any(k in msg for k in ["gpa", "grade", "score"]):      pref_weights["gpa"]          = 0.9
            if any(k in msg for k in ["major", "field", "subject"]):  pref_weights["major"]        = 0.9
            if any(k in msg for k in ["nationality", "country"]):     pref_weights["nationality"]  = 0.9
            if any(k in msg for k in ["deadline", "time", "urgent"]): pref_weights["deadline"]     = 0.9
            if any(k in msg for k in ["funding", "amount", "money"]): pref_weights["funding_type"] = 0.9

        for ft in ["full funding", "partial funding", "merit-based", "need-based", "research funding"]:
            if ft in msg:
                profile.setdefault("funding_preferences", [])
                if ft.title() not in profile["funding_preferences"]:
                    profile["funding_preferences"].append(ft.title())

    def _query_scholarships(self, profile, exclusions, pref_weights):
        if ScholarshipModel is None:
            return []
        try:
            qs = ScholarshipModel.objects.filter(deadline__gte=timezone.now().date())
            for ex in exclusions:
                if isinstance(ex, str):
                    qs = qs.exclude(
                        Q(host_country__icontains=ex)
                        | Q(type__icontains=ex)
                        | Q(title__icontains=ex)
                    )
            if profile.get("major"):
                qs = qs.filter(
                    Q(major_keywords__icontains=profile["major"])
                    | Q(eligibility__icontains=profile["major"])
                    | Q(description__icontains=profile["major"])
                )
            if profile.get("study_level"):
                qs = qs.filter(
                    Q(eligibility__icontains=profile["study_level"])
                    | Q(description__icontains=profile["study_level"])
                )
            if profile.get("nationality"):
                qs = qs.filter(
                    Q(nationality_restriction__icontains=profile["nationality"])
                    | Q(description__icontains=profile["nationality"])
                    | Q(host_country__icontains=profile["nationality"])
                )
            return list(qs.order_by("-deadline")[:20])
        except Exception as e:
            print(f"DB query error: {e}")
            return []

    def _search_web_scholarships(self, user_message, profile):
        profile_str = json.dumps(profile, indent=2) if profile else "No profile — search broadly."
        prompt = (
            'You are a scholarship research agent with live Google Search access.\n\n'
            f'User request: "{user_message}"\n'
            f'User profile: {profile_str}\n\n'
            'Search NOW for current open scholarships matching this request.\n'
            'Focus on: Commonwealth, Chevening, DAAD, Fulbright, Mastercard Foundation,\n'
            'Erasmus Mundus, Aga Khan, Gates Cambridge, Rhodes, PTDF, TETFund.\n\n'
            'CRITICAL: Every scholarship MUST have a real working URL.\n\n'
            'Return ONLY a valid JSON array — no markdown, no explanation:\n'
            '[\n'
            '  {\n'
            '    "title": "Exact scholarship name",\n'
            '    "amount": "Funding amount",\n'
            '    "deadline": "YYYY-MM-DD or Rolling or Varies",\n'
            '    "host_country": "Country",\n'
            '    "type": "Full Funding / Partial / Merit-Based / Research",\n'
            '    "study_level": "Undergraduate / Masters / PhD / Any",\n'
            '    "description": "2 sentences about eligibility and coverage",\n'
            '    "url": "https://official-application-website.com"\n'
            '  }\n'
            ']\n\n'
            'Return 6-8 scholarships minimum. Every entry MUST have a real url.'
        )
        try:
            gemini   = GeminiService()
            raw_text = gemini.generate_text(
                prompt=prompt,
                system_instruction="Research agent. Return only valid JSON with real URLs.",
                enable_search=True,
            )
            clean = raw_text.strip()
            clean = re.sub(r"^```[a-z]*\n?", "", clean, flags=re.MULTILINE)
            clean = re.sub(r"```$", "", clean, flags=re.MULTILINE)
            start, end = clean.find("["), clean.rfind("]")
            if start != -1 and end != -1:
                clean = clean[start:end + 1]
            results = json.loads(clean)
            return [r for r in results if r.get("url", "").startswith("http")]
        except Exception as e:
            print(f"Web search error: {e}")
            return []
        
    def _persist_web_scholarships(self, results):
        """Save each AI-found scholarship into Opportunity (deduped by source_id),
        then attach the real DB id so the frontend links to /opportunities/<id>/."""
        persisted = []
        for r in results:
            saved = SaveExternalOpportunityView.save_external(r)
            if "error" in saved:
                continue
            r = dict(r)
            r["opportunity_id"] = saved["id"]   
            persisted.append(r)
        return persisted    

    def _build_db_context(self, scholarships):
        if not scholarships:
            return "No matches in local database."
        return "\n".join(
            f"{i}. {s.title} | {getattr(s,'amount','N/A')} | {getattr(s,'deadline','N/A')} | {getattr(s,'host_country','N/A')} | {getattr(s,'url','')}"
            for i, s in enumerate(scholarships[:15], 1)
        )

    def _build_web_context(self, results):
        if not results:
            return "No web results."
        return "\n".join(
            f"{i}. {r.get('title')} | {r.get('amount')} | {r.get('deadline')} | {r.get('host_country')} | {r.get('url')}"
            for i, r in enumerate(results[:10], 1)
        )

    def _serialize_db_recommendations(self, scholarships, profile, weights):
        results = []
        for s in scholarships[:6]:
            results.append({
                "id":           s.id,
                "title":        s.title,
                "amount":       getattr(s, "amount", "—"),
                "deadline":     str(s.deadline) if getattr(s, "deadline", None) else None,
                "type":         getattr(s, "type", "Unknown"),
                "study_level":  getattr(s, "study_level", ""),
                "match_score":  self._calculate_match_score(s, profile, weights),
                "host_country": getattr(s, "host_country", "Various"),
                "description":  getattr(s, "description", ""),
                "url":          getattr(s, "url", ""),
                "source":       "database",
            })
        return results

    def _serialize_web_recommendations(self, results):
        return [
        {
            "id":           r.get("opportunity_id", -(i + 1)),  # real PK now
            "title":        r.get("title", "Unknown"),
            "amount":       r.get("amount", "—"),
            "deadline":     r.get("deadline"),
            "type":         r.get("type", "Unknown"),
            "study_level":  r.get("study_level", ""),
            "match_score":  75,
            "host_country": r.get("host_country", "Various"),
            "description":  r.get("description", ""),
            "url":          r.get("url", ""),
            "source":       "web",
        }
        for i, r in enumerate(results[:8])
    ]

    def _calculate_match_score(self, scholarship, profile, weights):
        score = 70
        if profile.get("gpa") and getattr(scholarship, "eligibility", ""):
            score += 10
        if profile.get("major"):
            kw   = getattr(scholarship, "major_keywords", "") or ""
            desc = getattr(scholarship, "description", "") or ""
            score += 10 if profile["major"].lower() in kw.lower() else (
                      5 if profile["major"].lower() in desc.lower() else 0)
        if profile.get("study_level"):
            desc = getattr(scholarship, "description", "") or ""
            if profile["study_level"].lower() in desc.lower():
                score += 5
        if weights:
            score = min(100, score + len(weights) * 3)
        return min(100, score)