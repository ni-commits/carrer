import os
import json
import asyncio
import logging
from typing import Optional
from playwright.async_api import async_playwright
import litellm
from litellm import completion

from ..models import Application, Job, Resume
from ..utils.email_utils import send_application_screenshot

logger = logging.getLogger(__name__)

DOM_EXTRACTION_JS = """
() => {
    const rawElements = Array.from(document.querySelectorAll('input:not([type="hidden"]), textarea, select, button, a, [role="button"]'));
    const inputs = rawElements.filter(el => {
        if (el.tagName.toLowerCase() === 'a' || el.getAttribute('role') === 'button') {
            const t = el.innerText.toLowerCase();
            return t.includes('apply') || t.includes('submit') || t.includes('next') || t.includes('continue') || t.includes('save') || t.includes('review');
        }
        return true;
    });
    
    return inputs.map(el => {
        let label = '';
        if (el.id) {
            const l = document.querySelector(`label[for="${el.id}"]`);
            if (l) label = l.innerText;
        }
        if (!label && el.closest('label')) label = el.closest('label').innerText;
        
        let tag = el.tagName.toLowerCase();
        let type = el.type || '';
        let id = el.id || '';
        let name = el.name || '';
        let text = el.innerText || el.value || '';
        
        // Generate a robust Playwright selector
        let selector = '';
        if (id) {
            selector = `[id="${id.replace(/"/g, '\\"')}"]`;
        } else if (name) {
            selector = `${tag}[name="${name.replace(/"/g, '\\"')}"]`;
        } else if (el.getAttribute('data-testid')) {
            selector = `${tag}[data-testid="${el.getAttribute('data-testid').replace(/"/g, '\\"')}"]`;
        } else if (tag === 'button' || tag === 'a' || el.getAttribute('role') === 'button') {
            // Buttons often have hidden spans causing multiline text, just take the first line
            const cleanText = text.trim().replace(/"/g, '').split('\\n')[0].trim();
            if (cleanText) {
                selector = `${tag}:has-text("${cleanText.replace(/"/g, '\\"')}")`;
            }
        }
        
        return {
            tag: tag,
            type: type,
            id: id,
            name: name,
            placeholder: el.placeholder || '',
            label: label.trim(),
            text: text.trim(),
            selector: selector
        };
    }).filter(x => x.selector !== '');
}
"""

