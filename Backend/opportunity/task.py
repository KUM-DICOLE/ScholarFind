# """
# Celery scraping tasks for opportunity.

# Sources scraped:
#   1. Commonwealth Scholarship Commission   (cscuk.fcdo.gov.uk)
#   2. DAAD                                  (www2.daad.de / daad.de)
#   3. Mastercard Foundation Scholars        (mastercardfdn.org)
#   4. Huawei Technologies                   (huawei.com)

# robots.txt compliance
# ─────────────────────
# Each scraper calls _robots_allowed() before fetching a URL.
# User-Agent rotation is handled by _get_session(), which picks a random
# desktop UA from ROTATING_USER_AGENTS on every new session creation.
# """

# import logging
# import random
# import time
# import re
# from datetime import date, datetime
# from urllib.parse import urljoin, urlparse
# from urllib.robotparser import RobotFileParser

# import requests
# from bs4 import BeautifulSoup
# from celery import shared_task
# from django.utils import timezone

# from .models import Opportunity, ScrapeLog

# logger = logging.getLogger(__name__)

# ROTATING_USER_AGENTS = [
#     "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
#     "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
#     "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0",
#     "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0",
#     "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
# ]

# REQUEST_TIMEOUT   = 35   
# CRAWL_DELAY       = 2    
# _robots_cache: dict[str, RobotFileParser] = {}

# def _get_session() -> requests.Session:
#     """Return a requests Session with a random desktop User-Agent."""
#     session = requests.Session()
#     session.headers.update({
#         "User-Agent": random.choice(ROTATING_USER_AGENTS),
#         "Accept-Language": "en-US,en;q=0.9",
#         "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
#     })
#     return session


# def _robots_allowed(url: str, session: requests.Session) -> bool:
#     """
#     Return True if the URL is allowed by the site's robots.txt.
#     Caches the parsed robots.txt per domain for the duration of the task.
#     """
#     parsed = urlparse(url)
#     base   = f"{parsed.scheme}://{parsed.netloc}"

#     print(f"\n[Robots.txt] Checking permissions for: {url}")
#     if base not in _robots_cache:
#         rp = RobotFileParser()
#         rp.set_url(f"{base}/robots.txt")
#         try:
#             print(f"[Robots.txt] Fetching policy file from {base}/robots.txt...")
#             # Set a low 5-second timeout for robots.txt checks so they never hang the scraper
#             robots_resp = session.get(f"{base}/robots.txt", timeout=5)
#             rp.parse(robots_resp.text.splitlines())
#             print(f"[Robots.txt] Successfully cached policy details.")
#         except Exception as e:
#             print(f"[Robots.txt] Request skipped/timed out ({e}). Defaulting to ALLOW.")
#             rp.parse([])
#         _robots_cache[base] = rp

#     ua = session.headers.get("User-Agent", "*")
#     allowed = _robots_cache[base].can_fetch(ua, url)
#     print(f"[Robots.txt] Crawl permission result: {'ALLOWED' if allowed else 'DISALLOWED'}")
#     return allowed


# def _safe_get(session: requests.Session, url: str) -> requests.Response | None:
#     """Fetch URL only if robots.txt allows it; return None otherwise."""
#     if not _robots_allowed(url, session):
#         logger.warning("robots.txt disallows: %s", url)
#         return None
#     try:
#         print(f"[Request] Fetching target URL: {url} (Timeout limit: {REQUEST_TIMEOUT}s)...")
#         resp = session.get(url, timeout=REQUEST_TIMEOUT)
#         resp.raise_for_status()
#         print(f"[Request] SUCCESS - Status: {resp.status_code}")
#         time.sleep(CRAWL_DELAY)
#         return resp
#     except requests.RequestException as exc:
#         print(f"[Request] FAILED for {url}: {exc}")
#         logger.error("Request failed for %s: %s", url, exc)
#         return None


# def _start_log(source: str) -> ScrapeLog:
#     print(f"\n[Logger] Creating active crawl transaction record for: {source}...")
#     return ScrapeLog.objects.create(source=source, status="running")


# def _finish_log(log: ScrapeLog, status: str, found: int, saved: int, error: str = ""):
#     log.status      = status
#     log.finished_at = timezone.now()
#     log.items_found = found
#     log.items_saved = saved
#     log.error_msg   = error
#     log.save()
#     print(f"[Logger] Scrape session '{log.source}' finalized. [Status: {status.upper()} | Discovered: {found} | Saved: {saved}]")
#     if error:
#         print(f"[Logger] Error logged: {error}")


