# AEGIS 2036

**Autonomous AI Decision Stress-Testing and Crisis Prevention Engine**

Predict the consequences before they become crises.

BUILD 2036 · Hack2skill and TiE Global Summit 2026 · Frontier 01 — Applied AI & Agentic Intelligence

AEGIS maps how decisions can affect people and systems, compares three exploratory futures across three time horizons, challenges its assumptions, and records human decisions on proposed interventions. The built-in examples use illustrative assumptions and ordinal ratings.

## Start on Windows PowerShell

Install Python 3.12 and Node.js 22.12+ or Node.js 24. Open two PowerShell windows.

**Terminal 1 — API**

```powershell
Set-Location 'F:\AEGIS2036\backend'
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Copy the example file only on first setup. For live AI, set `GEMINI_API_KEY` in `backend/.env` and restart the API. Optionally set `GEMINI_MODEL` to a text model enabled for the key. The default is `gemini-3.5-flash-lite`. [Gemini GenerateContent API](https://ai.google.dev/api/generate-content)

**Terminal 2 — web app**

```powershell
Set-Location 'F:\AEGIS2036\frontend'
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --strictPort
```

While Vite is running, open [the local app](http://127.0.0.1:5173). Choose **Launch Demo** to run the water scenario immediately. Choose **New simulation** and select **Offline demo** to try the supplier and electric fleet cases. The API must be running in both modes.

| Variable | Location | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Backend | Required for Live AI |
| `GEMINI_MODEL` | Backend | Optional Gemini model override |
| `AEGIS_DB` | Backend | SQLite file path, defaults to `backend/history.sqlite3` |
| `CORS_ORIGINS` | Backend | Exact comma-separated frontend origins |
| `VITE_API_URL` | Frontend build | Required on Vercel, set to the Render origin without `/api`. Vite proxies local development when blank |

## Verify

```powershell
Set-Location 'F:\AEGIS2036\backend'
.\.venv\Scripts\python.exe -m unittest -v
Set-Location 'F:\AEGIS2036\frontend'
node --test model.test.js
npm.cmd run build
Invoke-RestMethod 'http://127.0.0.1:8000/api/health'
```

## Deploy on Render and Vercel

From PowerShell, place the source in a Git repository that your Render and Vercel accounts can import. Replace the sample remote before running the push. The Git ignore rules exclude secrets, dependencies, builds and local databases.

```powershell
Set-Location 'F:\AEGIS2036'
git init -b main
git add .
git commit -m 'Build AEGIS 2036'
git remote add origin 'https://github.com/YOUR-ACCOUNT/YOUR-REPO.git'
git push -u origin main
```

1. In Render, choose **New → Blueprint**, connect the repository, and apply the root `render.yaml`. It provisions a free instance with temporary SQLite storage. Run history may reset when Render restarts or redeploys the service. Set `GEMINI_API_KEY` on Render only if you want Live AI. Copy the backend HTTPS origin. [Render Blueprint reference](https://render.com/docs/blueprint-spec)
2. In Vercel, import the same repository, set **Root Directory** to `frontend`, use the Vite preset, and set `VITE_API_URL` to the Render origin before deployment. The SPA rewrite handles direct navigation to application routes. [Vercel Vite deployment guide](https://vercel.com/docs/frameworks/frontend/vite)
3. In Render, update `CORS_ORIGINS` to include the exact Vercel HTTPS origin. Add specific preview origins only when needed. Once Render finishes restarting, open Vercel, launch the offline demo, approve an action, and reopen it from history.

```powershell
$AegisApi = 'https://YOUR-SERVICE.onrender.com'
Invoke-RestMethod "$AegisApi/api/health"
Invoke-RestMethod "$AegisApi/api/demos"
```

## Architecture

```mermaid
flowchart LR
    User[Decision owner] --> UI[Vite and React command centre]
    UI -->|POST and SSE| API[FastAPI orchestrator]
    API --> Mode{Selected analysis mode}
    Mode -->|Live| Gemini[Gemini JSON transport]
    Mode -->|Offline demo| Fixtures[Illustrative fixtures]
    Gemini --> Context
    Fixtures --> Context
    Context --> Risk
    Risk --> Simulation
    Simulation --> Critic
    Critic --> Revision[Single Simulation revision]
    Revision --> Strategy
    Strategy -->|Validated result| Store[(SQLite)]
    Store -->|History and human review| UI
    UI -->|Risk inputs and sliders| Model[Deterministic stress index]
```

- [API and event contract](docs/API.md)
- [Problem, innovation, impact, business model and scalability](docs/SUBMISSION.md)
- [60-second pitch and three-minute walkthrough](docs/DEMO.md)

## Prototype limits

Live analysis sends scenario text to Gemini. A configured key is needed to validate the real provider path. History and action updates are shared on a deployment, and approval records a review state only. Use non-sensitive scenarios on shared demo instances. Slider settings are session-local, and reports include the settings active at download. The ordinal index is an assumption-driven comparison, with no estimated probabilities or predictive calibration.
