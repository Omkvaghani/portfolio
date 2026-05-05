# Om Vaghani — 3D Portfolio

A dark-themed, 3D interactive portfolio built with **FastAPI** (Python),
**Three.js**, and **GSAP**. The frontend uses WebGL on the user's GPU so the
backend stays small and the site runs smoothly on low-end devices.

## Stack

| Layer    | Tech                                |
|----------|-------------------------------------|
| Backend  | FastAPI + Uvicorn (Python 3.10+)    |
| Frontend | HTML / CSS / vanilla ES modules     |
| 3D       | Three.js (loaded from CDN)          |
| Scroll   | GSAP + ScrollTrigger (loaded from CDN) |
| Fonts    | Space Grotesk + JetBrains Mono      |

## Project layout

```
portfolio/
├── main.py              # FastAPI app — serves the page + /api/contact
├── requirements.txt
├── templates/
│   └── index.html       # Single-page layout (Hero → Contact)
└── static/
    ├── css/styles.css
    └── js/
        ├── main.js      # Entry-point
        ├── scenes.js    # Three.js scenes (hero, about, skills, bg)
        ├── animations.js# GSAP scroll-triggered animations
        └── utils.js     # Device-tier + visibility helpers
```

## Local development

```bash
# 1. Create and activate a virtualenv (Python 3.10+).
python3 -m venv .venv
source .venv/bin/activate

# 2. Install dependencies.
pip install -r requirements.txt

# 3. Run the dev server.
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Then open <http://localhost:8000>.

## Performance notes

The site is designed to stay smooth on modest hardware:

- Three.js scenes run only when their canvas is in (or near) the viewport
  via `IntersectionObserver`-based gating.
- Particle and segment counts scale by device tier (`low` / `medium` /
  `high`) using a heuristic based on `navigator.deviceMemory`,
  `hardwareConcurrency`, screen width and `Save-Data`.
- `devicePixelRatio` is capped per tier (1× / 1.5× / 2×).
- Animations honour `prefers-reduced-motion`.
- The background "starfield" is a plain 2D canvas (no WebGL) capped at
  ~30 fps.

## Deployment

The app is a single `main:app` ASGI module — deploy it on any host that
supports a Python ASGI server (Fly.io, Render, Railway, a small VPS,
etc.). Example with Uvicorn:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 1
```

Static assets are served by FastAPI directly from `/static`. For higher
traffic, put a CDN (Cloudflare, etc.) in front.

## API

| Method | Path           | Description                              |
|--------|----------------|------------------------------------------|
| GET    | `/`            | Renders the portfolio page.              |
| GET    | `/healthz`     | Liveness check (`{"status": "ok"}`).     |
| POST   | `/api/contact` | Accepts `{name, email, message}` JSON.   |

The contact endpoint currently logs the submission. To wire it to email
or a database, edit `main.py::contact`.