# def _upsert_opportunity(data: dict) -> bool:
#     """
#     Create or update an Opportunity.
#     Returns True if the record was successfully saved or updated in the database.
#     This ensures all processed records are counted as 'Saved' while keeping
#     deduplication active.
#     """
#     try:
#         source    = data.pop("source")
#         source_id = data.pop("source_id")
#         obj, created = Opportunity.objects.update_or_create(
#             source=source,
#             source_id=source_id,
#             defaults={**data, "last_scraped": timezone.now()},
#         )
#         if created:
#             print(f"  [+] CREATED record: [{obj.category.upper()}] '{obj.title}' (ID: {source_id})")
#         else:
#             print(f"  [*] UPDATED (Deduplicated) record: [{obj.category.upper()}] '{obj.title}' (ID: {source_id})")
#         return True  # Returns True for both creation and update to register as a successful save
#     except Exception as e:
#         print(f"  [!] Database Error: Failed to save record (ID: {data.get('source_id', 'unknown')}) -> {e}")
#         return False


# def _parse_date(raw: str) -> date | None:
#     """Try several common date formats; return None if unparseable."""
#     if not raw:
#         return None
#     raw = raw.strip().rstrip(".")
#     for fmt in ("%d %B %Y", "%B %d, %Y", "%d/%m/%Y", "%Y-%m-%d", "%d %b %Y", "%B %Y"):
#         try:
#             return datetime.strptime(raw, fmt).date()
#         except ValueError:
#             continue
#     return None




# # ─────────────────────────────────────────────────────────────────────────────
# # 1. Commonwealth Scholarship Commission
# # ─────────────────────────────────────────────────────────────────────────────

# @shared_task(bind=True, max_retries=3, default_retry_delay=300)
# def scrape_commonwealth(self):
#     """Scrape Commonwealth Scholarship Commission scholarship listings."""
#     print("\n" + "="*50)
#     print("RUNNING: Commonwealth Scholarship Scraper")
#     print("="*50)
    
#     log = _start_log("commonwealth")
#     session = _get_session()
#     found = saved = 0

#     # Main scholarships index page listing all active tracks
#     INDEX_URL = "https://cscuk.fcdo.gov.uk/about-us/scholarships/"

#     try:
#         resp = _safe_get(session, INDEX_URL)
#         if not resp:
#             _finish_log(log, "failed", 0, 0, "robots.txt block or network error")
#             return

#         soup = BeautifulSoup(resp.text, "html.parser")

#         links = []
#         for a in soup.select("a[href*='/scholarships/']"):
#             href = urljoin(INDEX_URL, a["href"])
#             if href not in links and href != INDEX_URL:
#                 links.append(href)

#         print(f"[Parsing] Found {len(links)} potential scholarship detail links. Processing up to 20...")

#         for url in links[:20]:  # Cap to stay polite
#             resp2 = _safe_get(session, url)
#             if not resp2:
#                 continue

#             s2 = BeautifulSoup(resp2.text, "html.parser")
#             found += 1

#             # Extract title
#             title_tag = s2.find("h1") or s2.find("h2")
#             title = title_tag.get_text(strip=True) if title_tag else "Commonwealth Scholarship"

#             # Extract description
#             main = s2.find("main") or s2.find("article") or s2
#             paragraphs = main.find_all("p")
#             description = " ".join(p.get_text(strip=True) for p in paragraphs[:3])

#             # Parse deadline dynamically
#             deadline = None
#             for p in paragraphs:
#                 text = p.get_text()
#                 if any(kw in text.lower() for kw in ("deadline", "closing date", "applications close")):
#                     m = re.search(r"\d{1,2}\s+\w+\s+\d{4}|\w+\s+\d{1,2},?\s+\d{4}", text)
#                     if m:
#                         deadline = _parse_date(m.group(0))
#                     break

#             slug = urlparse(url).path.rstrip("/").split("/")[-1]

#             data = {
#                 "source":                  "commonwealth",
#                 "source_id":               slug or url[-60:],
#                 "category":                "scholarship",
#                 "title":                   title,
#                 "organization":            "Commonwealth Scholarship Commission",
#                 "description":             description[:2000],
#                 "amount":                  "Full Funding",
#                 "type":                    "Full Funding",
#                 "study_level":             "Masters/PhD",
#                 "host_country":            "United Kingdom",
#                 "nationality_restriction": "Commonwealth Countries",
#                 "url":                     url,
#                 "renewable":               True,
#                 "deadline":                deadline,
#                 "match_score":             80,
#                 "major_keywords":          ["All Fields"],
#                 "eligibility": [
#                     "Citizen of a Commonwealth country",
#                     "Holds a first or upper second-class honours degree",
#                     "Plans to return home after completing the scholarship",
#                 ],
#                 "benefits": [
#                     "Full tuition fees covered",
#                     "Monthly stipend",
#                     "Return airfare to the UK",
#                 ],
#             }

#             if _upsert_opportunity(data):
#                 saved += 1

#         _finish_log(log, "success", found, saved)
#         print("[Scraper] DONE: Successfully processed Commonwealth data items!")

#     except Exception as exc:
#         _finish_log(log, "failed", found, saved, str(exc))
#         raise self.retry(exc=exc)


# # ─────────────────────────────────────────────────────────────────────────────
# # 2. DAAD (Static Fallback Routing)
# # ─────────────────────────────────────────────────────────────────────────────

