"""
JobSpy adapter — wraps python-jobspy for multi-board scraping.
Inspired by BjornMelin/ai-job-scraper's approach.

Scrapes: LinkedIn, Indeed, Glassdoor, ZipRecruiter simultaneously.
"""
import hashlib
import logging
from datetime import datetime, timezone
from typing import Optional

logger = logging.getLogger(__name__)


def content_hash(title: str, company: str, location: str) -> str:
    """SHA-256 dedup hash (from go-get-jobs pattern)."""
    raw = f"{title.lower().strip()}|{company.lower().strip()}|{(location or '').lower().strip()}"
    return hashlib.sha256(raw.encode()).hexdigest()


def scrape_jobs(
    search_term: str,
    location: str = "",
    results_wanted: int = 20,
    site_names: Optional[list[str]] = None,
    job_type: Optional[str] = None,
    hours_old: int = 72,
) -> list[dict]:
    """
    Run python-jobspy to scrape multiple job boards at once.

    Args:
        search_term: Job query (e.g. "React developer")
        location: Location filter (e.g. "Austin, TX")
        results_wanted: Max results per site
        site_names: Which sites to scrape. Defaults to all available.
        job_type: Filter by type (fulltime, parttime, internship, contract)
        hours_old: Only show jobs posted within this many hours

    Returns:
        List of normalized job dicts ready for DB insertion.
    """
    try:
        from jobspy import scrape_jobs as jobspy_scrape
    except ImportError:
        logger.error("python-jobspy not installed. Run: pip install python-jobspy")
        return []

    if site_names is None:
        site_names = ["indeed", "linkedin", "glassdoor", "zip_recruiter"]

    logger.info(f"JobSpy scraping: '{search_term}' in '{location}' from {site_names}")

    try:
        results_df = jobspy_scrape(
            site_name=site_names,
            search_term=search_term,
            location=location,
            results_wanted=results_wanted,
            hours_old=hours_old,
            job_type=job_type,
            country_indeed="USA",
        )
    except Exception as e:
        logger.error(f"JobSpy scrape failed: {e}")
        return []

    if results_df is None or results_df.empty:
        logger.info("JobSpy returned no results.")
        return []

    logger.info(f"JobSpy returned {len(results_df)} raw results")

    # Normalize to our schema
    jobs = []
    for _, row in results_df.iterrows():
        title = str(row.get("title", "")).strip()
        company = str(row.get("company", "")).strip()
        loc = str(row.get("location", "")).strip()
        desc = str(row.get("description", "")).strip()

        if not title or not company:
            continue

        # Build URL
        url = str(row.get("job_url", ""))
        if not url:
            url = str(row.get("job_url_direct", ""))
        if not url:
            url = f"https://www.google.com/search?q={title}+{company}+jobs"

        # Source ID
        source = str(row.get("site", "unknown")).lower()
        source_id_raw = str(row.get("id", ""))
        if not source_id_raw:
            source_id_raw = content_hash(title, company, loc)

        # Salary
        salary_min = None
        salary_max = None
        try:
            if row.get("min_amount") and str(row.get("min_amount")) != "nan":
                salary_min = int(float(str(row.get("min_amount"))))
            if row.get("max_amount") and str(row.get("max_amount")) != "nan":
                salary_max = int(float(str(row.get("max_amount"))))
        except (ValueError, TypeError):
            pass

        # Job type normalization
        jt_raw = str(row.get("job_type", "")).lower()
        job_type_normalized = "full_time"
        if "part" in jt_raw:
            job_type_normalized = "part_time"
        elif "contract" in jt_raw:
            job_type_normalized = "contract"
        elif "intern" in jt_raw:
            job_type_normalized = "internship"

        jobs.append({
            "source": source,
            "source_id": f"{source}_{source_id_raw}",
            "company_name": company,
            "title": title,
            "description": desc if desc and desc != "nan" else None,
            "location": loc if loc and loc != "nan" else None,
            "job_type": job_type_normalized,
            "salary_min": salary_min,
            "salary_max": salary_max,
            "currency": str(row.get("currency", "USD")) if row.get("currency") else "USD",
            "tags": [],
            "url": url,
            "content_hash": content_hash(title, company, loc),
            "posted_at": None,
            "scraped_at": datetime.now(timezone.utc),
            "is_active": True,
        })

    logger.info(f"Normalized {len(jobs)} jobs from JobSpy")
    return jobs
