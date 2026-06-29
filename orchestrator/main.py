"""
Unified Job Scraper — FastAPI Orchestrator
Thin API layer that imports from cloned GitHub repos.

Endpoints:
  POST /api/search        → Scrape jobs from multiple sources
  POST /api/match         → Score jobs against resume using AI
  POST /api/resume/upload → Parse PDF resume
  POST /api/chat          → AI career chat
  GET  /api/jobs          → List stored jobs
  GET  /api/matches       → List matches
  GET  /api/stats         → Dashboard analytics
  GET  /api/health        → Health check
"""
import os
import time
import json
import logging
import asyncio
import sys
from datetime import datetime, timezone
from typing import Optional

if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

from dotenv import load_dotenv

# Load .env from project root
env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
load_dotenv(env_path)

from fastapi import FastAPI, UploadFile, File, Depends, Query, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from .database import get_db, init_db
from .models import Job, Resume, Match, ChatMessage, PipelineRun, Application
from .adapters import jobspy_adapter, embedder_adapter, scorer_adapter, resume_adapter
from .worker import start_auto_applier_loop
from .utils.email_utils import send_job_recommendation_email

# ── Logging ──
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# ── App ──
app = FastAPI(title="Career Nexus API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_origin_regex="https://.*\\.vercel\\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Startup ──
@app.on_event("startup")
async def startup():
    init_db()
    logger.info("Database initialized. Career Nexus API ready.")
    
    # Start the Auto-Applier background worker in its own thread
    start_auto_applier_loop()



# ── Pydantic Models ──
class SearchRequest(BaseModel):
    query: str
    location: str = ""
    results_wanted: int = 20
    sites: list[str] = ["indeed", "linkedin", "glassdoor"]
    job_type: Optional[str] = None


class MatchRequest(BaseModel):
    resume_id: int = 1


class ChatRequest(BaseModel):
    message: str
    job_id: Optional[int] = None


class MatchStatusUpdate(BaseModel):
    status: str  # saved, dismissed, applied


class PrepareRequest(BaseModel):
    job_ids: list[int]
    resume_id: int = 1


class ApplyRequest(BaseModel):
    job_id: int
    resume_id: int = 1
    cover_letter: Optional[str] = None


class EmailJobRequest(BaseModel):
    job_id: int
    resume_id: int = 1
    cover_letter: Optional[str] = None
    user_email: Optional[str] = None


# ═══════════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════════


@app.get("/api/health")
def health():
    return {"ok": True, "ts": int(time.time()), "service": "career-nexus"}


# ── SEARCH / SCRAPE ──────────────────────────────────────────

@app.post("/api/search")
def search_jobs(req: SearchRequest, db: Session = Depends(get_db)):
    """Run scrapers, deduplicate, store, and return new jobs."""
    start_time = time.time()

    # Create pipeline run
    run = PipelineRun(
        run_type="scrape",
        status="running",
        query=req.query,
        sources_used=req.sites,
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    try:
        # Scrape via JobSpy
        raw_jobs = jobspy_adapter.scrape_jobs(
            search_term=req.query,
            location=req.location,
            results_wanted=req.results_wanted,
            site_names=req.sites,
            job_type=req.job_type,
        )

        # Deduplicate against existing DB
        existing_hashes = set(
            h[0] for h in db.query(Job.content_hash).filter(Job.content_hash.isnot(None)).all()
        )

        new_jobs = []
        for j in raw_jobs:
            if j.get("content_hash") and j["content_hash"] not in existing_hashes:
                job = Job(**j)
                db.add(job)
                new_jobs.append(j)
                existing_hashes.add(j["content_hash"])

        db.commit()

        duration = int((time.time() - start_time) * 1000)
        run.status = "completed"
        run.jobs_found = len(new_jobs)
        run.duration_ms = duration
        db.commit()

        logger.info(f"Search complete: {len(raw_jobs)} scraped, {len(new_jobs)} new, {duration}ms")

        return {
            "pipeline_run_id": run.id,
            "total_scraped": len(raw_jobs),
            "new_jobs_stored": len(new_jobs),
            "duplicates_skipped": len(raw_jobs) - len(new_jobs),
            "duration_ms": duration,
            "sources": req.sites,
        }

    except Exception as e:
        run.status = "failed"
        run.error = str(e)
        db.commit()
        logger.error(f"Search failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── JOBS ─────────────────────────────────────────────────────

@app.get("/api/jobs")
def list_jobs(
    source: Optional[str] = None,
    job_type: Optional[str] = None,
    search: Optional[str] = None,
    location: Optional[str] = None,
    limit: int = Query(default=30, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    """List jobs with filters."""
    q = db.query(Job).filter(Job.is_active == True)

    if source:
        q = q.filter(Job.source == source)
    if job_type:
        q = q.filter(Job.job_type == job_type)
    if location:
        q = q.filter(Job.location.contains(location))
    if search:
        q = q.filter(
            (Job.title.contains(search)) |
            (Job.company_name.contains(search)) |
            (Job.description.contains(search))
        )

    total = q.count()
    jobs = q.order_by(desc(Job.scraped_at)).offset(offset).limit(limit).all()

    return {
        "jobs": [_job_to_dict(j) for j in jobs],
        "total": total,
    }


@app.get("/api/jobs/{job_id}")
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return _job_to_dict(job)


@app.get("/api/jobs/sources/breakdown")
def job_sources(db: Session = Depends(get_db)):
    results = db.query(Job.source, func.count(Job.id)).group_by(Job.source).all()
    return [{"source": r[0], "count": r[1]} for r in results]


@app.get("/api/jobs/tags/all")
def job_tags(db: Session = Depends(get_db)):
    results = db.query(Job.tags).filter(Job.tags.isnot(None)).all()
    all_tags = []
    for r in results:
        if r[0]:
            all_tags.extend(r[0] if isinstance(r[0], list) else [])
    return list(set(all_tags))[:50]


@app.get("/api/jobs/stats/summary")
def job_stats(db: Session = Depends(get_db)):
    total = db.query(func.count(Job.id)).scalar()
    avg_min = db.query(func.avg(Job.salary_min)).filter(Job.salary_min.isnot(None)).scalar()
    avg_max = db.query(func.avg(Job.salary_max)).filter(Job.salary_max.isnot(None)).scalar()
    return {
        "totalJobs": total or 0,
        "avgSalaryMin": round(avg_min) if avg_min else None,
        "avgSalaryMax": round(avg_max) if avg_max else None,
    }


# ── MATCHING ─────────────────────────────────────────────────

@app.post("/api/match")
def run_matching(req: MatchRequest, db: Session = Depends(get_db)):
    """Score all unmatched jobs against the default resume."""
    start_time = time.time()

    # Get resume
    resume = db.query(Resume).filter(Resume.id == req.resume_id).first()
    if not resume or not resume.parsed_text:
        raise HTTPException(status_code=400, detail="No resume found. Upload one first.")

    # Get unmatched jobs
    matched_job_ids = [m[0] for m in db.query(Match.job_id).filter(Match.resume_id == req.resume_id).all()]
    unmatched = db.query(Job).filter(~Job.id.in_(matched_job_ids) if matched_job_ids else True).limit(50).all()

    if not unmatched:
        return {"message": "All jobs already matched", "matched": 0}

    logger.info(f"Matching {len(unmatched)} jobs against resume #{req.resume_id}")

    # Batch embedding similarity
    job_descriptions = [j.description or f"{j.title} at {j.company_name}" for j in unmatched]
    embedding_scores = embedder_adapter.compute_batch_similarity(resume.parsed_text, job_descriptions)

    matches_created = 0
    for i, job in enumerate(unmatched):
        emb_score = embedding_scores[i] if i < len(embedding_scores) else 0

        # LLM scoring (for top candidates by embedding)
        llm_result = {"score": 0, "match_reasons": [], "missing_skills": []}
        if emb_score > 30:  # Only LLM-score promising matches
            llm_result = scorer_adapter.score_job_against_resume(
                resume_text=resume.parsed_text,
                job_title=job.title,
                job_description=job.description or "",
                company=job.company_name,
            )

        # Combined score: 30% embedding + 70% LLM (from ai-job-assistant pattern)
        combined = round(0.3 * emb_score + 0.7 * llm_result["score"], 2)

        match = Match(
            job_id=job.id,
            resume_id=req.resume_id,
            llm_score=llm_result["score"],
            embedding_score=emb_score,
            combined_score=combined,
            match_reasons=llm_result.get("match_reasons", []),
            missing_skills=llm_result.get("missing_skills", []),
            status="scored",
        )
        db.add(match)
        matches_created += 1

    db.commit()
    duration = int((time.time() - start_time) * 1000)

    return {
        "matched": matches_created,
        "duration_ms": duration,
    }


@app.get("/api/matches")
def list_matches(
    min_score: Optional[float] = None,
    status: Optional[str] = None,
    limit: int = Query(default=20, le=50),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    """List matches sorted by combined score."""
    q = db.query(Match, Job).join(Job, Match.job_id == Job.id)

    if min_score is not None:
        q = q.filter(Match.combined_score >= min_score)
    if status:
        q = q.filter(Match.status == status)

    results = q.order_by(desc(Match.combined_score)).offset(offset).limit(limit).all()

    return [
        {
            "id": m.id,
            "job_id": m.job_id,
            "llm_score": m.llm_score,
            "embedding_score": m.embedding_score,
            "combined_score": m.combined_score,
            "match_reasons": m.match_reasons,
            "missing_skills": m.missing_skills,
            "status": m.status,
            "created_at": m.created_at.isoformat() if m.created_at else None,
            "job_title": j.title,
            "job_company": j.company_name,
            "job_location": j.location,
            "job_url": j.url,
            "job_salary_min": j.salary_min,
            "job_salary_max": j.salary_max,
            "job_tags": j.tags,
        }
        for m, j in results
    ]


@app.patch("/api/matches/{match_id}")
def update_match_status(match_id: int, body: MatchStatusUpdate, db: Session = Depends(get_db)):
    match = db.query(Match).filter(Match.id == match_id).first()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    match.status = body.status
    db.commit()
    return {"success": True}


@app.get("/api/matches/distribution")
def match_distribution(db: Session = Depends(get_db)):
    """Score distribution for analytics chart."""
    ranges = [
        ("90-100", 90, 101),
        ("80-89", 80, 90),
        ("70-79", 70, 80),
        ("60-69", 60, 70),
        ("50-59", 50, 60),
        ("<50", 0, 50),
    ]
    result = []
    for label, low, high in ranges:
        count = db.query(func.count(Match.id)).filter(
            Match.combined_score >= low, Match.combined_score < high
        ).scalar()
        result.append({"range": label, "count": count or 0})
    return result


@app.get("/api/matches/top")
def top_matches(limit: int = 5, db: Session = Depends(get_db)):
    results = (
        db.query(Match, Job)
        .join(Job, Match.job_id == Job.id)
        .order_by(desc(Match.combined_score))
        .limit(limit)
        .all()
    )
    return [
        {
            "id": m.id,
            "combined_score": m.combined_score,
            "job_title": j.title,
            "job_company": j.company_name,
            "job_location": j.location,
        }
        for m, j in results
    ]


@app.get("/api/matches/skills-gap")
def skills_gap(db: Session = Depends(get_db)):
    """Most commonly missing skills across all matches."""
    results = db.query(Match.missing_skills).filter(Match.missing_skills.isnot(None)).all()
    skill_counts: dict[str, int] = {}
    for (skills,) in results:
        if skills and isinstance(skills, list):
            for s in skills:
                skill_counts[s] = skill_counts.get(s, 0) + 1
    sorted_skills = sorted(skill_counts.items(), key=lambda x: x[1], reverse=True)
    return [{"skill": s, "count": c} for s, c in sorted_skills[:15]]


# ── RESUME ───────────────────────────────────────────────────

@app.post("/api/resume/upload")
async def upload_resume(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload and parse a PDF resume."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a PDF file")

    content = await file.read()

    # Extract text
    parsed_text = resume_adapter.extract_text_from_bytes(content)
    if not parsed_text:
        raise HTTPException(status_code=400, detail="Could not extract text from PDF")

    # Parse with AI
    structured = scorer_adapter.parse_resume_with_ai(parsed_text)

    # Store
    resume = Resume(
        file_name=file.filename,
        parsed_text=parsed_text,
        skills=structured.get("skills", []),
        experience=structured.get("experience", []),
        education=structured.get("education", []),
        summary=structured.get("summary", ""),
        is_default=True,
    )

    # Set all others to non-default
    db.query(Resume).update({"is_default": False})
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return {
        "id": resume.id,
        "file_name": resume.file_name,
        "skills": resume.skills,
        "experience": resume.experience,
        "education": resume.education,
        "summary": resume.summary,
        "text_length": len(parsed_text),
    }


@app.get("/api/resume/list")
def list_resumes(db: Session = Depends(get_db)):
    resumes = db.query(Resume).order_by(desc(Resume.created_at)).all()
    return [
        {
            "id": r.id,
            "file_name": r.file_name,
            "skills": r.skills,
            "summary": r.summary,
            "is_default": r.is_default,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in resumes
    ]


# ── CHAT ─────────────────────────────────────────────────────

@app.post("/api/chat")
def chat(req: ChatRequest, db: Session = Depends(get_db)):
    """AI career chat powered by Groq."""
    # Get resume context
    resume = db.query(Resume).filter(Resume.is_default == True).first()
    resume_text = resume.parsed_text if resume else ""

    # Get job context if specified
    job_context = ""
    if req.job_id:
        job = db.query(Job).filter(Job.id == req.job_id).first()
        if job:
            job_context = f"Title: {job.title}\nCompany: {job.company_name}\nDescription: {job.description or ''}"

    # Get chat history
    history_rows = db.query(ChatMessage).order_by(ChatMessage.created_at).limit(20).all()
    history = [{"role": h.role, "content": h.content} for h in history_rows]

    # Store user message
    db.add(ChatMessage(role="user", content=req.message, job_id=req.job_id))

    # Get AI response
    reply = scorer_adapter.chat_with_ai(
        message=req.message,
        resume_text=resume_text,
        job_context=job_context,
        history=history,
    )

    # Store AI response
    db.add(ChatMessage(role="assistant", content=reply, job_id=req.job_id))
    db.commit()

    return {"message": reply}


@app.get("/api/chat/history")
def chat_history(limit: int = 50, db: Session = Depends(get_db)):
    messages = db.query(ChatMessage).order_by(ChatMessage.created_at).limit(limit).all()
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "job_id": m.job_id,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in messages
    ]


@app.delete("/api/chat/clear")
def clear_chat(db: Session = Depends(get_db)):
    db.query(ChatMessage).delete()
    db.commit()
    return {"success": True}


# ── STATS ────────────────────────────────────────────────────

@app.get("/api/stats")
def dashboard_stats(db: Session = Depends(get_db)):
    """Unified stats for the dashboard."""
    total_jobs = db.query(func.count(Job.id)).scalar() or 0
    total_matches = db.query(func.count(Match.id)).scalar() or 0
    total_resumes = db.query(func.count(Resume.id)).scalar() or 0
    avg_score = db.query(func.avg(Match.combined_score)).scalar()

    sources = db.query(Job.source, func.count(Job.id)).group_by(Job.source).all()

    recent_runs = (
        db.query(PipelineRun)
        .order_by(desc(PipelineRun.created_at))
        .limit(5)
        .all()
    )

    return {
        "total_jobs": total_jobs,
        "total_matches": total_matches,
        "total_resumes": total_resumes,
        "avg_match_score": round(avg_score, 1) if avg_score else 0,
        "sources": [{"source": s, "count": c} for s, c in sources],
        "recent_runs": [
            {
                "id": r.id,
                "type": r.run_type,
                "status": r.status,
                "query": r.query,
                "jobs_found": r.jobs_found,
                "duration_ms": r.duration_ms,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in recent_runs
        ],
    }


# ── PIPELINE RUNS ────────────────────────────────────────────

@app.get("/api/pipeline/history")
def pipeline_history(limit: int = 10, db: Session = Depends(get_db)):
    runs = db.query(PipelineRun).order_by(desc(PipelineRun.created_at)).limit(limit).all()
    return [
        {
            "id": r.id,
            "type": r.run_type,
            "status": r.status,
            "query": r.query,
            "sources_used": r.sources_used,
            "jobs_found": r.jobs_found,
            "jobs_matched": r.jobs_matched,
            "duration_ms": r.duration_ms,
            "error": r.error,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in runs
    ]


# ── PREPARE APPLICATION (Resume vs JD check) ────────────────

@app.post("/api/apply/prepare")
def prepare_applications(req: PrepareRequest, db: Session = Depends(get_db)):
    """Analyze resume against selected jobs before applying.
    Returns AI-generated cover letter, fit score, and resume suggestions per job."""
    resume = db.query(Resume).filter(Resume.id == req.resume_id).first()
    if not resume or not resume.parsed_text:
        raise HTTPException(status_code=400, detail="No resume found. Upload one first.")

    jobs = db.query(Job).filter(Job.id.in_(req.job_ids)).all()
    if not jobs:
        raise HTTPException(status_code=404, detail="No jobs found for the given IDs")

    results = []
    for job in jobs:
        analysis = scorer_adapter.prepare_application(
            resume_text=resume.parsed_text,
            job_title=job.title,
            job_description=job.description or "",
            company=job.company_name,
        )
        results.append({
            "job_id": job.id,
            "job_title": job.title,
            "job_company": job.company_name,
            "job_url": job.url,
            **analysis,
        })

    return {"preparations": results}


# ── APPLICATIONS ─────────────────────────────────────────────

@app.get("/api/applications")
def list_applications(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Application, Job).join(Job, Application.job_id == Job.id)
    if status:
        q = q.filter(Application.status == status)
    results = q.order_by(desc(Application.created_at)).limit(50).all()
    return [
        {
            "id": a.id,
            "job_id": a.job_id,
            "status": a.status,
            "cover_letter": a.cover_letter,
            "notes": a.notes,
            "created_at": a.created_at.isoformat() if a.created_at else None,
            "job_title": j.title,
            "job_company": j.company_name,
            "job_url": j.url,
        }
        for a, j in results
    ]


@app.get("/api/applications/stats")
def application_stats(db: Session = Depends(get_db)):
    """Return counts by status for the dashboard."""
    results = db.query(Application.status, func.count(Application.id)).group_by(Application.status).all()
    counts = {r[0]: r[1] for r in results}
    return {
        "queued": counts.get("queued", 0),
        "emailed": counts.get("emailed", 0),
        "submitted": counts.get("applied", 0),
        "responded": counts.get("responded", 0),
        "rejected": counts.get("rejected", 0),
        "total": sum(counts.values()),
    }


@app.post("/api/applications")
def create_application(req: ApplyRequest, db: Session = Depends(get_db)):
    app_entry = Application(
        job_id=req.job_id,
        resume_id=req.resume_id,
        status="queued",
        cover_letter=req.cover_letter,
    )
    db.add(app_entry)
    db.commit()
    return {"success": True, "id": app_entry.id}


@app.post("/api/apply/email")
def email_job_recommendation(
    req: EmailJobRequest, 
    background_tasks: BackgroundTasks, 
    db: Session = Depends(get_db)
):
    """Asynchronously analyze a job vs resume and email the recommendation in the background."""
    resume = db.query(Resume).filter(Resume.id == req.resume_id).first()
    if not resume or not resume.parsed_text:
        raise HTTPException(status_code=400, detail="No resume found. Upload one first.")

    job = db.query(Job).filter(Job.id == req.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    to_email = req.user_email or os.environ.get("SMTP_TO_EMAIL", "")
    if to_email:
        to_email = to_email.strip('"\'')
    if not to_email:
        raise HTTPException(status_code=400, detail="SMTP_TO_EMAIL not set and no user_email provided")

    # Check if already emailed/applied to prevent duplicates
    existing = db.query(Application).filter(
        Application.job_id == req.job_id,
        Application.resume_id == req.resume_id
    ).first()

    if existing:
        app_entry = existing
        app_entry.status = "emailed"
        app_entry.notes = f"Recommendation email queued for {to_email}."
    else:
        app_entry = Application(
            job_id=req.job_id,
            resume_id=req.resume_id,
            status="emailed",
            cover_letter=req.cover_letter or "",
            notes=f"Recommendation email queued for {to_email}.",
        )
        db.add(app_entry)
    
    db.commit()

    # Define background worker task
    def process_and_send_email():
        # Open a new database session for the background thread
        db_session = next(get_db())
        try:
            # Refresh local variables in new thread context
            th_resume = db_session.query(Resume).filter(Resume.id == req.resume_id).first()
            th_job = db_session.query(Job).filter(Job.id == req.job_id).first()
            th_app = db_session.query(Application).filter(Application.job_id == req.job_id, Application.resume_id == req.resume_id).first()
            
            if not th_resume or not th_job or not th_app:
                return

            # AI analysis
            analysis = scorer_adapter.prepare_application(
                resume_text=th_resume.parsed_text,
                job_title=th_job.title,
                job_description=th_job.description or "",
                company=th_job.company_name,
            )

            cover_letter = req.cover_letter or analysis.get("cover_letter", "")
            
            # Send email
            email_success = send_job_recommendation_email(
                to_email=to_email,
                job_title=th_job.title,
                company=th_job.company_name,
                job_url=th_job.url,
                fit_score=analysis.get("fit_score", 0),
                verdict=analysis.get("verdict", "moderate_fit"),
                strengths=analysis.get("strengths", []),
                gaps=analysis.get("gaps", []),
                resume_suggestions=analysis.get("resume_suggestions", []),
                cover_letter=cover_letter,
            )

            if email_success:
                th_app.cover_letter = cover_letter
                th_app.notes = f"Recommendation emailed to {to_email}."
            else:
                th_app.notes = f"Failed to send email. Check SMTP settings."
            
            db_session.commit()
        except Exception as e:
            logger.error(f"Background email task failed: {e}")
        finally:
            db_session.close()

    background_tasks.add_task(process_and_send_email)
    return {"success": True, "id": app_entry.id, "message": "Email recommendation queued"}


# ── Helpers ──────────────────────────────────────────────────

def _job_to_dict(j: Job) -> dict:
    return {
        "id": j.id,
        "source": j.source,
        "sourceId": j.source_id,
        "companyName": j.company_name,
        "companyLogo": None,
        "title": j.title,
        "description": j.description,
        "location": j.location,
        "jobType": j.job_type,
        "salaryMin": j.salary_min,
        "salaryMax": j.salary_max,
        "currency": j.currency,
        "tags": j.tags or [],
        "url": j.url,
        "postedAt": j.posted_at.isoformat() if j.posted_at else None,
        "scrapedAt": j.scraped_at.isoformat() if j.scraped_at else None,
        "isActive": j.is_active,
    }