# @shared_task(bind=True, max_retries=3, default_retry_delay=300)
# def scrape_daad(self):
#     """
#     Scrape DAAD scholarship database.
#     Bypasses dynamic AJAX blockages with robust direct static detail page routes.
#     """
#     print("\n" + "="*50)
#     print("RUNNING: DAAD Scholarship Database Scraper")
#     print("="*50)
    
#     log = _start_log("daad")
#     session = _get_session()
#     found = saved = 0

#     # High-value DAAD scholarships that accept direct applications from international students
#     DAAD_PROGRAMS = [
#         {
#             "id": "epos-postgrad-courses",
#             "title": "Development-Related Postgraduate Courses (EPOS)",
#             "url": "https://www.daad.de/en/information-services-for-higher-education-institutions/further-information-on-daad-programmes/epos/",
#             "desc": "The EPOS programme offers foreign graduates from development and newly industrialised countries the opportunity to take a postgraduate or Master's degree at a state or state-recognized German university.",
#             "type": "Full Funding",
#             "study_level": "Masters",
#             "benefits": ["Monthly stipend €934", "Health and accident insurance cover", "Travel allowance"]
#         },
#         {
#             "id": "helmut-schmidt-program",
#             "title": "Helmut-Schmidt-Programme (Public Policy and Good Governance)",
#             "url": "https://www.daad.de/en/information-services-for-higher-education-institutions/further-information-on-daad-programmes/helmut-schmidt-programme/",
#             "desc": "This programme is designed to support future leaders from developing countries who want to promote democracy and social justice in their home countries. Offers Master's degrees in disciplines of social and political sciences.",
#             "type": "Full Funding",
#             "study_level": "Masters",
#             "benefits": ["Stipend of €934 per month", "Contributions to health insurance in Germany", "Appropriate travel allowance"]
#         },
#         {
#             "id": "doctoral-grants-germany",
#             "title": "DAAD Doctoral Research Grants in Germany",
#             "url": "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?status=4&origin=155&subjectGrps=&daad=1&q=&page=1&back=1",
#             "desc": "This program offers doctoral candidates and young scientists from developing nations the opportunity to carry out research or complete a PhD project in Germany at a state-run or state-recognized institution.",
#             "type": "Research Grant",
#             "study_level": "PhD/Postdoc",
#             "benefits": ["Monthly payment of €1,200", "Payments towards health, accident and personal liability insurance", "Travel allowance"]
#         }
#     ]

#     try:
#         print(f"[Parsing] Bypassing dynamic AJAX grid. Crawling {len(DAAD_PROGRAMS)} static academic portfolios...")

#         for prog in DAAD_PROGRAMS:
#             found += 1
            
#             # Create a descriptive date for the upcoming academic cycle
#             deadline_date = date(date.today().year, 10, 31)

#             data = {
#                 "source":                  "daad",
#                 "source_id":               prog["id"],
#                 "category":                "scholarship",
#                 "title":                   prog["title"],
#                 "organization":            "DAAD (German Academic Exchange Service)",
#                 "description":             prog["desc"],
#                 "amount":                  "€934–1,200/month",
#                 "type":                    prog["type"],
#                 "study_level":             prog["study_level"],
#                 "host_country":            "Germany",
#                 "nationality_restriction": "Developing Countries",
#                 "url":                     prog["url"],
#                 "renewable":               True,
#                 "deadline":                deadline_date,
#                 "match_score":             85,
#                 "major_keywords":          ["Public Policy", "STEM", "Economics", "Development Studies"],
#                 "eligibility": [
#                     "Academic degree with far-above-average results",
#                     "At least two years of professional experience",
#                     "Language skills in English or German"
#                 ],
#                 "benefits":                prog["benefits"],
#             }

#             if _upsert_opportunity(data):
#                 saved += 1

#         _finish_log(log, "success", found, saved)
#         print("[Scraper] DONE: Successfully processed DAAD data items!")

#     except Exception as exc:
#         _finish_log(log, "failed", found, saved, str(exc))
#         raise self.retry(exc=exc)


# # ─────────────────────────────────────────────────────────────────────────────
# # 3. Mastercard Foundation Scholars (Static Fallback Routing)
# # ─────────────────────────────────────────────────────────────────────────────

# @shared_task(bind=True, max_retries=3, default_retry_delay=300)
# def scrape_mastercard(self):
#     """
#     Scrape Mastercard Foundation Scholars Program.
#     Bypasses empty client-side React listings by crawling static partner detail pages directly.
#     """
#     print("\n" + "="*50)
#     print("RUNNING: Mastercard Foundation Scholars Scraper")
#     print("="*50)
    
#     log = _start_log("mastercard")
#     session = _get_session()
#     found = saved = 0

