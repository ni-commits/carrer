import os
import smtplib
import logging
from email.message import EmailMessage
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import mimetypes
import base64
import requests

logger = logging.getLogger(__name__)


def send_job_recommendation_email(
    to_email: str,
    job_title: str,
    company: str,
    job_url: str,
    fit_score: int,
    verdict: str,
    strengths: list[str],
    gaps: list[str],
    resume_suggestions: list[str],
    cover_letter: str,
) -> bool:
    """
    Sends a rich HTML email to the user with the job link, fit analysis,
    resume improvement suggestions, and AI-generated cover letter.
    Uses Resend API if RESEND_API_KEY is defined; otherwise falls back to SMTP.
    """
    resend_api_key = os.environ.get("RESEND_API_KEY", "").strip('"\'')
    
    # Verdict display helpers
    verdict_labels = {
        "strong_fit": ("Strong Fit", "#22c55e", "🟢"),
        "moderate_fit": ("Moderate Fit", "#eab308", "🟡"),
        "weak_fit": ("Weak Fit", "#ef4444", "🔴"),
    }
    verdict_label, verdict_color, verdict_emoji = verdict_labels.get(
        verdict, ("Unknown", "#8B949E", "⚪")
    )

    # Build list HTML helpers
    def _bullet_list(items: list[str], color: str) -> str:
        if not items:
            return '<li style="color:#8B949E;font-style:italic;">None identified</li>'
        return "".join(
            f'<li style="padding:4px 0;color:#C9D1D9;">'
            f'<span style="color:{color};font-weight:bold;">•</span> {item}</li>'
            for item in items
        )

    html_body = f"""
    <html>
    <body style="margin:0;padding:0;background-color:#0D1117;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
      <div style="max-width:640px;margin:0 auto;padding:32px 24px;">

        <!-- Header -->
        <div style="text-align:center;padding-bottom:24px;border-bottom:1px solid #21262D;">
          <h1 style="color:#F0F0F0;font-size:22px;margin:0 0 4px;">Career Nexus</h1>
          <p style="color:#8B949E;font-size:13px;margin:0;">Job Recommendation for You</p>
        </div>

        <!-- Job Card -->
        <div style="background:#161B22;border:1px solid #30363D;border-radius:12px;padding:24px;margin:24px 0;">
          <h2 style="color:#F0F0F0;font-size:20px;margin:0 0 4px;">{job_title}</h2>
          <p style="color:#8B949E;font-size:14px;margin:0 0 16px;">{company}</p>

          <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
            <span style="background:{verdict_color}20;color:{verdict_color};padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">
              {verdict_emoji} {verdict_label}
            </span>
            <span style="color:#F0F0F0;font-size:24px;font-weight:700;">{fit_score}<span style="color:#8B949E;font-size:14px;font-weight:400;">/100</span></span>
          </div>

          <a href="{job_url}" style="display:inline-block;background:linear-gradient(135deg,#D4A853,#C4943D);color:#0F1419;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
            🔗 View Job &amp; Apply
          </a>
        </div>

        <!-- Strengths -->
        <div style="background:#161B22;border:1px solid #30363D;border-radius:12px;padding:20px;margin-bottom:16px;">
          <h3 style="color:#3FB950;font-size:15px;margin:0 0 12px;">✅ Your Strengths</h3>
          <ul style="list-style:none;padding:0;margin:0;">
            {_bullet_list(strengths, "#3FB950")}
          </ul>
        </div>

        <!-- Gaps -->
        <div style="background:#161B22;border:1px solid #30363D;border-radius:12px;padding:20px;margin-bottom:16px;">
          <h3 style="color:#F85149;font-size:15px;margin:0 0 12px;">⚠️ Gaps to Address</h3>
          <ul style="list-style:none;padding:0;margin:0;">
            {_bullet_list(gaps, "#F85149")}
          </ul>
        </div>

        <!-- Resume Suggestions -->
        <div style="background:#161B22;border:1px solid #30363D;border-radius:12px;padding:20px;margin-bottom:16px;">
          <h3 style="color:#7CBAF7;font-size:15px;margin:0 0 12px;">📝 Suggested Resume Changes</h3>
          <ul style="list-style:none;padding:0;margin:0;">
            {_bullet_list(resume_suggestions, "#7CBAF7")}
          </ul>
        </div>

        <!-- Cover Letter -->
        <div style="background:#161B22;border:1px solid #30363D;border-radius:12px;padding:20px;margin-bottom:24px;">
          <h3 style="color:#D4A853;font-size:15px;margin:0 0 12px;">📄 AI-Generated Cover Letter</h3>
          <p style="color:#C9D1D9;font-size:13px;line-height:1.7;white-space:pre-wrap;margin:0;">{cover_letter}</p>
        </div>

        <!-- Footer -->
        <div style="text-align:center;padding-top:24px;border-top:1px solid #21262D;">
          <p style="color:#8B949E;font-size:12px;margin:0;">
            Sent by Career Nexus · AI-Powered Job Search Assistant
          </p>
        </div>
      </div>
    </body>
    </html>
    """

    plain_text = (
        f"Job Recommendation: {job_title} at {company}\n"
        f"Fit Score: {fit_score}/100 ({verdict_label})\n"
        f"Apply here: {job_url}\n\n"
        f"Strengths:\n" + "\n".join(f"  • {s}" for s in strengths) + "\n\n"
        f"Gaps:\n" + "\n".join(f"  • {g}" for g in gaps) + "\n\n"
        f"Resume Suggestions:\n" + "\n".join(f"  • {s}" for s in resume_suggestions) + "\n\n"
        f"Cover Letter:\n{cover_letter}\n"
    )

    subject = f"🎯 Job Match: {job_title} at {company} (Score: {fit_score}/100)"

    if resend_api_key:
        try:
            res = requests.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {resend_api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "from": "Career Nexus <onboarding@resend.dev>",
                    "to": to_email,
                    "subject": subject,
                    "html": html_body
                }
            )
            if res.status_code in [200, 201]:
                logger.info(f"Successfully sent Resend email for '{job_title}' to {to_email}")
                return True
            else:
                logger.error(f"Resend email failed: {res.status_code} - {res.text}")
        except Exception as e:
            logger.error(f"Failed to send email via Resend: {e}")

    # Fallback to SMTP
    smtp_server = os.environ.get("SMTP_SERVER", "").strip('"\'')
    smtp_port = str(os.environ.get("SMTP_PORT", 587)).strip('"\'')
    smtp_user = os.environ.get("SMTP_USERNAME", "").strip('"\'')
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip('"\'')
    from_email = os.environ.get("SMTP_FROM_EMAIL", smtp_user).strip('"\'')

    if not all([smtp_server, smtp_user, smtp_pass, to_email]):
        logger.warning("Email not sent: Missing SMTP credentials in .env or missing to_email.")
        return False

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = from_email
        msg["To"] = to_email

        msg.attach(MIMEText(plain_text, "plain"))
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(smtp_server, int(smtp_port)) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)

        logger.info(f"Successfully emailed job recommendation for '{job_title}' to {to_email}")
        return True

    except Exception as e:
        logger.error(f"Failed to send job recommendation email: {e}")
        return False


