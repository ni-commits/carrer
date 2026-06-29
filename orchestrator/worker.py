import asyncio
import logging
import threading
import os
import sys
from sqlalchemy.orm import Session
from .database import SessionLocal
from .models import Application, Job, Resume
from .adapters import scorer_adapter
from .utils.email_utils import send_job_recommendation_email

logger = logging.getLogger(__name__)


async def _async_worker_loop():
    """
    Background worker that polls the database for 'queued' applications
    and emails the user a job recommendation with resume suggestions.
    """
    logger.info("Email-Recommender background worker started.")

    while True:
        try:
            # 1. Fetch one queued application
            db: Session = SessionLocal()
            app_entry = db.query(Application).filter(Application.status == "queued").first()

            if app_entry:
                logger.info(f"Worker picked up Application #{app_entry.id} for Job #{app_entry.job_id}")

                # 2. Lock the application
                app_entry.status = "processing"
                db.commit()

                # 3. Fetch related Job and Resume
                job = db.query(Job).filter(Job.id == app_entry.job_id).first()
                resume = db.query(Resume).filter(Resume.id == app_entry.resume_id).first()

                if not job or not resume or not resume.parsed_text:
                    app_entry.status = "failed"
                    app_entry.notes = "Missing job or resume data."
                    db.commit()
                    logger.error(f"Application #{app_entry.id}: Missing job or resume.")
                    db.close()
                    await asyncio.sleep(10)
                    continue

                # 4. AI Analysis — fit score, resume suggestions, cover letter
                logger.info(f"[Worker] Running AI analysis for '{job.title}' at '{job.company_name}'...")
                analysis = scorer_adapter.prepare_application(
                    resume_text=resume.parsed_text,
                    job_title=job.title,
                    job_description=job.description or "",
                    company=job.company_name,
                )

                # Use the cover letter from the application if provided, else the AI one
                cover_letter = app_entry.cover_letter or analysis.get("cover_letter", "")

                # 5. Send the email
                to_email = os.environ.get("SMTP_TO_EMAIL", "")
                email_success = send_job_recommendation_email(
                    to_email=to_email,
                    job_title=job.title,
                    company=job.company_name,
                    job_url=job.url,
                    fit_score=analysis.get("fit_score", 0),
                    verdict=analysis.get("verdict", "moderate_fit"),
                    strengths=analysis.get("strengths", []),
                    gaps=analysis.get("gaps", []),
                    resume_suggestions=analysis.get("resume_suggestions", []),
                    cover_letter=cover_letter,
                )

                # 6. Update status
                if email_success:
                    app_entry.status = "emailed"
                    app_entry.notes = f"Recommendation emailed to {to_email}."
                else:
                    app_entry.status = "failed"
                    app_entry.notes = "Failed to send email. Check SMTP settings in .env."

                db.commit()
                logger.info(f"Application #{app_entry.id} finished with status: {app_entry.status}")

            db.close()

        except Exception as e:
            logger.error(f"Worker loop encountered an error: {e}")

        # 5. Sleep before polling again
        await asyncio.sleep(10)


def _run_worker_thread():
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    loop.run_until_complete(_async_worker_loop())


def start_auto_applier_loop():
    t = threading.Thread(target=_run_worker_thread, daemon=True)
    t.start()
