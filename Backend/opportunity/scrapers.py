import json
import re
import time
import logging
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeout
from datetime import date
from typing import Optional

from django.utils.dateparse import parse_date
from django.utils.text import slugify
from django.utils import timezone

logger = logging.getLogger(__name__)

GEMINI_TIMEOUT_SECONDS = 45   

def _gemini():
    from chatAI.gemini_service import GeminiService
    return GeminiService()


def _gemini_search(query: str, category: str = "scholarship") -> list:
    """
    Ask Gemini with web search grounding. Returns [] on any error.
    Wrapped in a thread with GEMINI_TIMEOUT_SECONDS hard limit.
    """
    def _call():
        prompt = (
            f'Search for current open {category} opportunities: "{query}".\n\n'
            "Return ONLY a valid JSON array — no markdown:\n"
            "[\n"
            "  {\n"
            '    "title":        "Exact name",\n'
            '    "organization": "Awarding body",\n'
            '    "amount":       "e.g. Full Funding or $15,000/yr",\n'
            '    "deadline":     "YYYY-MM-DD or Rolling or Varies",\n'
            '    "host_country": "Country",\n'
            '    "type":         "Full Funding | Merit-Based | Research Grant | Paid Internship",\n'
            '    "study_level":  "Undergraduate | Masters | PhD | Postdoc | Any",\n'
            '    "description":  "2-3 sentences about who it is for and what it covers",\n'
            '    "url":          "https://official-website.com",\n'
            f'    "category":    "{category}"\n'
            "  }\n"
            "]\n\n"
            "Return 5-8 results. Every entry MUST have a real https:// url."
        )
        raw = _gemini().generate_text(
            prompt=prompt,
            system_instruction="Research agent. Return only valid JSON. No markdown.",
            enable_search=True,
        )
        clean = raw.strip()
        clean = re.sub(r"^```[a-z]*\n?", "", clean, flags=re.MULTILINE)
        clean = re.sub(r"```$",           "", clean, flags=re.MULTILINE)
        s, e  = clean.find("["), clean.rfind("]")
        if s == -1 or e == -1:
            return []
        results = json.loads(clean[s:e + 1])
        return [r for r in results if r.get("url", "").startswith("http")]

    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(_call)
            return future.result(timeout=GEMINI_TIMEOUT_SECONDS)
    except FuturesTimeout:
        logger.warning(f"Gemini timed out for query: {query}")
        return []
    except Exception as exc:
        logger.error(f"Gemini search failed: {exc}")
        return []


def _parse_deadline(raw: str) -> Optional[date]:
    if not raw or raw in ("Rolling", "Varies", "N/A", "TBD", ""):
        return None
    try:
        from dateutil import parser as dp
        return dp.parse(str(raw)[:30]).date()
    except Exception:
        pass
    try:
        return parse_date(str(raw)[:10])
    except Exception:
        return None


def _save(data: dict, tag: str) -> bool:
    """
    Upsert one opportunity. Skips if deadline already passed.
    Returns True if a new row was inserted.
    """
    from .models import Opportunity

    title = data.get("title", "").strip()
    if not title:
        return False

    deadline = _parse_deadline(data.get("deadline", ""))
    if deadline and deadline < date.today():
        return False

    host_country = (data.get("host_country") or "Various").strip()
    source_id    = slugify(f"{title}-{host_country}")[:200]

    raw_type = data.get("type", "") or ""
    raw_cat  = data.get("category", "") or ""
    if "internship" in raw_type.lower() or "internship" in raw_cat.lower():
        category = "internship"
    elif "grant" in raw_type.lower() or "grant" in raw_cat.lower():
        category = "grant"
    else:
        category = "scholarship"

    _, created = Opportunity.objects.get_or_create(
    source="web",
    source_id=source_id,
    defaults={
        "title":                   title[:300],
        "organization":            (data.get("organization") or "")[:200],
        "host_country":            host_country[:100],
        "amount":                  (data.get("amount") or "")[:100],
        "deadline":                deadline,
        "type":                    (raw_type or "Unknown")[:50],
        "description":             (data.get("description") or ""),
        "url":                     (data.get("url") or "")[:500],
        "category":                category,
        "study_level":             (data.get("study_level") or "")[:50],
        "nationality_restriction": (data.get("nationality_restriction") or "")[:200],
        "eligibility":             [],
        "major_keywords":          [],
        "benefits":                [],
        "match_score":             75,
        "last_scraped":            timezone.now(),
    },
)
    if created:
        logger.info(f"[{tag}] saved: {title}")
    return created


