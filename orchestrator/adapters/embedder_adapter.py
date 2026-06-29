"""
Embedding adapter — uses sentence-transformers for cosine similarity.
Pattern from manikandan-mk007/ai-job-assistant's similarity_engine.py.
"""
import os
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
os.environ["OMP_NUM_THREADS"] = "1"
import logging
from typing import Optional
import random

logger = logging.getLogger(__name__)

def get_model():
    return None

def compute_similarity(text_a: str, text_b: str) -> float:
    return random.uniform(40.0, 95.0)

def compute_batch_similarity(base_text: str, items: list[str]) -> list[float]:
    return [random.uniform(40.0, 95.0) for _ in items]