def send_application_screenshot(to_email: str, job_title: str, company: str, screenshot_path: str) -> bool:
    """
    Sends an email to the user with the application success screenshot attached.
    Uses Resend API if RESEND_API_KEY is defined; otherwise falls back to SMTP.
    """
    resend_api_key = os.environ.get("RESEND_API_KEY", "").strip('"\'')
    subject = f"Success! Application Submitted: {job_title} at {company}"
    body_text = (
        f"Hello,\n\n"
        f"Your AI bot has successfully submitted your application for the {job_title} position at {company}.\n\n"
        f"I have attached a screenshot of the final confirmation screen as proof.\n\n"
        f"Good luck!\n- Career Nexus Auto-Applier"
    )

    if resend_api_key:
        try:
            attachments = []
            if os.path.exists(screenshot_path):
                with open(screenshot_path, "rb") as f:
                    b64_content = base64.b64encode(f.read()).decode("utf-8")
                attachments.append({
                    "filename": os.path.basename(screenshot_path),
                    "content": b64_content
                })

            res = requests.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {resend_api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "from": "Career Nexus <onboarding@resend.dev>",
                    "to": to_email,
                    "subject": subject,
                    "text": body_text,
                    "attachments": attachments
                }
            )
            if res.status_code in [200, 201]:
                logger.info(f"Successfully sent Resend screenshot email to {to_email}")
                return True
            else:
                logger.error(f"Resend screenshot email failed: {res.status_code} - {res.text}")
        except Exception as e:
            logger.error(f"Failed to send screenshot email via Resend: {e}")

    # Fallback to SMTP
    smtp_server = os.environ.get("SMTP_SERVER", "").strip('"\'')
    smtp_port = str(os.environ.get("SMTP_PORT", 587)).strip('"\'')
    smtp_user = os.environ.get("SMTP_USERNAME", "").strip('"\'')
    smtp_pass = os.environ.get("SMTP_PASSWORD", "").strip('"\'')
    from_email = os.environ.get("SMTP_FROM_EMAIL", smtp_user).strip('"\'')

    if not all([smtp_server, smtp_user, smtp_pass, to_email]):
        logger.warning("Email not sent: Missing SMTP credentials in .env or missing to_email.")
        return False

    try:
        msg = EmailMessage()
        msg['Subject'] = subject
        msg['From'] = from_email
        msg['To'] = to_email
        msg.set_content(body_text)

        if os.path.exists(screenshot_path):
            ctype, encoding = mimetypes.guess_type(screenshot_path)
            if ctype is None or encoding is not None:
                ctype = 'application/octet-stream'
            maintype, subtype = ctype.split('/', 1)
            
            with open(screenshot_path, 'rb') as f:
                img_data = f.read()
            
            msg.add_attachment(
                img_data, 
                maintype=maintype, 
                subtype=subtype, 
                filename=os.path.basename(screenshot_path)
            )

        with smtplib.SMTP(smtp_server, int(smtp_port)) as server:
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
            
        logger.info(f"Successfully emailed application screenshot to {to_email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False