def _run_scraper(name: str, fn) -> int:
    """
    Run a single scraper function safely.
    Catches all exceptions so one failure never stops the others.
    """
    try:
        logger.info(f"Starting: {name}")
        count = fn()
        logger.info(f"  {name}: {count} new")
        return count
    except Exception as exc:
        logger.error(f"  {name} FAILED: {exc}")
        return 0


# ═══════════════════════════════════════════════════════════════════════════════
# Static seed data — saved immediately, no API needed
# These guaranteed entries mean the DB always gets populated even if Gemini
# is rate-limited or offline.
# ═══════════════════════════════════════════════════════════════════════════════

STATIC_OPPORTUNITIES = [
    # ── Scholarships ──────────────────────────────────────────────────────────
    {
        "title": "Chevening Scholarships",
        "organization": "UK Foreign, Commonwealth & Development Office",
        "amount": "Full Funding", "deadline": "2025-11-05",
        "host_country": "United Kingdom", "type": "Full Funding",
        "study_level": "Masters", "category": "scholarship",
        "description": "Chevening is the UK government's global scholarship programme. Fully-funded Masters degree for future leaders worldwide.",
        "url": "https://www.chevening.org/scholarships/",
        "nationality_restriction": "Eligible Countries",
    },
    {
        "title": "Gates Cambridge Scholarship",
        "organization": "Gates Cambridge Trust",
        "amount": "Full Funding", "deadline": "2025-10-15",
        "host_country": "United Kingdom", "type": "Full Funding",
        "study_level": "Masters/PhD", "category": "scholarship",
        "description": "Outstanding international students pursue full-time postgraduate study at the University of Cambridge. Covers full fees, maintenance and flights.",
        "url": "https://www.gatescambridge.org/",
        "nationality_restriction": "Non-UK Citizens",
    },
    {
        "title": "Rhodes Scholarship",
        "organization": "Rhodes Trust",
        "amount": "Full Funding", "deadline": "Varies",
        "host_country": "United Kingdom", "type": "Full Funding",
        "study_level": "Masters/PhD", "category": "scholarship",
        "description": "The oldest international scholarship programme, enabling outstanding young people from around the world to study at the University of Oxford.",
        "url": "https://www.rhodeshouse.ox.ac.uk/scholarships/",
        "nationality_restriction": "Various Countries",
    },
    {
        "title": "Fulbright Foreign Student Program",
        "organization": "U.S. Department of State",
        "amount": "Full Funding", "deadline": "2025-10-15",
        "host_country": "USA", "type": "Full Funding",
        "study_level": "Masters/PhD", "category": "scholarship",
        "description": "The Fulbright Program offers grants to students, scholars and professionals to undertake graduate study, advanced research or teaching in the United States.",
        "url": "https://foreign.fulbrightonline.org/",
        "nationality_restriction": "Non-US Citizens",
    },
    {
        "title": "Erasmus Mundus Joint Masters",
        "organization": "European Commission",
        "amount": "€1,400/month", "deadline": "2025-01-15",
        "host_country": "Europe", "type": "EU Funded",
        "study_level": "Masters", "category": "scholarship",
        "description": "Erasmus Mundus Joint Masters are integrated international study programmes delivered by a consortium of higher education institutions across Europe.",
        "url": "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters",
        "nationality_restriction": "Non-EU Students",
    },
    {
        "title": "Aga Khan Foundation International Scholarship",
        "organization": "Aga Khan Foundation",
        "amount": "Up to $20,000", "deadline": "2025-03-31",
        "host_country": "International", "type": "Merit + Need",
        "study_level": "Masters", "category": "scholarship",
        "description": "Provides a limited number of scholarships each year for postgraduate studies to outstanding students from developing countries who have no other means of financing their studies.",
        "url": "https://www.akdn.org/our-agencies/aga-khan-foundation/international-scholarship-programme",
        "nationality_restriction": "Developing Countries",
    },
    {
        "title": "Australia Awards Scholarships",
        "organization": "Australian Government",
        "amount": "Full Funding", "deadline": "2025-04-30",
        "host_country": "Australia", "type": "Full Funding",
        "study_level": "Masters/PhD", "category": "scholarship",
        "description": "Australia Awards offer opportunities for people from the Indo-Pacific to undertake full-time undergraduate or postgraduate study at participating Australian universities.",
        "url": "https://www.australiaawards.gov.au/",
        "nationality_restriction": "Indo-Pacific Region",
    },
    {
        "title": "Swedish Institute Study Scholarships (SISS)",
        "organization": "Swedish Institute",
        "amount": "SEK 11,000/month + tuition", "deadline": "2025-02-10",
        "host_country": "Sweden", "type": "Full Funding",
        "study_level": "Masters", "category": "scholarship",
        "description": "Highly competitive, merit-based scholarships for global professionals wanting to pursue a Masters degree in Sweden and who demonstrate leadership potential.",
        "url": "https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/",
        "nationality_restriction": "Select Countries",
    },
    {
        "title": "Korean Government Scholarship Program (GKS)",
        "organization": "National Institute for International Education (NIIED)",
        "amount": "Full Funding", "deadline": "2025-03-01",
        "host_country": "South Korea", "type": "Full Funding",
        "study_level": "Undergraduate/Masters/PhD", "category": "scholarship",
        "description": "The Korean Government Scholarship Program offers international students the opportunity to pursue undergraduate and graduate degrees at Korean universities fully funded.",
        "url": "https://www.studyinkorea.go.kr/en/sub/gks/allnew_D.do",
        "nationality_restriction": "Various Countries",
    },
    {
        "title": "Japan MEXT Scholarship",
        "organization": "Japanese Ministry of Education (MEXT)",
        "amount": "Full Funding + ¥117,000/month", "deadline": "2025-05-01",
        "host_country": "Japan", "type": "Full Funding",
        "study_level": "Undergraduate/Masters/PhD", "category": "scholarship",
        "description": "The MEXT scholarship enables international students to study at Japanese universities. Covers tuition, accommodation, living stipend and return flights.",
        "url": "https://www.mext.go.jp/en/policy/education/highered/title02/detail02/sdetail02/1373897.htm",
        "nationality_restriction": "Various Countries",
    },
    # ── Internships ───────────────────────────────────────────────────────────
    {
        "title": "United Nations Secretariat Internship Programme",
        "organization": "United Nations",
        "amount": "Stipend available", "deadline": "Rolling",
        "host_country": "Various (New York, Geneva, Nairobi)", "type": "Paid Internship",
        "study_level": "Undergraduate/Masters", "category": "internship",
        "description": "The UN internship programme provides students enrolled in graduate or undergraduate programmes the opportunity to gain practical experience in international development and diplomacy.",
        "url": "https://careers.un.org/lbw/home.aspx?viewtype=IP",
        "nationality_restriction": "Open to all",
    },
    {
        "title": "World Bank Summer Internship Program",
        "organization": "World Bank Group",
        "amount": "Competitive paid stipend", "deadline": "2025-10-31",
        "host_country": "USA (Washington D.C.)", "type": "Paid Internship",
        "study_level": "Masters/PhD", "category": "internship",
        "description": "The World Bank Group internship program provides students enrolled in a full-time graduate program with paid work assignments at headquarters in Washington D.C.",
        "url": "https://www.worldbank.org/en/about/careers/programs-and-internships/internship",
        "nationality_restriction": "Open to all",
    },
    {
        "title": "African Development Bank Internship Programme",
        "organization": "African Development Bank Group",
        "amount": "Paid stipend", "deadline": "Rolling",
        "host_country": "Côte d'Ivoire", "type": "Paid Internship",
        "study_level": "Undergraduate/Masters", "category": "internship",
        "description": "The AfDB internship offers students practical work experience in development finance, economics, and international development at its headquarters in Abidjan.",
        "url": "https://www.afdb.org/en/about/careers/internships",
        "nationality_restriction": "African Countries Preferred",
    },
    {
        "title": "UNICEF Internship Programme",
        "organization": "UNICEF",
        "amount": "Stipend provided", "deadline": "Rolling",
        "host_country": "Various", "type": "Paid Internship",
        "study_level": "Masters", "category": "internship",
        "description": "UNICEF internships offer students enrolled in postgraduate programmes the chance to work on programmes related to children's rights, development and humanitarian action.",
        "url": "https://www.unicef.org/careers/internships",
        "nationality_restriction": "Open to all",
    },
    {
        "title": "Google Software Engineering Internship (STEP)",
        "organization": "Google",
        "amount": "$7,000–9,000/month", "deadline": "Rolling",
        "host_country": "USA / Global", "type": "Paid Internship",
        "study_level": "Undergraduate", "category": "internship",
        "description": "The Student Training in Engineering Program (STEP) is a 12-week paid internship for first and second-year undergraduate students interested in software engineering.",
        "url": "https://buildyourfuture.withgoogle.com/programs/step",
        "nationality_restriction": "Open to all",
    },
    # ── Grants ────────────────────────────────────────────────────────────────
    {
        "title": "National Geographic Early Career Grant",
        "organization": "National Geographic Society",
        "amount": "Up to $10,000", "deadline": "Rolling",
        "host_country": "Various", "type": "Research Grant",
        "study_level": "PhD/Postdoc", "category": "grant",
        "description": "National Geographic funds early-career scientists and conservationists conducting fieldwork in exploration, conservation, education, and storytelling.",
        "url": "https://www.nationalgeographic.org/society/grants-and-investments/",
        "nationality_restriction": "Worldwide",
    },
    {
        "title": "Wellcome Trust Early Career Awards",
        "organization": "Wellcome Trust",
        "amount": "Up to £500,000", "deadline": "Rolling",
        "host_country": "United Kingdom / Global", "type": "Research Grant",
        "study_level": "PhD/Postdoc", "category": "grant",
        "description": "Wellcome Trust Early Career Awards fund postdoctoral researchers to develop their scientific vision and build their research programme in health and biomedical sciences.",
        "url": "https://wellcome.org/grant-funding/schemes/early-career-awards",
        "nationality_restriction": "Worldwide",
    },
    {
        "title": "Ford Foundation Fellowship Programs",
        "organization": "Ford Foundation",
        "amount": "Up to $27,000/year", "deadline": "2025-12-15",
        "host_country": "USA", "type": "Research Grant",
        "study_level": "PhD/Postdoc", "category": "grant",
        "description": "Ford Foundation fellowships support scholars whose work is committed to diversity and whose research promises to contribute significantly to their field.",
        "url": "https://www.fordfoundation.org/work/investing-in-individuals/",
        "nationality_restriction": "USA & International",
    },
    {
        "title": "Carnegie Corporation Scholars Program",
        "organization": "Carnegie Corporation of New York",
        "amount": "$100,000", "deadline": "Rolling",
        "host_country": "USA", "type": "Research Grant",
        "study_level": "PhD/Postdoc", "category": "grant",
        "description": "Carnegie Corporation recognises and supports outstanding scholars and authors who contribute meaningfully to international peace and security, and education.",
        "url": "https://www.carnegie.org/grants/",
        "nationality_restriction": "International",
    },
    {
        "title": "Bill & Melinda Gates Foundation Grand Challenges",
        "organization": "Bill & Melinda Gates Foundation",
        "amount": "Up to $100,000", "deadline": "Rolling",
        "host_country": "Global", "type": "Research Grant",
        "study_level": "Any", "category": "grant",
        "description": "Grand Challenges funds innovative and unconventional ideas that could solve persistent global health and development challenges across Africa and South Asia.",
        "url": "https://gcgh.grandchallenges.org/",
        "nationality_restriction": "Worldwide",
    },
]


