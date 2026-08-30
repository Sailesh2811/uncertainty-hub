# Quantum Codebook API

FastAPI service behind the SPA. Serves lesson JSON, runs server-side circuit
simulation (Stim/Qiskit), executes user-submitted Python for the Compiler, and
persists progress and snippets to Supabase.

```
uvicorn app.main:app --reload      # from backend/, with venv active
pytest -q                          # tests (some skip off POSIX — see below)
```

`SUPABASE_URL` and `SUPABASE_KEY` must be set in `backend/.env` or the app
raises at import.

## Routes

All are mounted under `/api`. **No route takes a user identity from the
client**: every authenticated route resolves the caller through
`get_authenticated_user(request)` and reads the uid off the token, which is why
the frontend helpers take no user argument.

| Method | Path | Auth | Module |
| --- | --- | :---: | --- |
| `GET` | `/lessons/` | — | `routes/lessons.py` |
| `GET` | `/lessons/{id}` | — | `routes/lessons.py` |
| `GET` | `/simulate/{topic}` | — | `routes/simulate.py` |
| `POST` | `/simulate/custom` | — | `routes/simulate.py` |
| `POST` | `/execute` | ✓ | `routes/execute.py` |
| `GET` | `/progress` | ✓ | `routes/progress.py` |
| `POST` | `/progress/explored` | ✓ | `routes/progress.py` |
| `POST` | `/quiz/submit` | ✓ | `routes/progress.py` |
| `GET` | `/quiz` | ✓ | `routes/progress.py` |
| `POST` `GET` `PUT` `DELETE` | `/code…` | ✓ | `routes/saved_code.py` |
| `POST` `GET` `DELETE` | `/circuits…` | ✓ | `routes/saved_circuits.py` |
| `POST` | `/activity/ping` | ✓ | `routes/activity.py` |
| `GET` | `/activity` | ✓ | `routes/activity.py` |

Two of these carry rules that are not obvious from their names:

- `/progress/explored` **refuses any lesson that is not research-level.** It is
  the completion path for the one track with no quiz. Without the check a
  client could POST every id in the roster and finish the course without
  answering a question.
- `/quiz/submit` records the score *and* writes the completion in the same
  request when it passes (70%). There is deliberately no client-facing "mark
  this lesson complete" endpoint.

The notebook does not appear here. It is local-first in the browser and syncs
straight to Supabase under RLS, so none of its traffic passes through this API.

## Database migrations

`supabase/migrations/*.sql` are applied by hand in the Supabase SQL editor
(Dashboard → SQL Editor → New query), in numeric order. There is no migration
runner; the files are the record of what was applied.

Everything from `007` on is purely additive and order-independent between
files. Note that **two files share the number `011`** — `011_notebook_shares.sql`
and `011_saved_circuits.sql`. They touch different tables and neither depends
on the other, so either order works; the numbering just is not a total order at
that point. `004` through `006` are the ones where order is load-bearing.

`004` and `005` re-key `lesson_progress`, `quiz_scores` and `saved_code` from
`user_email` to `auth.users.id`, and **the order matters**:

1. Run `004_user_id_backfill.sql`. It only adds — `user_id` is added, backfilled
   by matching email, and indexed. `user_email` stays, so the currently deployed
   backend keeps working.
2. Check the orphan query at the bottom of `004`. Every count must be 0. A
   non-zero count is a row whose email matches no account; decide what it is
   before continuing.
3. Deploy this backend. It writes and filters on `user_id` only.
4. Run `005_user_id_cutover.sql`. It drops `user_email`, makes `user_id` NOT
   NULL, and narrows the RLS policies to `auth.uid() = user_id`. From here a
   backend still writing `user_email` fails on every insert, which is why it
   comes after the deploy.

Running 005 early is the one genuinely unsafe ordering: it drops a column the
live backend still writes. It refuses to run while any orphan rows remain, and
runs in a transaction, so a failed guard leaves the schema as `004` left it.

`006_completion_rules_and_activity.sql` follows, and requires 004 (it aborts
with a named error otherwise). It adds `profiles.interests`, adds
`lesson_progress.source`, creates `login_days` for the dashboard calendar, and
**deletes completions the new rule cannot justify**.

That delete is the destructive part. Until now a completion row was written the
moment a lesson finished loading, so `completed` meant `opened once`. It now
means one of two things — a knowledge check scored at 70% or better, or a
research lesson read to the end — and rows with no passing score behind them
are removed. Research-track rows all go; those lessons are re-earned by
reading. Run the `before you run this` query at the foot of the file first if
you want to see how much each user loses.

