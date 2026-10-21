# Scalability plan

Status: planned, not started (written 2026-10-21). Pick this up once the
current feature work is merged.

## Where we are

The frontend (Azure Static Web Apps) and the database (Supabase Postgres) are
already shared and scale on their own. The API is the bottleneck: it was
built for **one process on one replica**, and several of its guarantees only
hold under that assumption.

- One uvicorn worker per container (`backend/Dockerfile:42`, `--workers 1`,
  commented as load-bearing).
- Hosted on Azure Container Apps (`qaulium-api`). Replica count, CPU/memory
  and scale rules live only in the Azure portal, not in the repo.
- No Redis or other shared store; Postgres is the only shared state.
- No health endpoint: `GET /` (`main.py:116`) checks nothing.

**The rule today: do not raise max replicas above 1** until Phase 1 is done.
Adding a replica silently multiplies every limit below.

## Problems, by severity

### 1. Limits live in process memory

| State | Where | Default | With N replicas |
|---|---|---|---|
| Code-run token bucket | `routes/execute.py:28-32` | 30 / min per user | N x 30 |
| Code-run concurrency | `routes/execute.py:30,33` | 2 in flight per user | N x 2 |
| Simulate bucket + concurrency | `routes/simulate.py:55-62` | 120 / min, 4 in flight | N x |
| Tutor hourly bucket | `routes/tutor.py:44-46` | 40 / hour per user | N x 40 |
| Tutor daily caps | `routes/tutor.py:51-62` (`_daily` dict) | 150 per user, 3000 site | N x, and **reset on every deploy** (every push to main) |
| Suspension set | `services/suspension.py` | refresh every 60 s, fails open | admin action reaches one replica only; a cold replica starts with an empty set |
| Devices calibration cache | `routes/devices.py:28-117` | 6 h | each replica fetches IBM; no lock, so a stampede on expiry |
| Lab cookie fallback secret | `services/lab_access.py:38` | random per process | a pass from one replica fails on another unless `LAB_COOKIE_SECRET` is set |

The tutor site cap is the one that protects the Anthropic bill, so it matters
most.

Also: anonymous `/simulate` callers are keyed by `request.client.host`, and
uvicorn runs without `--proxy-headers`, so behind the ACA ingress every
anonymous user probably shares one bucket.

### 2. Code execution is the real capacity ceiling

- `EXECUTOR_POOL_SIZE` = 2 subprocesses per replica
  (`services/worker_pool.py:136`), about 100 MB resident each, 2 GB memory cap
  each.
- The wait queue is an unbounded `asyncio.Queue` with no timeout, so under
  load users wait for a long time and never get a clean "busy" response.
- Contest precheck and contest grading share the same pool.

### 3. Blocking work in the request path

- `get_authenticated_user` is called synchronously inside async routes
  (`execute.py:122`, `contests.py:451`, `simulate.py:86`). On a JWKS cache
  miss (every 600 s) PyJWKClient does a sync HTTP fetch of up to 10 s, which
  freezes the event loop for everyone.
- All PostgREST calls are sync and share Starlette's threadpool (default 40
  threads) with slow IBM calls. Slow IBM responses can starve database work.
- Clients rebuilt per request:
  - `tutor.py:186`: a new `AsyncAnthropic()` on every message.
  - `approach.py:68`: a new `httpx.AsyncClient` on every check.
  - `devices.py:82`: a new `httpx.Client` on every fetch.
  - `hardware.py:89-95`: `QiskitRuntimeService` on every submit, refresh and
    cancel, which means an auth round trip each time.
- `entitlements.load` makes 3 PostgREST calls per gated request, uncached.

### 4. Heavy work done on read

- `GET /review/today` (`routes/review.py:57-118`): seeds missing rows, loads
  the whole queue unbounded, and makes 4+ queries on every open of the dialog.
- `GET /hardware/jobs`: refreshes every open job from IBM on each 15 s poll,
  one job after another, in the threadpool.
- `GET /contests/{slug}/leaderboard`: for a closed public contest, every read
  grades abandoned attempts (executor runs) and upserts payouts. Two replicas
  would do that grading twice.
- `POST /admin/contests/{id}/release`: grades a whole contest inside one HTTP
  request, which can run past the ingress timeout.

### 5. No HTTP caching

- No API JSON route sets `Cache-Control` or `ETag`, including public
  catalogue data (`/lessons`, `/lessons/access`, `/devices`, `/billing`).
- Lab assets are served through Python (`routes/labs.py:79-96`) with
  `private, max-age=...`, so no CDN can hold them. They are also gzipped in
  Python on every request (`GZipMiddleware`).

### 6. Operational gaps

- No `/healthz` endpoint, and no liveness or readiness probe config.
- Infrastructure is not in code: no Bicep or containerapp YAML.
- `frontend/vercel.json` still rewrites `/api` to a Railway backend, and
  `limits.py` says production is Railway. It is not clear which backend is
  authoritative.
- Sentry tracing sample rate defaults to 0, so there is no latency data to
  judge any of this by.

## Plan

### Phase 0: measure first (half a day)

- [ ] Set `SENTRY_TRACES_SAMPLE_RATE` to something like 0.1 in production.
- [ ] Add `/healthz` that checks a Supabase round trip and that the executor
      pool can accept work. Wire it to ACA liveness and readiness probes.
- [ ] Decide on one backend host and delete the other: Railway rewrite in
      `vercel.json`, docstring in `limits.py`.
- [ ] Write a simple load test (k6 or locust) for `/execute`, `/simulate`,
      `/lessons/:id` and `/review/today`, and record a baseline on one
      replica.

### Phase 1: make replicas safe (the main change)

Move every counter into Postgres. It is already shared by every replica, so
no new infrastructure is needed. Redis is only worth adding if traffic grows
far beyond this.