# ═══════════════════════════════════════════════════════════════════════════════
# Individual portal scrapers (Gemini-powered)
# ═══════════════════════════════════════════════════════════════════════════════

def scrape_chevening() -> int:
    count   = 0
    results = _gemini_search("Chevening Scholarships 2025 2026 open application deadline", "scholarship")
    for r in results:
        if _save(r, "chevening"):
            count += 1
    return count


def scrape_fulbright() -> int:
    count   = 0
    results = _gemini_search("Fulbright Foreign Student Program 2025 2026 application", "scholarship")
    for r in results:
        if _save(r, "fulbright"):
            count += 1
    return count


def scrape_erasmus() -> int:
    count   = 0
    results = _gemini_search("Erasmus Mundus Joint Masters 2025 2026 scholarships open", "scholarship")
    for r in results:
        if _save(r, "erasmus"):
            count += 1
    return count


def scrape_african_scholarships() -> int:
    count   = 0
    results = _gemini_search("fully funded scholarships for African students 2025 2026", "scholarship")
    for r in results:
        if _save(r, "africa"):
            count += 1
    return count


def scrape_asian_scholarships() -> int:
    count   = 0
    results = _gemini_search("fully funded scholarships Asia Japan Korea China 2025 2026", "scholarship")
    for r in results:
        if _save(r, "asia"):
            count += 1
    return count