The reason for the change is that an email is mutable in Supabase (and null for
phone/OAuth-only identities). A user who changed theirs silently lost all their
progress and snippets, with no error raised anywhere. `auth.uid()` is immutable
for the life of the account and gives these tables a real foreign key, so
deleting an account now removes its rows instead of stranding them.

## Configuration

Everything below is read from the environment at process start. Defaults suit
local development; the memory cap in particular should be set deliberately at
deploy time.

### Auth and CORS

| Variable | Default | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | — | Required. |
| `SUPABASE_KEY` | — | Required. If this is the **service_role** key it bypasses RLS, and the bearer check in `app/auth.py` plus each route's owner filter are the only things scoping rows to their owner. |
| `CORS_ALLOW_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated. `/api/execute` runs user Python, so this must be an explicit allow-list in production — and the CORS spec forbids `*` alongside credentials anyway. |

### Executor pool

| Variable | Default | Notes |
| --- | --- | --- |
| `EXECUTOR_POOL_SIZE` | `2` | Worker processes. Each holds ~100 MB resident after warm-up, more once PennyLane/Cirq load. Workers spawn on the first `/api/execute` call, not at boot. |
| `EXECUTOR_THREADS` | `1` | Threads per worker for OpenBLAS/OpenMP/MKL/Rayon. Raising this lets one submission consume multiple cores and enlarges the virtual arenas counted against `EXECUTOR_MEMORY_MB`. |
| `EXECUTE_RATE_LIMIT` | `30` | Executions per window, per user. |
| `EXECUTE_RATE_WINDOW` | `60` | Window in seconds. |
| `EXECUTE_MAX_CONCURRENT` | `2` | Simultaneous in-flight runs per user. Note this equals the default pool size, so one user can currently occupy every worker. |

Both limiters are **in-process**, so they bound one uvicorn worker. Running
more than one replica multiplies the effective limit by the replica count; that
requires moving the buckets to Redis (see `app/services/rate_limit.py`).

### Sandbox resource limits

Enforced by the kernel via `setrlimit` on the worker process — see
`app/services/limits.py`. The import allowlist and filtered builtins in
`executor_worker.py` control *what* user code can reach; these control *how
much* it can consume. Without them `[0] * 10**9` imports nothing, calls nothing
blocked, and takes the container down before the 30s wall timeout can fire.

| Variable | Default | Notes |
| --- | --- | --- |
| `EXECUTOR_MEMORY_MB` | `2048` | `RLIMIT_AS`, the **total** address space of the worker, not a per-run budget — the warm-up imports and any lazy PennyLane/Cirq load count against it. Budget `EXECUTOR_POOL_SIZE × EXECUTOR_MEMORY_MB` against the container's memory. |
| `EXECUTOR_CPU_SECONDS` | `60` | `RLIMIT_CPU`. A backstop only: the 30s wall-clock timeout in `routes/execute.py` normally fires first and returns a friendlier message. This covers the case where the manager process is wedged and never kills the worker. |
| `EXECUTOR_FSIZE_MB` | `64` | `RLIMIT_FSIZE`. Plot capture writes PNGs, so file writes are bounded rather than banned. |
| `EXECUTOR_LIMITS_REQUIRED` | unset | Set to `1` to make a worker that cannot apply limits exit at startup instead of running unbounded. |

**Sizing `EXECUTOR_MEMORY_MB`.** `RLIMIT_AS` caps *address space*, not resident
memory, and OpenBLAS/OpenMP reserve large per-thread arenas on init — which is
why a cap that sounds generous can still refuse to import numpy on a many-core
host. `EXECUTOR_THREADS=1` keeps that reservation small and predictable. If the
cap is set below what the warm-up imports already map, `apply_worker_limits()`
skips it and logs loudly rather than shipping a worker that fails
`print("hello")`; that message names the variable to raise. The worker logs its
applied limits to stderr at startup, which is inherited, so it lands in the
container log:

```
[worker] resource limits: {'platform': 'linux', 'applied': True, 'memory_mb': 2147483648, ...}
```

**Platform.** `resource` is POSIX-only. On Windows every limit reports as
skipped and the worker runs unbounded — this affects local development only,
since deployment is a Linux container. The rlimit tests in
`tests/test_limits.py` skip off POSIX and are covered by CI on ubuntu;
`test_default_cap_fits_the_whole_scientific_stack` is the one that verifies the
2048 MB default actually accommodates numpy, Qiskit, PennyLane and Cirq
together on a real kernel.