- [ ] Migration `0019_shared_limits.sql`:
  - A `rate_counters` table: `(key text, window_start timestamptz, count int)`,
    primary key `(key, window_start)`. No policies; service_role only.
  - A `hit_limit(key, window_seconds, max)` function that does an atomic
    `INSERT ... ON CONFLICT DO UPDATE SET count = count + 1 RETURNING count`
    and returns whether the call is allowed.
  - Prune old windows: delete expired rows inside the function, or run
    `pg_cron` if it is available.
  - Schema tests in `supabase/tests/`; run `run.sh` before anything goes
    live.
- [ ] Swap `services/rate_limit.py` `RateLimiter` onto `hit_limit`, keeping
      the same interface so the routes do not change. Fail open with a log
      line if Postgres is unreachable, matching current behaviour.
- [ ] Tutor daily caps (user and site) move to the same function, with day
      windows. This also fixes the reset on deploy.
- [ ] Per-user concurrency (2 code runs, 4 simulates): keep this in process
      for now. With sticky routing it stays close enough, and across replicas
      the shared rate limit is what bounds abuse. Revisit if it matters.
- [ ] Suspension: on a cold replica, block startup (readiness probe) until
      the first refresh has finished, so a new replica never serves with an
      empty set.
- [ ] Devices cache: put a lock around the refresh so one request fetches
      and the others wait. Optionally store the snapshot in a table so every
      replica serves the same calibration.
- [ ] Require `LAB_COOKIE_SECRET` in production: fail at startup instead of
      falling back to a random secret per process.
- [ ] Add `--proxy-headers --forwarded-allow-ips='*'` (or the ACA ingress
      range) to uvicorn so per-IP keys mean something.
- [ ] Update CLAUDE.md and the Dockerfile comment: `--workers 1` stays (one
      executor pool per container), but replicas are now safe.

Done when: two replicas behind the ingress give the same per-user limits as
one, which the load test should confirm.

### Phase 2: executor capacity

- [ ] Bound the pool queue: a maximum queue depth (for example 4 x pool size)
      and a maximum wait (for example 10 s). When either is hit, return 503
      with `Retry-After`. The frontend shows "busy, try again in a moment"
      instead of a spinner.
- [ ] Give contest grading priority (or its own small pool) so a contest's
      final minute is not stuck behind practice runs.
- [ ] Make `EXECUTOR_POOL_SIZE` and container memory move together: about
      2.5 GB per worker for headroom against the 2 GB `RLIMIT_AS`.
- [ ] ACA scale rule on concurrent HTTP requests, or a custom metric on
      queue depth, with min replicas at least 1 so the first run does not
      pay for a cold start.
- [ ] Later, if code runs dominate: split execution into its own container
      app so it scales separately from the API.

### Phase 3: unblock the event loop and reuse clients

- [ ] Run `get_authenticated_user` through `run_in_threadpool` in async
      routes, or prefetch JWKS in a background thread so the request path
      never fetches.
- [ ] One module-level `AsyncAnthropic`, one `httpx.AsyncClient` for
      TypeSafe, one `httpx.Client` for IBM REST, created in lifespan and
      closed on shutdown.
- [ ] Cache `QiskitRuntimeService` per process.
- [ ] Give IBM calls their own bounded thread pool (an anyio
      `CapacityLimiter`) so they cannot take the 40 threads database work
      needs.
- [ ] Cache `entitlements.load` per request (it is often called twice), and
      consider a short TTL cache keyed by uid.

### Phase 4: make reads cheap

- [ ] Review seeding: write `review_items` when a lesson completes (in
      `routes/progress.py`) and keep the seed-on-read path only as a
      backfill that runs once per user. Add a `limit` to the due-queue read.
- [ ] Hardware jobs: refresh at most once per job per 30 s (store
      `refreshed_at`), so polling clients stop paying IBM per poll.
- [ ] Contest close-out: grade abandoned attempts once, behind a Postgres
      advisory lock keyed on the contest, and mark the contest graded. Reads
      then only read.
- [ ] Admin Release: return 202 and grade in a background task, with the
      admin screen polling progress. This avoids the ingress timeout.

### Phase 5: caching and static delivery

- [ ] `Cache-Control: public, max-age=300` plus an `ETag` on public catalogue
      endpoints (`/lessons/`, `/billing` catalogue, `/devices`). Use
      `private` for anything per user.
- [ ] Lab assets: the filenames are hashed, so the content is not secret.
      Either serve `assets/*` as `public, immutable` (keeping the gate on
      `index.html`), or move the built assets behind Azure Front Door or a
      blob with signed URLs. Precompress them at build time (`.br`, `.gz`)
      instead of gzipping per request.
- [ ] Turn `GZipMiddleware` off for already-compressed responses.

### Phase 6: infrastructure as code

- [ ] Commit the Container App definition (Bicep or `containerapp.yaml`):
      CPU/memory, min/max replicas, scale rule, probes, environment variable
      names.
- [ ] Deploy only on backend path changes, not on `'**'`, so frontend
      commits stop restarting the API.

## Order and rough cost

| Phase | Effort | Unlocks |
|---|---|---|
| 0 Measure | 0.5 day | knowing whether anything is actually slow |
| 1 Shared limits | 2 to 3 days | running more than one replica safely |
| 2 Executor | 1 to 2 days | graceful overload, more code runs |
| 3 Event loop | 1 day | lower tail latency |
| 4 Cheap reads | 2 days | lower database and IBM load per user |
| 5 Caching | 1 day | fewer API hits, faster labs |
| 6 IaC | 0.5 to 1 day | reproducible scaling settings |

Phases 0, 1 and 2 are the minimum before raising replicas. The rest can
follow based on what the Phase 0 numbers show.
