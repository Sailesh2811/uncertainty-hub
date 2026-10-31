# Backend API

FastAPI service for lesson content, simulation, code execution, learning records, assessments, contests, tutor, and optional hardware jobs. The app entry point and router registration are in `app/main.py`; the API is mounted under `/api`.

## Local run

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Configure the required Supabase values in .env
uvicorn app.main:app --reload
```

The API is at `http://localhost:8000`; OpenAPI/Swagger UI is at `/docs`.

Required environment:

| Variable                          | Purpose                                                                                 |
|-----------------------------------|-----------------------------------------------------------------------------------------|
| `SUPABASE_URL`                    | Supabase project URL                                                                    |
| `SUPABASE_ANON_KEY`               | Project public key used with the caller's bearer token                                  |
| `SUPABASE_SERVICE_KEY`            | Service-role key for the few server-only writes; legacy `SUPABASE_KEY` is also accepted |

The frontend also needs its Supabase URL and public/anon key at build time for auth. Never put a service-role key in frontend configuration.

## Route groups

The current route inventory is defined by decorators in `app/routes/` and registered in `app/main.py`. All paths below include `/api`.

| Area | Main routes | Purpose |
|---|---|---|
| Lessons | `GET /lessons/`, `/lessons/access`, `/lessons/{id}` | List, access, and lesson content |
| Simulation | `GET /simulate/{topic}`, `POST /simulate/custom` | Prebuilt and submitted circuits |
| Compiler | `POST /execute` | Execute bounded Python jobs |
| Progress | `/progress`, `/progress/explored`, `/quiz`, `/quiz/submit` | Lesson completion and quiz history |
| Projects | `/projects/progress`, `/projects/{slug}/progress` | Project progress storage |
| Saved work | `/code/*`, `/circuits*` | Snippets and circuits |
| Dashboard | `/activity*`, `/stats`, `/bookmarks*`, `/achievements*`, `/credits*`, `/certificate` | Activity, derived stats, engagement, awards |
| Review | `/review/today`, `/review/answer` | Spaced retrieval queue and grading |
| Assessment | `/assessment/*`, `/contests/*` | Practice attempts and server-managed contests |
| Integrations | `/tutor*`, `/devices`, `/hardware/*` | Tutor, device information, optional IBM jobs |
| Admin | `/admin/*` | Protected administration endpoints |

The notebook uses Supabase directly from the browser under row-level security for sync and sharing; its regular note operations are not FastAPI routes.

Authenticated handlers derive the caller from the access token. Most database calls use a PostgREST client carrying that caller's token, so RLS applies. A narrow set of server-owned writes use the service-role client; see `app/db.py` and the route comments.

Lesson completion is not a generic client-set flag: standard lessons complete after a passing quiz score (70%); research lessons use the read-to-end path, which only accepts research lesson ids.

## Database

Use the migration runner from the repository root. It records migration checksums and refuses changed applied migrations:

```powershell
npm run db:status
npm run db:migrate
```

See [`../supabase/README.md`](../supabase/README.md) for credentials, test database setup, and reset warnings. Do not apply the old files in `supabase/legacy/`.

## Compiler execution and limits

`/api/execute` executes user code in subprocess workers. The worker pool starts on demand. Settings include `EXECUTOR_POOL_SIZE`, `EXECUTOR_THREADS`, `EXECUTE_RATE_LIMIT`, `EXECUTE_RATE_WINDOW`, `EXECUTE_MAX_CONCURRENT`, `EXECUTOR_MEMORY_MB`, `EXECUTOR_CPU_SECONDS`, `EXECUTOR_FSIZE_MB`, and `EXECUTOR_LIMITS_REQUIRED`. Defaults and semantics are documented in `app/services/worker_pool.py`, `app/services/limits.py`, `app/routes/execute.py`, and the container configuration.

Important operational boundaries:

- Resource limits rely on POSIX `setrlimit`; local Windows does not enforce the same limits. Production should use the Linux container and confirm the worker logs show limits applied.
- Rate limits are in-process. More replicas multiply the effective allowance unless the limiter is moved to shared storage.
- The container deliberately starts one Uvicorn worker because pool and rate limits are process-local.
- `CORS_ALLOW_ORIGINS` must list the production frontend origin(s); the development defaults are localhost only.
- The worker pool and numerical libraries consume significant memory. Size pool count and container memory together.

## Running cost

What the API costs to run is mostly decided by three things: how many replicas run, how much each one holds in memory, and how many requests reach it at all. Each has a knob here.

- **One guard on every route.** `app/services/guard.py` is a per-address token bucket (`API_RATE_LIMIT`, default 600 a minute) and a request body cap (`API_MAX_BODY_BYTES`, default 1 MB) in front of the whole `/api` surface, so a route added later is bounded the day it lands. The expensive routes keep their own per-account limiters on top (`/api/execute`, `/api/simulate`, `/api/tutor`).
- **Browser caching is declared, not assumed.** `app/services/http_cache.py` stamps `Cache-Control` on the answers that may be reused (server status, price list, device calibration, the lesson list, and five minutes of private caching on one lesson) and `no-store` on everything personal. A reader paging through a chapter no longer re-requests its lesson each time.
- **Executor workers are stopped when idle.** They start on the first run and stop after `EXECUTOR_IDLE_SECONDS` (default 900) without one, so a quiet replica holds no numerics in memory. The next run pays the interpreter start-up again.
- **Uvicorn is bounded** (Dockerfile CMD): `--limit-concurrency` answers 503 past a hundred open requests instead of slowing down and inviting another replica, keep-alive is 5 s, and access logging is off unless `ACCESS_LOG=1`, since the platform bills log ingestion per GB.

Platform settings that are not in this repository but decide the bill (Azure Container Apps, `qaulium-api`):

- **Scale** to zero when nobody is using it (min replicas 0) if a cold start of a few seconds is acceptable, else min 1; max 2. With more than one replica every in-process limit above is per replica. Use an HTTP scale rule of about 50 concurrent requests per replica, well under `--limit-concurrency`.
- **Proxy hops**: the site reaches the API through the Static Web App's linked backend, so a request carries the reader's address and then the proxy's in `X-Forwarded-For` before the Container Apps ingress sees it. Set `API_TRUSTED_PROXY_HOPS=2` there and check the one `guard: first request carried N X-Forwarded-For entries` line the API logs after a deploy: the key it names must be a reader's address, not the proxy's, or every reader shares one bucket. Without a scale rule Container Apps defaults to 10 concurrent requests per replica and max 10 replicas, which is why the rule above is set by hand.
- **Size** 1 vCPU and 2 GiB covers the API plus two warm executor workers (`EXECUTOR_POOL_SIZE=2`, `EXECUTOR_MEMORY_MB=2048` is the per-worker address-space cap, not resident memory). 0.5 vCPU and 1 GiB is enough with the pool at 1 and the idle reaper on.
- **Logs**: with access logging off, keep the Log Analytics retention at the minimum and route only stderr.
- **Supabase** does the per-user reads and the notebook's writes directly from the browser, so the API is not on that path; the free tier's limits, not this container, are what to watch there.

## Optional services

IBM hardware endpoints are enabled only when `IBM_QUANTUM_TOKEN` and `IBM_SERVICE_CRN` are configured. Current job limits are defined in `app/services/hardware.py`, including qubit count, circuit depth, shots, and monthly quota. Tutor endpoints similarly depend on the model provider configuration in `app/services/tutor.py`.

## Tests and CI

```powershell
python -m pytest -q
```

GitHub Actions installs backend requirements, imports `app.main`, and runs pytest on Linux. Linux is important for tests that exercise POSIX worker limits. Database behavior tests are separate under `../supabase/tests/`.
