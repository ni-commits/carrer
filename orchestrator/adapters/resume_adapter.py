"""
Resume adapter — PDF text extraction using pdfplumber.
Pattern from anandanair/job-scraper's resume_parser.py.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


def extract_text_from_pdf(pdf_path: str) -> str:
    """
    Extract text from a PDF file using pdfplumber.
    Directly from anandanair/job-scraper's resume_parser.py pattern.
    """
    try:
        import pdfplumber
    except ImportError:
        logger.error("pdfplumber not installed. Run: pip install pdfplumber")
        return ""

    logger.info(f"Extracting text from PDF: {pdf_path}")
    text = ""

    try:
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"

                # Extract embedded hyperlinks (from anandanair's pattern)
                if page.hyperlinks:
                    for link in page.hyperlinks:
                        uri = link.get("uri")
                        if uri:
                            text += f"Link: {uri}\n"
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        return ""

    logger.info(f"Extracted {len(text)} characters from PDF")
    return text.strip()


def extract_text_from_bytes(pdf_bytes: bytes) -> str:
    """Extract text from PDF bytes (for uploaded files)."""
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(pdf_bytes)
        tmp_path = tmp.name

    try:
        text = extract_text_from_pdf(tmp_path)
    finally:
        os.unlink(tmp_path)

    return text