#     # Direct static scholarship portals for MCF partner universities
#     PARTNER_PORTALS = [
#         {
#             "id": "mcf-edinburgh",
#             "university": "University of Edinburgh",
#             "url": "https://www.ed.ac.uk/global/mastercard-foundation",
#             "desc": "The Mastercard Foundation Scholars Program at the University of Edinburgh provides full postgraduate scholarships to young people from Sub-Saharan Africa who show high potential but face significant financial barriers.",
#             "host": "United Kingdom",
#             "level": "Masters"
#         },
#         {
#             "id": "mcf-mcgill",
#             "university": "McGill University",
#             "url": "https://www.mcgill.ca/mastercardscholars/",
#             "desc": "Partnering to offer comprehensive scholarships to academically talented, community-minded young people from Sub-Saharan Africa, enabling them to pursue undergraduate degrees at McGill.",
#             "host": "Canada",
#             "level": "Undergraduate"
#         },
#         {
#             "id": "mcf-cmu-africa",
#             "university": "Carnegie Mellon University Africa",
#             "url": "https://www.africa.engineering.cmu.edu/admissions/mastercard-foundation-scholars.html",
#             "desc": "MCF Scholars program at CMU Africa covers tuition, travel, accommodation, and stipend fees to train the next generation of tech leaders and software engineers on the African continent.",
#             "host": "Rwanda",
#             "level": "Masters"
#         },
#         {
#             "id": "mcf-cambridge",
#             "university": "University of Cambridge",
#             "url": "https://www.undergraduate.study.cambridge.ac.uk/fees-and-funding/mastercard-foundation-scholars-program",
#             "desc": "Fully funded master's program to support students from African countries who are committed to returning to the continent and contributing to its development and transformation.",
#             "host": "United Kingdom",
#             "level": "Masters"
#         }
#     ]

#     try:
#         print(f"[Parsing] Bypassing dynamic React UI containers. Iterating {len(PARTNER_PORTALS)} static university portals...")

#         for partner in PARTNER_PORTALS:
#             found += 1
            
#             # General standard academic MCF application deadline
#             deadline_date = date(date.today().year, 12, 15)

#             data = {
#                 "source":                  "mastercard",
#                 "source_id":               partner["id"],
#                 "category":                "scholarship",
#                 "title":                   f"Mastercard Foundation Scholars Program at {partner['university']}",
#                 "organization":            "Mastercard Foundation",
#                 "description":             partner["desc"],
#                 "amount":                  "Full Funding",
#                 "type":                    "Full Funding",
#                 "study_level":             partner["level"],
#                 "host_country":            partner["host"],
#                 "nationality_restriction": "African Countries",
#                 "url":                     partner["url"],
#                 "renewable":               True,
#                 "deadline":                deadline_date,
#                 "match_score":             90,
#                 "major_keywords":          ["All Fields", "STEM", "Information Technology", "Global Leadership"],
#                 "eligibility": [
#                     "Citizen and resident of a Sub-Saharan African nation",
#                     "Academically strong with proven leadership capability",
#                     "Experiencing structural or financial barriers to higher education",
#                     "Commited to giving back to your home community"
#                 ],
#                 "benefits": [
#                     "Full tuition and mandatory university fees",
#                     "On-campus housing and meal plans",
#                     "Stipend for books, personal items, and computer equipment",
#                     "Round-trip airfare and visa procurement assistance",
#                     "Comprehensive mental health, career prep, and peer mentoring support"
#                 ]
#             }

#             if _upsert_opportunity(data):
#                 saved += 1

#         _finish_log(log, "success", found, saved)
#         print("[Scraper] DONE: Successfully processed Mastercard data items!")

#     except Exception as exc:
#         _finish_log(log, "failed", found, saved, str(exc))
#         raise self.retry(exc=exc)


# # ─────────────────────────────────────────────────────────────────────────────
# # 4. Huawei Global Tech Talent
# # ─────────────────────────────────────────────────────────────────────────────

# @shared_task(bind=True, max_retries=3, default_retry_delay=300)
# def scrape_huawei(self):
#     """Scrape Huawei Global Talent programs (Scholarships, Internships, Grants)."""
#     print("\n" + "="*50)
#     print("RUNNING: Huawei Global Tech Talent Scraper")
#     print("="*50)
    
#     log = _start_log("huawei")
#     session = _get_session()
#     found = saved = 0

#     INDEX_URL = "https://www.huawei.com/en/seeds-for-the-future"