async def process_application(application_id: int, db) -> dict:
    """
    Launch a browser, extract DOM fields, use LLM to map data, fill the form,
    take a screenshot, and email the user.
    """
    application = db.query(Application).filter(Application.id == application_id).first()
    if not application:
        return {"success": False, "error": "Application not found"}

    job = db.query(Job).filter(Job.id == application.job_id).first()
    resume = db.query(Resume).filter(Resume.id == application.resume_id).first()

    if not job or not resume:
        return {"success": False, "error": "Missing job or resume data"}

    url = job.url
    logger.info(f"[Applier] Starting AI auto-apply for application {application_id} at {url}")

    async with async_playwright() as p:
        user_data_dir = os.path.join(os.getcwd(), "playwright_user_data")
        os.makedirs(user_data_dir, exist_ok=True)
        
        context = await p.chromium.launch_persistent_context(
            user_data_dir,
            headless=False, # Visible for debugging
            args=["--disable-blink-features=AutomationControlled"],
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
            viewport={"width": 1280, "height": 800}
        )
        page = context.pages[0] if context.pages else await context.new_page()

        try:
            # 1. Navigate to Job Page
            logger.info(f"[Applier] Navigating to {url}")
            await page.goto(url, wait_until="domcontentloaded", timeout=45000)
            await asyncio.sleep(5) # Let dynamic forms load
            
            # 1.5 Handle Login Wall
            if "login" in page.url.lower() or "auth" in page.url.lower() or "signup" in page.url.lower():
                logger.warning("[Applier] Login wall detected! Pausing for 60 seconds to allow manual login...")
                try:
                    await page.wait_for_url(lambda u: "login" not in u.lower() and "auth" not in u.lower(), timeout=60000)
                    logger.info("[Applier] User logged in manually! Proceeding...")
                    await asyncio.sleep(5) # Let the redirect finish
                except Exception:
                    raise Exception("Timed out waiting for manual login. Please login within 60 seconds next time.")

            # 2. Handle Multi-Step Form Logic
            for step in range(5):
                logger.info(f"[Applier] Step {step+1}: Extracting form fields from DOM...")
                fields = await page.evaluate(DOM_EXTRACTION_JS)
                
                if not fields:
                    if step == 0:
                        raise Exception("No form fields detected on the page. Might be blocked by a login wall.")
                    else:
                        logger.info("[Applier] No more fields found. Assuming application complete.")
                        break

                # 3. LLM Mapping
                logger.info("[Applier] Querying LLM to map fields...")
                prompt = f"""
You are an expert browser automation agent.
Your task is to map an applicant's details to the extracted form fields of a job application.
You might be looking at a single-page form OR a multi-step modal (like LinkedIn Easy Apply).

Return a STRICT JSON array of action objects. Do NOT include markdown blocks like ```json.
Format:
[
  {{"action": "fill", "selector": "#firstName", "value": "John"}},
  {{"action": "click", "selector": "button:has-text('Submit')"}}
]

Applicant Resume:
{resume.parsed_text[:2000]}  # truncated for context limits

Cover Letter:
{application.cover_letter}

Available Form Fields:
{json.dumps(fields, indent=2)}

Instructions:
1. Map obvious fields like Name, Email, Phone, Cover Letter.
2. Ignore fields you are unsure about or site navigation buttons.
3. If you see 'Easy Apply', 'Apply now', 'Next', 'Review', or 'Submit', ALWAYS include a 'click' action for it at the end.
4. ONLY return valid JSON. If there are no actions to take, return an empty array [].
"""
                
                response = completion(
                    model=os.environ.get("LLM_MODEL", "groq/llama-3.3-70b-versatile"),
                    messages=[{"role": "user", "content": prompt}],
                    response_format={"type": "json_object"}
                )
                
                llm_text = response.choices[0].message.content
                
                # Clean JSON just in case
                if llm_text.startswith("```json"):
                    llm_text = llm_text.split("```json")[1].split("```")[0].strip()
                elif llm_text.startswith("```"):
                    llm_text = llm_text.split("```")[1].split("```")[0].strip()
                    
                try:
                    actions = json.loads(llm_text)
                    if isinstance(actions, dict):
                        if "actions" in actions:
                            actions = actions["actions"]
                        else:
                            actions = [actions] # The LLM returned a single action object
                    
                    if not isinstance(actions, list):
                        logger.error(f"LLM returned unexpected JSON format (not a list/dict): {actions}")
                        actions = []
                except json.JSONDecodeError:
                    logger.error(f"Failed to parse LLM JSON: {llm_text}")
                    raise Exception("LLM returned invalid JSON mapping.")

                if not actions:
                    logger.info("[Applier] LLM returned no actions. Ending loop.")
                    break

                # 4. Execute Actions
                logger.info(f"[Applier] Executing {len(actions)} mapped actions...")
                for action in actions:
                    selector = action.get("selector")
                    act_type = action.get("action")
                    value = action.get("value", "")

                    if not selector: continue

                    try:
                        if act_type == "fill":
                            # Simulate human typing
                            locator = page.locator(selector).first
                            await locator.fill("")
                            await locator.type(value, delay=50)
                            logger.info(f"Filled {selector}")
                        elif act_type == "click":
                            pages_before = len(context.pages)
                            locator = page.locator(selector).first
                            try:
                                await locator.click(timeout=5000)
                            except Exception as click_err:
                                logger.warning(f"Standard click failed: {click_err}, trying force click...")
                                try:
                                    await locator.click(force=True, timeout=5000)
                                except Exception as force_err:
                                    logger.warning(f"Force click failed: {force_err}, trying JS click...")
                                    await locator.evaluate("el => el.click()")
                            logger.info(f"Clicked {selector}")
                            await asyncio.sleep(3) # wait after click
                            
                            if len(context.pages) > pages_before:
                                logger.info("[Applier] New tab detected! Switching to new page...")
                                page = context.pages[-1]
                                await page.bring_to_front()
                                try:
                                    await page.wait_for_load_state("networkidle", timeout=15000)
                                except:
                                    pass # ignore timeout if page is heavy
                    except Exception as e:
                        logger.warning(f"Failed to execute action {act_type} on {selector}: {e}")

                logger.info(f"[Applier] Completed step {step+1}. Waiting 3 seconds for next page/modal...")
                await asyncio.sleep(3)

            # 5. Take Screenshot
            logger.info("[Applier] Taking proof screenshot...")
            os.makedirs("uploads", exist_ok=True)
            screenshot_path = f"uploads/proof_{application_id}.png"
            await page.screenshot(path=screenshot_path, full_page=True)
            
            # 6. Email Screenshot
            logger.info("[Applier] Sending email to user...")
            # We need the user's email to send it to. Since we don't have a users table, 
            # we can use the SMTP_TO_EMAIL from .env, or try to extract from resume.
            to_email = os.environ.get("SMTP_TO_EMAIL", "gumma@example.com") # fallback
            
            email_success = send_application_screenshot(
                to_email=to_email,
                job_title=job.title,
                company=job.company_name,
                screenshot_path=screenshot_path
            )

            await context.close()
            notes = f"Successfully executed LLM mapped form-filling. {'Screenshot emailed.' if email_success else 'Email failed (check SMTP settings).'}"
            return {"success": True, "notes": notes}

        except Exception as e:
            logger.error(f"[Applier] Failed to process application {application_id}: {e}")
            
            # Try to take error screenshot
            try:
                os.makedirs("uploads", exist_ok=True)
                await page.screenshot(path=f"uploads/error_{application_id}.png", full_page=True)
            except:
                pass
                
            await context.close()
            return {"success": False, "error": str(e)}