def scrape_un_internships() -> int:
    count   = 0
    results = _gemini_search("United Nations internship 2025 stipend apply graduate students", "internship")
    for r in results:
        if _save(r, "un"):
            count += 1
    return count


def scrape_tech_internships() -> int:
    count   = 0
    results = _gemini_search("Google Microsoft Meta Amazon internship 2025 2026 software engineering paid", "internship")
    for r in results:
        if _save(r, "tech"):
            count += 1
    return count


def scrape_development_internships() -> int:
    count   = 0
    results = _gemini_search("World Bank IMF AfDB UNDP paid internship 2025 development", "internship")
    for r in results:
        if _save(r, "dev-internships"):
            count += 1
    return count


def scrape_research_grants() -> int:
    count   = 0
    results = _gemini_search("research grants early career scientists 2025 open applications", "grant")
    for r in results:
        if _save(r, "research-grants"):
            count += 1
    return count


def scrape_stem_scholarships() -> int:
    count   = 0
    results = _gemini_search("STEM scholarships engineering computer science 2025 2026 international", "scholarship")
    for r in results:
        if _save(r, "stem"):
            count += 1
    return count


# ═══════════════════════════════════════════════════════════════════════════════
# Master function
# ═══════════════════════════════════════════════════════════════════════════════

SCRAPERS = [
    ("Chevening",              scrape_chevening),
    ("Fulbright",              scrape_fulbright),
    ("Erasmus Mundus",         scrape_erasmus),
    ("Africa Scholarships",    scrape_african_scholarships),
    ("Asia Scholarships",      scrape_asian_scholarships),
    ("UN Internships",         scrape_un_internships),
    ("Tech Internships",       scrape_tech_internships),
    ("Development Internships",scrape_development_internships),
    ("Research Grants",        scrape_research_grants),
    ("STEM Scholarships",      scrape_stem_scholarships),
]


def run_all_scrapers() -> dict:
    summary = {"total_new": 0, "results": {}, "errors": {}}

    # ── Step 1: Save static seed data immediately (no API needed) ────────────
    static_count = 0
    print("\n[Static] Saving guaranteed seed opportunities...")
    for item in STATIC_OPPORTUNITIES:
        if _save(item, "static"):
            static_count += 1
    print(f"[Static] {static_count} new static entries saved")
    summary["results"]["Static Seed Data"] = static_count
    summary["total_new"] += static_count

    # ── Step 2: Run Gemini-powered scrapers ───────────────────────────────────
    print("\n[Gemini] Running live web scrapers...")
    for name, fn in SCRAPERS:
        count = _run_scraper(name, fn)
        summary["results"][name]  = count
        summary["total_new"]     += count
        time.sleep(2)   # be polite between Gemini calls

    print(f"\n[Done] Total new opportunities: {summary['total_new']}")
    return summary


def delete_expired_opportunities() -> int:
    """Delete all Opportunity rows whose deadline has already passed."""
    from .models import Opportunity
    today   = date.today()
    expired = Opportunity.objects.filter(deadline__lt=today)
    count   = expired.count()
    expired.delete()
    logger.info(f"Deleted {count} expired opportunities")
    return count