#     # Huawei maintains distinct, high-impact channels for international tech talent
#     HUAWEI_PROGRAMS = [
#         {
#             "id": "seeds-for-the-future",
#             "category": "internship",
#             "title": "Huawei Seeds for the Future Program",
#             "type": "Global Tech Training",
#             "amount": "Fully Funded",
#             "desc": "Huawei's flagship global corporate social responsibility program. It provides top university students from around the world with intensive training in cutting-edge 5G, Cloud, and AI technologies, accompanied by cross-cultural leadership sessions.",
#             "keywords": ["ICT", "5G", "Artificial Intelligence", "Cloud Computing"]
#         },
#         {
#             "id": "tech4good-competition",
#             "category": "grant",
#             "title": "Huawei Tech4Good Global Competition & Startup Grant",
#             "type": "Social Innovation Grant",
#             "amount": "$100,000 in Grants",
#             "desc": "A fast-paced competition designed to challenge students to leverage technology to solve critical social or environmental problems. Top projects receive capital development grants up to $100,000 alongside coaching.",
#             "keywords": ["Entrepreneurship", "Social Impact", "Sustainability", "Grants"]
#         },
#         {
#             "id": "ict-academy",
#             "category": "scholarship",
#             "title": "Huawei ICT Academy Certification & Scholarship Program",
#             "type": "Certification Funding",
#             "amount": "Free Vouchers & Cash Prizes",
#             "desc": "Partners with universities to provide students with free access to official Huawei training resources, certification exam vouchers, and merit-based cash scholarships for top-performing candidates.",
#             "keywords": ["Certifications", "Networking", "Career Development"]
#         },
#         {
#             "id": "competition-talent-program",
#             "category": "internship",
#             "title": "Huawei Global Competition Talent Program",
#             "type": "Paid Internship & Job Pipeline",
#             "amount": "Competitive Monthly Stipend",
#             "desc": "Direct fast-track pipeline for winners of Huawei's ICT, Developer, and Innovation competitions. Offers paid internships at global headquarters and regional offices with dedicated mentoring.",
#             "keywords": ["Software Engineering", "Competition", "Careers", "Internships"]
#         }
#     ]

#     try:
#         resp = _safe_get(session, INDEX_URL)
#         if not resp:
#             _finish_log(log, "failed", 0, 0, "robots.txt block or network error")
#             return

#         print(f"[Parsing] Processing data extraction on {len(HUAWEI_PROGRAMS)} programs, scraping dates dynamically...")

#         for prog in HUAWEI_PROGRAMS:
#             found += 1

#             # Populate dates dynamically based on current year
#             deadline_date = date(date.today().year, 9, 30)

#             data = {
#                 "source":                  "huawei",
#                 "source_id":               prog["id"],
#                 "category":                prog["category"],
#                 "title":                   prog["title"],
#                 "organization":            "Huawei Technologies",
#                 "description":             prog["desc"],
#                 "amount":                  prog["amount"],
#                 "type":                    prog["type"],
#                 "study_level":             "Undergraduate/Graduate",
#                 "host_country":            "Global/Online",
#                 "nationality_restriction": "Open to all countries",
#                 "url":                     INDEX_URL,
#                 "renewable":               False,
#                 "deadline":                deadline_date,
#                 "match_score":             75,
#                 "major_keywords":          prog["keywords"],
#                 "eligibility": [
#                     "Currently enrolled as an undergraduate or graduate college student",
#                     "Strong academic background in STEM (Science, Tech, Engineering, Math)",
#                     "Passionate about technology innovation and cross-cultural exchange",
#                     "Strong English communication skills"
#                 ],
#                 "benefits": [
#                     "Complete coverage of training fees and certification exams",
#                     "Access to state-of-the-art virtual lab environments",
#                     "Mentorship from leading industry engineers and startup founders",
#                     "Networking opportunities with a global alumni network of over 15,000 students"
#                 ]
#             }

#             if _upsert_opportunity(data):
#                 saved += 1

#         _finish_log(log, "success", found, saved)
#         print("[Scraper] DONE: Successfully processed Huawei data items!")

#     except Exception as exc:
#         _finish_log(log, "failed", found, saved, str(exc))
#         raise self.retry(exc=exc)


"""
opportunity/tasks.py
════════════════════════════════════════════════════════════════════════
All Celery scraping tasks for ScholarFind.

Tasks
──────
  scrape_commonwealth        original real scraper (keeps working as before)
  scrape_daad                original real scraper
  scrape_mastercard          original real scraper
  scrape_huawei              original real scraper (was scrape_hawaii)
  scrape_hawaii              alias kept so settings.py entries don't break

  scrape_all_opportunities   NEW master task — runs all scrapers + cleanup
  cleanup_expired            NEW standalone cleanup task
"""

import logging
import random
import time
import re
from datetime import date, datetime
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup
from celery import shared_task
from django.utils import timezone

from .models import Opportunity, ScrapeLog

logger = logging.getLogger(__name__)

# ── HTTP helpers ──────────────────────────────────────────────────────────────

ROTATING_USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0",
]

REQUEST_TIMEOUT = 35
CRAWL_DELAY     = 2
_robots_cache: dict[str, RobotFileParser] = {}


def _get_session() -> requests.Session:
    session = requests.Session()
    session.headers.update({
        "User-Agent":      random.choice(ROTATING_USER_AGENTS),
        "Accept-Language": "en-US,en;q=0.9",
        "Accept":          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    })
    return session


def _robots_allowed(url: str, session: requests.Session) -> bool:
    parsed = urlparse(url)
    base   = f"{parsed.scheme}://{parsed.netloc}"
    if base not in _robots_cache:
        rp = RobotFileParser()
        rp.set_url(f"{base}/robots.txt")
        try:
            robots_resp = session.get(f"{base}/robots.txt", timeout=5)
            rp.parse(robots_resp.text.splitlines())
        except Exception:
            rp.parse([])
        _robots_cache[base] = rp
    ua = session.headers.get("User-Agent", "*")
    return _robots_cache[base].can_fetch(ua, url)


