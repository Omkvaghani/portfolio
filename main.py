"""FastAPI backend for Om Vaghani's 3D portfolio website.

Serves the static frontend (Three.js + GSAP) and exposes a small
contact-form endpoint. Designed to be lightweight so it can be deployed
on any modest host (a single uvicorn worker is enough).
"""

from __future__ import annotations

import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, EmailStr, Field

logger = logging.getLogger("portfolio")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
TEMPLATES_DIR = BASE_DIR / "templates"

app = FastAPI(title="Om Vaghani Portfolio", version="1.0.0")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


class ContactMessage(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    message: str = Field(..., min_length=1, max_length=2000)


@app.get("/", include_in_schema=False)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/healthz", include_in_schema=False)
async def healthz():
    return {"status": "ok"}


@app.post("/api/contact")
async def contact(payload: ContactMessage):
    """Accept a contact-form submission.

    For now the message is just logged. Wire this up to email / a database
    later by replacing the logger call below.
    """
    logger.info(
        "contact form: name=%s email=%s message=%s",
        payload.name,
        payload.email,
        payload.message,
    )
    return JSONResponse({"ok": True, "message": "Thanks! I'll get back to you soon."})


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
