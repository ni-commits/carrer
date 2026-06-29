import sys
import subprocess

try:
    from fpdf import FPDF
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "fpdf2", "requests"])
    from fpdf import FPDF

import requests
import time

def main():
    # 1. Generate PDF
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("helvetica", size=12)
    pdf.cell(200, 10, text="John Doe - Senior Software Engineer", new_x="LMARGIN", new_y="NEXT", align='C')
    pdf.cell(200, 10, text="Skills: Python, React, TypeScript, FastAPI, Node.js, SQL, Machine Learning", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(200, 10, text="Experience: 5 years building scalable web applications.", new_x="LMARGIN", new_y="NEXT")
    pdf_path = "dummy_resume.pdf"
    pdf.output(pdf_path)

    print("Created dummy resume PDF.")

    url_base = "http://127.0.0.1:8000/api"

    # 2. Upload Resume
    print("\n[1] Uploading resume...")
    try:
        with open(pdf_path, "rb") as f:
            files = {"file": ("dummy_resume.pdf", f, "application/pdf")}
            res = requests.post(f"{url_base}/resume/upload", files=files)
            print("Upload Status:", res.status_code)
            print("Upload Response:", res.json())
            resume_id = res.json().get("id", 1)
    except Exception as e:
        print("Upload failed:", e)
        return

    # 3. Search Jobs
    search_query = sys.argv[1] if len(sys.argv) > 1 else "SDE"
    print(f"\n[2] Searching jobs for '{search_query}'...")
    search_payload = {
        "query": search_query,
        "location": "Remote",
        "results_wanted": 2,
        "sites": ["linkedin", "indeed"]
    }
    try:
        res = requests.post(f"{url_base}/search", json=search_payload)
        print("Search Status:", res.status_code)
        print("Search Response:", res.json())
    except Exception as e:
        print("Search failed:", e)

    # 4. Match (Autoplay)
    print("\n[3] Matching jobs to resume (Autoplay)...")
    match_payload = {
        "resume_id": resume_id
    }
    try:
        res = requests.post(f"{url_base}/match", json=match_payload)
        print("Match Status:", res.status_code)
        print("Match Response:", res.json())
    except Exception as e:
        print("Match failed:", e)

if __name__ == "__main__":
    main()