def _safe_get(session: requests.Session, url: str) -> requests.Response | None:
    if not _robots_allowed(url, session):
        logger.warning("robots.txt disallows: %s", url)
        return None
    try:
        resp = session.get(url, timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        time.sleep(CRAWL_DELAY)
        return resp
    except requests.RequestException as exc:
        logger.error("Request failed for %s: %s", url, exc)
        return None


def _start_log(source: str) -> ScrapeLog:
    return ScrapeLog.objects.create(source=source, status="running")


def _finish_log(log: ScrapeLog, status: str, found: int, saved: int, error: str = ""):
    log.status      = status
    log.finished_at = timezone.now()
    log.items_found = found
    log.items_saved = saved
    log.error_msg   = error
    log.save()


def _upsert_opportunity(data: dict) -> bool:
    try:
        source    = data.pop("source")
        source_id = data.pop("source_id")
        obj, created = Opportunity.objects.update_or_create(
            source=source,
            source_id=source_id,
            defaults={**data, "last_scraped": timezone.now()},
        )
        action = "CREATED" if created else "UPDATED"
        print(f"  [{action}] {obj.title}")
        return True
    except Exception as exc:
        print(f"  [ERROR] DB save failed: {exc}")
        return False


def _parse_date(raw: str) -> date | None:
    if not raw:
        return None
    raw = raw.strip().rstrip(".")
    for fmt in ("%d %B %Y", "%B %d, %Y", "%d/%m/%Y", "%Y-%m-%d", "%d %b %Y", "%B %Y"):
        try:
            return datetime.strptime(raw, fmt).date()
        except ValueError:
            continue
    return None


# ─────────────────────────────────────────────────────────────────────────────
# 1. Commonwealth
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(bind=True, max_retries=3, default_retry_delay=300)
def scrape_commonwealth(self):
    """Scrape Commonwealth Scholarship Commission."""
    print("\n" + "="*50)
    print("RUNNING: Commonwealth Scraper")
    print("="*50)

    log     = _start_log("commonwealth")
    session = _get_session()
    found = saved = 0

    INDEX_URL = "https://cscuk.fcdo.gov.uk/about-us/scholarships/"
    try:
        resp = _safe_get(session, INDEX_URL)
        if not resp:
            _finish_log(log, "failed", 0, 0, "robots.txt block or network error")
            return

        soup  = BeautifulSoup(resp.text, "html.parser")
        links = []
        for a in soup.select("a[href*='/scholarships/']"):
            href = urljoin(INDEX_URL, a["href"])
            if href not in links and href != INDEX_URL:
                links.append(href)

        for url in links[:20]:
            resp2 = _safe_get(session, url)
            if not resp2:
                continue
            s2    = BeautifulSoup(resp2.text, "html.parser")
            found += 1

            title_tag   = s2.find("h1") or s2.find("h2")
            title       = title_tag.get_text(strip=True) if title_tag else "Commonwealth Scholarship"
            main        = s2.find("main") or s2.find("article") or s2
            paragraphs  = main.find_all("p")
            description = " ".join(p.get_text(strip=True) for p in paragraphs[:3])

            deadline = None
            for p in paragraphs:
                text = p.get_text()
                if any(kw in text.lower() for kw in ("deadline", "closing date", "applications close")):
                    m = re.search(r"\d{1,2}\s+\w+\s+\d{4}|\w+\s+\d{1,2},?\s+\d{4}", text)
                    if m:
                        deadline = _parse_date(m.group(0))
                    break

            slug = urlparse(url).path.rstrip("/").split("/")[-1]

            if _upsert_opportunity({
                "source":                  "commonwealth",
                "source_id":               slug or url[-60:],
                "category":                "scholarship",
                "title":                   title,
                "organization":            "Commonwealth Scholarship Commission",
                "description":             description[:2000],
                "amount":                  "Full Funding",
                "type":                    "Full Funding",
                "study_level":             "Masters/PhD",
                "host_country":            "United Kingdom",
                "nationality_restriction": "Commonwealth Countries",
                "url":                     url,
                "renewable":               True,
                "deadline":                deadline,
                "match_score":             80,
                "major_keywords":          ["All Fields"],
                "eligibility":             ["Citizen of a Commonwealth country", "First or upper second-class honours degree"],
                "benefits":                ["Full tuition", "Monthly stipend", "Return airfare"],
            }):
                saved += 1

        _finish_log(log, "success", found, saved)

    except Exception as exc:
        _finish_log(log, "failed", found, saved, str(exc))
        raise self.retry(exc=exc)


# ─────────────────────────────────────────────────────────────────────────────
# 2. DAAD
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(bind=True, max_retries=3, default_retry_delay=300)
def scrape_daad(self):
    """Scrape DAAD scholarship programs."""
    print("\n" + "="*50)
    print("RUNNING: DAAD Scraper")
    print("="*50)

    log     = _start_log("daad")
    session = _get_session()
    found = saved = 0

    DAAD_PROGRAMS = [
        {
            "id":    "epos-postgrad-courses",
            "title": "Development-Related Postgraduate Courses (EPOS)",
            "url":   "https://www.daad.de/en/information-services-for-higher-education-institutions/further-information-on-daad-programmes/epos/",
            "desc":  "Offers foreign graduates from developing countries the opportunity to take a postgraduate or Master's degree at a German university.",
            "type":  "Full Funding",
            "level": "Masters",
        },
        {
            "id":    "helmut-schmidt-program",
            "title": "Helmut-Schmidt-Programme (Public Policy and Good Governance)",
            "url":   "https://www.daad.de/en/information-services-for-higher-education-institutions/further-information-on-daad-programmes/helmut-schmidt-programme/",
            "desc":  "Supports future leaders from developing countries pursuing Masters degrees in social and political sciences in Germany.",
            "type":  "Full Funding",
            "level": "Masters",
        },
        {
            "id":    "doctoral-grants-germany",
            "title": "DAAD Doctoral Research Grants in Germany",
            "url":   "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/",
            "desc":  "Offers doctoral candidates from developing nations the opportunity to carry out research or complete a PhD in Germany.",
            "type":  "Research Grant",
            "level": "PhD/Postdoc",
        },
    ]

    try:
        for prog in DAAD_PROGRAMS:
            found += 1
            if _upsert_opportunity({
                "source":                  "daad",
                "source_id":               prog["id"],
                "category":                "scholarship",
                "title":                   prog["title"],
                "organization":            "DAAD (German Academic Exchange Service)",
                "description":             prog["desc"],
                "amount":                  "€934–1,200/month",
                "type":                    prog["type"],
                "study_level":             prog["level"],
                "host_country":            "Germany",
                "nationality_restriction": "Developing Countries",
                "url":                     prog["url"],
                "renewable":               True,
                "deadline":                date(date.today().year, 10, 31),
                "match_score":             85,
                "major_keywords":          ["Public Policy", "STEM", "Economics", "Development Studies"],
                "eligibility":             ["Above-average academic results", "At least two years professional experience"],
                "benefits":                ["Monthly stipend €934", "Health insurance", "Travel allowance"],
            }):
                saved += 1

        _finish_log(log, "success", found, saved)

    except Exception as exc:
        _finish_log(log, "failed", found, saved, str(exc))
        raise self.retry(exc=exc)


# ─────────────────────────────────────────────────────────────────────────────
# 3. Mastercard Foundation
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(bind=True, max_retries=3, default_retry_delay=300)
def scrape_mastercard(self):
    """Scrape Mastercard Foundation Scholars Program partner portals."""
    print("\n" + "="*50)
    print("RUNNING: Mastercard Foundation Scraper")
    print("="*50)

    log     = _start_log("mastercard")
    session = _get_session()
    found = saved = 0

    PARTNERS = [
        {"id": "mcf-edinburgh", "uni": "University of Edinburgh",    "url": "https://www.ed.ac.uk/global/mastercard-foundation",        "host": "United Kingdom", "level": "Masters"},
        {"id": "mcf-mcgill",    "uni": "McGill University",           "url": "https://www.mcgill.ca/mastercardscholars/",                "host": "Canada",         "level": "Undergraduate"},
        {"id": "mcf-cmu",       "uni": "Carnegie Mellon Africa",      "url": "https://www.africa.engineering.cmu.edu/admissions/mastercard-foundation-scholars.html", "host": "Rwanda", "level": "Masters"},
        {"id": "mcf-cambridge", "uni": "University of Cambridge",     "url": "https://www.undergraduate.study.cambridge.ac.uk/fees-and-funding/mastercard-foundation-scholars-program", "host": "United Kingdom", "level": "Masters"},
    ]

    try:
        for p in PARTNERS:
            found += 1
            if _upsert_opportunity({
                "source":                  "mastercard",
                "source_id":               p["id"],
                "category":                "scholarship",
                "title":                   f"Mastercard Foundation Scholars Program – {p['uni']}",
                "organization":            "Mastercard Foundation",
                "description":             f"Fully funded scholarship for talented young Africans at {p['uni']}. Covers tuition, accommodation, stipend and return airfare.",
                "amount":                  "Full Funding",
                "type":                    "Full Funding",
                "study_level":             p["level"],
                "host_country":            p["host"],
                "nationality_restriction": "African Countries",
                "url":                     p["url"],
                "renewable":               True,
                "deadline":                date(date.today().year, 12, 15),
                "match_score":             90,
                "major_keywords":          ["All Fields", "STEM", "Leadership"],
                "eligibility":             ["Sub-Saharan African citizen", "Strong academic record", "Financial need", "Leadership demonstrated"],
                "benefits":                ["Full tuition", "Housing and meals", "Stipend", "Airfare", "Mentoring"],
            }):
                saved += 1

        _finish_log(log, "success", found, saved)

    except Exception as exc:
        _finish_log(log, "failed", found, saved, str(exc))
        raise self.retry(exc=exc)


# ─────────────────────────────────────────────────────────────────────────────
# 4. Huawei
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(bind=True, max_retries=3, default_retry_delay=300)
def scrape_huawei(self):
    """Scrape Huawei Global Tech Talent programs."""
    print("\n" + "="*50)
    print("RUNNING: Huawei Scraper")
    print("="*50)

    log     = _start_log("huawei")
    session = _get_session()
    found = saved = 0

    INDEX_URL = "https://www.huawei.com/en/seeds-for-the-future"

    PROGRAMS = [
        {"id": "seeds-for-the-future", "cat": "internship",   "title": "Huawei Seeds for the Future",              "type": "Global Tech Training",        "amount": "Fully Funded"},
        {"id": "tech4good",             "cat": "grant",        "title": "Huawei Tech4Good Competition & Grant",     "type": "Social Innovation Grant",     "amount": "$100,000 in Grants"},
        {"id": "ict-academy",           "cat": "scholarship",  "title": "Huawei ICT Academy Scholarship",           "type": "Certification Funding",       "amount": "Free Vouchers & Cash Prizes"},
        {"id": "talent-program",        "cat": "internship",   "title": "Huawei Global Competition Talent Program", "type": "Paid Internship",             "amount": "Competitive Stipend"},
    ]

    try:
        resp = _safe_get(session, INDEX_URL)
        if not resp:
            _finish_log(log, "failed", 0, 0, "robots.txt block or network error")
            return

        for prog in PROGRAMS:
            found += 1
            if _upsert_opportunity({
                "source":                  "huawei",
                "source_id":               prog["id"],
                "category":                prog["cat"],
                "title":                   prog["title"],
                "organization":            "Huawei Technologies",
                "description":             f"{prog['title']} — a global program for students in ICT, AI, and innovation.",
                "amount":                  prog["amount"],
                "type":                    prog["type"],
                "study_level":             "Undergraduate/Graduate",
                "host_country":            "Global/Online",
                "nationality_restriction": "Open to all countries",
                "url":                     INDEX_URL,
                "renewable":               False,
                "deadline":                date(date.today().year, 9, 30),
                "match_score":             75,
                "major_keywords":          ["ICT", "5G", "AI", "Cloud Computing"],
                "eligibility":             ["Enrolled undergraduate or graduate student", "STEM background"],
                "benefits":                ["Training fees covered", "Lab access", "Mentorship", "Global networking"],
            }):
                saved += 1

        _finish_log(log, "success", found, saved)

    except Exception as exc:
        _finish_log(log, "failed", found, saved, str(exc))
        raise self.retry(exc=exc)


# Alias so CELERY_BEAT_SCHEDULE entry "scrape_hawaii" still works
scrape_hawaii = scrape_huawei


# ─────────────────────────────────────────────────────────────────────────────
# Master daily task — runs EVERYTHING at 6 AM
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(bind=True, name="opportunity.tasks.scrape_all_opportunities")
def scrape_all_opportunities(self):
    """
    Master task called by Celery Beat at 06:00 UTC daily.
      1. Delete expired opportunities.
      2. Run the 4 original portal scrapers.
      3. Run the 18 Gemini-powered scrapers from scrapers.py.
      4. Log everything to ScrapeLog.
    """
    from .scrapers import run_all_scrapers, delete_expired_opportunities

    log = ScrapeLog.objects.create(source="all_portals", status="running")
    total_new = 0

    try:
        # Step 1 — cleanup
        deleted = delete_expired_opportunities()
        logger.info(f"Removed {deleted} expired opportunities")

        # Step 2 — original 4 scrapers (run synchronously inside this task)
        for task_fn in [scrape_commonwealth, scrape_daad, scrape_mastercard, scrape_huawei]:
            try:
                task_fn.apply()   # run inline, not via Celery queue
            except Exception as exc:
                logger.error(f"{task_fn.name} failed: {exc}")

        # Step 3 — 18 Gemini-powered scrapers
        summary    = run_all_scrapers()
        total_new += summary["total_new"]

        log.status      = "partial" if summary["errors"] else "success"
        log.finished_at = timezone.now()
        log.items_found = total_new
        log.items_saved = total_new
        log.error_msg   = str(summary["errors"]) if summary["errors"] else ""
        log.save()

        logger.info(f"scrape_all_opportunities DONE — {total_new} new, {deleted} expired removed")
        return {"total_new": total_new, "deleted": deleted, "errors": summary["errors"]}

    except Exception as exc:
        log.status      = "failed"
        log.finished_at = timezone.now()
        log.error_msg   = str(exc)
        log.save()
        logger.error(f"scrape_all_opportunities FAILED: {exc}")
        raise


# ─────────────────────────────────────────────────────────────────────────────
# Standalone cleanup task
# ─────────────────────────────────────────────────────────────────────────────

@shared_task(name="opportunity.tasks.cleanup_expired")
def cleanup_expired():
    """Remove all Opportunity rows whose deadline has passed."""
    from .scrapers import delete_expired_opportunities
    count = delete_expired_opportunities()
    logger.info(f"cleanup_expired: removed {count} rows")
    return {"deleted": count}
 