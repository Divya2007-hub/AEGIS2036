# API and event contract

Local origin is `http://127.0.0.1:8000`. Swagger UI is at `/docs` and the OpenAPI document is at `/openapi.json`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health and whether a live key is configured |
| GET | `/api/demos` | IDs, titles and text for the three built-in scenarios |
| POST | `/api/simulations/stream` | Start an analysis and receive named SSE frames |
| GET | `/api/simulations` | Up to 100 most recent run summaries |
| GET | `/api/simulations/{id}` | Full stored analysis and approval states |
| PATCH | `/api/simulations/{id}/actions/{index}` | Store `{"status":"approved"}`, `pending` or `rejected`; returns updated run |

## Start a simulation

```powershell
'{"mode":"demo","demo_id":"water"}' | curl.exe -N --json '@-' 'http://127.0.0.1:8000/api/simulations/stream'
```

Live input is `{"mode":"live","scenario":"A city plans to replace half of its bus fleet."}`. Scenario text must contain 12 to 4,000 characters. Demo IDs are `water`, `supplier`, and `fleet`. HTTP 422 denotes invalid input and HTTP 503 denotes missing live credentials. A missing run or action index returns HTTP 404.

## SSE

The POST returns `text/event-stream`. Consume it with Fetch and a stream reader. A native browser EventSource makes GET requests.

- `stage` includes a role and `running` or `complete`. Completed events include the validated agent output.
- Comment frames keep the connection active while waiting for Gemini.
- `result` is emitted after successful storage. It contains the run ID, UTC creation time, scenario, title, mode, stage outputs and one approval state per action.
- `failure` contains a diagnostic message. Runs that fail validation or provider requests are excluded from history.

Each live stage has a 35-second hard timeout. A run makes one initial call per stage in sequence. Transient Gemini server errors can trigger two retries within the stage timeout. The service validates categories, ordinal ratings, graph references, the nine case-year pairs, and strategy and critique structure. Live provider failures require an explicit retry or an explicit switch to demo.
