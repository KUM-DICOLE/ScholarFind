import json
import re
from django.utils.dateparse import parse_date
from django.utils.text import slugify


def search_and_persist(query: str, study_level: str = "") -> list:
    try:
        from chatAI.gemini_service import GeminiService
    except ImportError:
        print("web_search: GeminiService not available.")
        return []

    from .models import Opportunity

    extra = f"  Study level preference: {study_level}." if study_level else ""
    prompt = (
        f'Search for scholarships, internships, or research grants matching: "{query}".{extra}\n\n'
        'Focus on: Commonwealth, Chevening, DAAD, Fulbright, Mastercard Foundation, '
        'Erasmus Mundus, Aga Khan, Gates Cambridge, Rhodes, and other relevant programs.\n\n'
        'Return ONLY a valid JSON array — no markdown, no explanation:\n'
        '[\n'
        '  {\n'
        '    "title":        "Exact name",\n'
        '    "amount":       "e.g. Full Funding or $15,000/yr",\n'
        '    "deadline":     "YYYY-MM-DD or Rolling or Varies",\n'
        '    "host_country": "Country",\n'
        '    "type":         "Full Funding | Merit-Based | Research Grant | Paid Internship",\n'
        '    "study_level":  "Undergraduate | Masters | PhD | Postdoc | Any",\n'
        '    "organization": "Awarding body",\n'
        '    "description":  "2 sentences about who it is for and what it covers",\n'
        '    "url":          "https://official-website.com"\n'
        '  }\n'
        ']\n\n'
        'Return 6-8 results minimum. Every entry MUST have a real url starting with https://.'
    )

    try:
        gemini = GeminiService()
        raw = gemini.generate_text(
            prompt=prompt,
            system_instruction=(
                "You are a scholarship research agent. "
                "Return only a valid JSON array with real URLs. "
                "No markdown fences, no explanatory text."
            ),
            enable_search=True,
        )
        clean = raw.strip()
        clean = re.sub(r"^```[a-z]*\n?", "", clean, flags=re.MULTILINE)
        clean = re.sub(r"```$",           "", clean, flags=re.MULTILINE)
        start, end = clean.find("["), clean.rfind("]")
        if start == -1 or end == -1:
            print("web_search: Gemini did not return a JSON array.")
            return []
        results = json.loads(clean[start:end + 1])
        results = [r for r in results if r.get("url", "").startswith("http")]
    except Exception as exc:
        print(f"web_search: Gemini call failed — {exc}")
        return []

    saved_objects = []
    for r in results:
        title = r.get("title", "").strip()
        if not title:
            continue

        host_country = r.get("host_country", "Various")
        source_id    = slugify(f"{title}-{host_country}")[:200]

        raw_deadline = r.get("deadline", "")
        deadline = None
        if raw_deadline and raw_deadline not in ("Rolling", "Varies", ""):
            try:
                deadline = parse_date(str(raw_deadline)[:10])
            except Exception:
                deadline = None

        raw_type = r.get("type", "")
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
                "amount":                  r.get("amount", ""),
                "deadline":                deadline,
                "type":                    raw_type or "Unknown",
                "description":             r.get("description", ""),
                "url":                     r.get("url", ""),
                "organization":            r.get("organization", ""),
                "category":                category,
                "study_level":             r.get("study_level", ""),
                "eligibility":             [],
                "major_keywords":          [],
                "benefits":                [],
                "nationality_restriction": "",
                "match_score":             75,
            },
        )
        if created:
            print(f"web_search: saved → {obj.title}")
        else:
            print(f"web_search: already exists → {obj.title}")

        saved_objects.append(obj)

    return saved_objects