"""
SQLAlchemy ORM models for all tables.
"""
import json
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, JSON
from .database import Base


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    source = Column(String(50), nullable=False)          # linkedin, indeed, glassdoor, etc.
    source_id = Column(String(500), unique=True, nullable=False)
    company_name = Column(String(255), nullable=False)
    title = Column(String(500), nullable=False)
    description = Column(Text)
    location = Column(String(255))
    job_type = Column(String(50))                        # full_time, part_time, etc.
    salary_min = Column(Integer)
    salary_max = Column(Integer)
    currency = Column(String(10), default="USD")
    tags = Column(JSON)                                  # list of skill tags
    url = Column(Text, nullable=False)
    content_hash = Column(String(64))                    # SHA-256 for dedup
    posted_at = Column(DateTime)
    scraped_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_active = Column(Boolean, default=True)


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, autoincrement=True)
    file_name = Column(String(255), nullable=False)
    parsed_text = Column(Text)
    skills = Column(JSON)                                # list of skills
    experience = Column(JSON)                            # list of experience dicts
    education = Column(JSON)                             # list of education dicts
    summary = Column(Text)
    is_default = Column(Boolean, default=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Match(Base):
    __tablename__ = "matches"

    id = Column(Integer, primary_key=True, autoincrement=True)
    job_id = Column(Integer, nullable=False)
    resume_id = Column(Integer, nullable=False)
    llm_score = Column(Float)                            # 0-100 from Groq LLM
    embedding_score = Column(Float)                      # 0-100 from MPNet
    combined_score = Column(Float, nullable=False)       # weighted average
    match_reasons = Column(JSON)                         # list of reasons
    missing_skills = Column(JSON)                        # list of missing skills
    status = Column(String(20), default="scored")        # scored, saved, dismissed, applied
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    role = Column(String(20), nullable=False)             # user, assistant
    content = Column(Text, nullable=False)
    job_id = Column(Integer)
    resume_id = Column(Integer)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class PipelineRun(Base):
    __tablename__ = "pipeline_runs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    run_type = Column(String(20), nullable=False)        # scrape, match, full
    status = Column(String(20), nullable=False)          # running, completed, failed
    query = Column(Text)
    sources_used = Column(JSON)
    jobs_found = Column(Integer, default=0)
    jobs_matched = Column(Integer, default=0)
    duration_ms = Column(Integer)
    error = Column(Text)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, autoincrement=True)
    job_id = Column(Integer, nullable=False)
    resume_id = Column(Integer, nullable=False)
    status = Column(String(20), default="queued")        # queued, applied, rejected
    cover_letter = Column(Text)
    notes = Column(Text)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
