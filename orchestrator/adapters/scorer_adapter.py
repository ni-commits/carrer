"""
LLM Scorer adapter — uses Groq via LiteLLM for job-resume matching.
Pattern from anandanair/job-scraper's score_jobs.py + llm_client.py.
"""
import os
import json
import logging
from typing import Optional

logger = logging.getLogger(__name__)


def get_groq_client():
    """Initialize Groq client via LiteLLM."""
    try:
        import litellm
        litellm.suppress_debug_info = True
        return litellm
    except ImportError:
        logger.error("litellm not installed. Run: pip install litellm")
        return None


def score_job_against_resume(
    resume_text: str,
    job_title: str,
    job_description: str,
    company: str = "",
) -> dict:
    """
    Score a job against a resume using Groq LLM.

    Returns:
        {
            "score": int (0-100),
            "match_reasons": list[str],
            "missing_skills": list[str],
            "recommendation": str
        }
    """
    litellm = get_groq_client()
    if litellm is None:
        return {"score": 0, "match_reasons": [], "missing_skills": [], "recommendation": "LLM unavailable"}

    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        logger.error("GROQ_API_KEY not set in environment")
        return {"score": 0, "match_reasons": [], "missing_skills": [], "recommendation": "No API key"}

    model = os.getenv("LLM_MODEL", "groq/llama-3.3-70b-versatile")

    prompt = f"""You are a career coach AI. Analyze how well this candidate's resume matches the job posting.

RESUME:
{resume_text[:3000]}

JOB POSTING:
Title: {job_title}
Company: {company}
Description: {job_description[:3000]}

Respond in STRICT JSON format with these fields:
{{
    "score": <integer 0-100, where 100 is perfect match>,
    "match_reasons": [<list of 3-5 reasons why the candidate is a good fit>],
    "missing_skills": [<list of skills/qualifications the candidate is missing>],
    "recommendation": "<one sentence summary recommendation>"
}}

Only return the JSON. No markdown, no explanation."""

    try:
        response = litellm.completion(
            model=model,
            messages=[
                {"role": "system", "content": "You are a career matching AI. Always respond with valid JSON only."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.2,
            max_tokens=1000,
            api_key=api_key,
        )

        raw = response.choices[0].message.content.strip()

        # Clean markdown fences if present
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
            if raw.endswith("```"):
                raw = raw[:-3]
            raw = raw.strip()

        result = json.loads(raw)
        return {
            "score": int(result.get("score", 0)),
            "match_reasons": result.get("match_reasons", []),
            "missing_skills": result.get("missing_skills", []),
            "recommendation": result.get("recommendation", ""),
        }
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse LLM JSON: {e}\nRaw: {raw[:500]}")
        return {"score": 0, "match_reasons": [], "missing_skills": [], "recommendation": "Parse error"}
    except Exception as e:
        logger.error(f"LLM scoring failed: {e}")
        return {"score": 0, "match_reasons": [], "missing_skills": [], "recommendation": f"Error: {str(e)}"}


def chat_with_ai(
    message: str,
    resume_text: str = "",
    job_context: str = "",
    history: list[dict] = None,
) -> str:
    """
    RAG-powered career chat using Groq.
    """
    litellm = get_groq_client()
    if litellm is None:
        return "AI service unavailable. Please check your configuration."

    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        return "GROQ_API_KEY not set. Please add it to your .env file."

    model = os.getenv("LLM_MODEL", "groq/llama-3.3-70b-versatile")

    system_prompt = """You are a helpful career AI assistant. You help users with:
- Analyzing job fit against their resume
- Identifying skill gaps
- Comparing opportunities
- Career strategy advice
- Interview preparation tips

Be concise, specific, and actionable. Use markdown formatting for readability."""

    if resume_text:
        system_prompt += f"\n\nUSER'S RESUME SUMMARY:\n{resume_text[:2000]}"
    if job_context:
        system_prompt += f"\n\nRELEVANT JOB CONTEXT:\n{job_context[:2000]}"

    messages = [{"role": "system", "content": system_prompt}]

    # Add history
    if history:
        for h in history[-10:]:  # Last 10 messages for context
            messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})

    messages.append({"role": "user", "content": message})

    try:
        response = litellm.completion(
            model=model,
            messages=messages,
            temperature=0.7,
            max_tokens=1500,
            api_key=api_key,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Chat failed: {e}")
        return f"Sorry, I encountered an error: {str(e)}"


def parse_resume_with_ai(resume_text: str) -> dict:
    """
    Parse resume text into structured data using Groq.
    Pattern from anandanair/job-scraper's resume_parser.py.
    """
    litellm = get_groq_client()
    if litellm is None:
        return {"skills": [], "experience": [], "education": [], "summary": ""}

    api_key = os.getenv("GROQ_API_KEY", "")
    model = os.getenv("LLM_MODEL", "groq/llama-3.3-70b-versatile")

    prompt = f"""Extract structured information from this resume text.

RESUME TEXT:
{resume_text[:4000]}

Respond in STRICT JSON format:
{{
    "name": "<full name>",
    "email": "<email if found>",
    "summary": "<2-3 sentence professional summary>",
    "skills": [<list of technical and soft skills>],
    "experience": [
        {{
            "company": "<company name>",
            "role": "<job title>",
            "duration": "<start - end>",
            "description": "<brief description>"
        }}
    ],
    "education": [
        {{
            "school": "<institution>",
            "degree": "<degree and field>"
        }}
    ]
}}

Only return the JSON. No markdown, no explanation."""

    try:
        response = litellm.completion(
            model=model,
            messages=[
                {"role": "system", "content": "Extract resume data. Respond with valid JSON only."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.1,
            max_tokens=2000,
            api_key=api_key,
        )

        raw = response.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
            if raw.endswith("```"):
                raw = raw[:-3]
            raw = raw.strip()

        return json.loads(raw)
    except Exception as e:
        logger.error(f"Resume parse failed: {e}")
        return {"skills": [], "experience": [], "education": [], "summary": resume_text[:200]}


def prepare_application(
    resume_text: str,
    job_title: str,
    job_description: str,
    company: str = "",
) -> dict:
    """
    Analyze resume vs JD, generate a tailored cover letter and resume suggestions.
    Called before auto-applying so the user can review AI recommendations.

    Returns:
        {
            "fit_score": int (0-100),
            "verdict": "strong_fit" | "moderate_fit" | "weak_fit",
            "strengths": [str],
            "gaps": [str],
            "resume_suggestions": [str],
            "cover_letter": str
        }
    """
    litellm = get_groq_client()
    if litellm is None:
        return _fallback_prepare("LLM unavailable")

    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        return _fallback_prepare("No API key")

    model = os.getenv("LLM_MODEL", "groq/llama-3.3-70b-versatile")

    prompt = f"""You are a senior career coach. Analyze this candidate's resume against the job posting, then produce a tailored application package.

RESUME:
{resume_text[:3000]}

JOB POSTING:
Title: {job_title}
Company: {company}
Description: {job_description[:3000]}

Respond in STRICT JSON format with these fields:
{{
    "fit_score": <integer 0-100>,
    "verdict": "<strong_fit | moderate_fit | weak_fit>",
    "strengths": ["<3-5 bullet points where the candidate excels for this role>"],
    "gaps": ["<list of skills/qualifications the candidate is missing>"],
    "resume_suggestions": ["<3-5 specific changes the candidate should make to their resume to better target this role>"],
    "cover_letter": "<a 150-200 word tailored cover letter for this specific role, professional tone, highlight matching experience>"
}}

Only return the JSON. No markdown, no explanation."""

    try:
        response = litellm.completion(
            model=model,
            messages=[
                {"role": "system", "content": "You are a career application specialist. Always respond with valid JSON only."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=2000,
            api_key=api_key,
        )

        raw = response.choices[0].message.content.strip()

        # Clean markdown fences if present
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[1] if "\n" in raw else raw[3:]
            if raw.endswith("```"):
                raw = raw[:-3]
            raw = raw.strip()

        result = json.loads(raw)
        return {
            "fit_score": int(result.get("fit_score", 0)),
            "verdict": result.get("verdict", "moderate_fit"),
            "strengths": result.get("strengths", []),
            "gaps": result.get("gaps", []),
            "resume_suggestions": result.get("resume_suggestions", []),
            "cover_letter": result.get("cover_letter", ""),
        }
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse prepare JSON: {e}")
        return _fallback_prepare("Parse error")
    except Exception as e:
        logger.error(f"Prepare application failed: {e}")
        return _fallback_prepare(str(e))


def _fallback_prepare(reason: str) -> dict:
    return {
        "fit_score": 0,
        "verdict": "unknown",
        "strengths": [],
        "gaps": [],
        "resume_suggestions": [],
        "cover_letter": "",
        "error": reason,
    }

