# Production Readiness Limitations

**Review date:** 7 October 2026  
**Review scope:** Repository source, project documentation, deployment configuration, CI workflow, and the checked-in ZAP scan dated 16 September 2026.

This report turns the limitations visible in the repository into a work list. It is a source review, not a live infrastructure audit: it cannot establish which deployment is serving users, whether deployment secrets are correct, or whether documented controls are active in production. Priorities reflect launch risk, not a complete security assessment.

## Current assessment

Quantum Codebook has the breadth of a feature-rich MVP / early beta. Production foundations are present, including CI, automated tests, Supabase migrations and row-level security, and bounded execution workers. The repository does not yet provide enough evidence to call the service production-ready for a broad public launch.

## Priority 0: Resolve before a public production launch

### 1. Verify and complete web security headers

**Current evidence:** `frontend/public/staticwebapp.config.json` sets `X-Frame-Options: DENY`, but the Content Security Policy is sent as `Content-Security-Policy-Report-Only`. A report-only policy reports violations but does not block the disallowed content. The checked-in ZAP scan from 16 September 2026 recorded 8 alerts against `https://uncertainty.qauliumai.com`: 3 medium, 2 low, and 3 informational. Its findings include missing CSP, missing anti-clickjacking protection, and missing Subresource Integrity (SRI) on a resource. The current source has since added a frame protection header, so the old scan should not be treated as proof of the current live state.

**Work to complete:**

- Scan the current production domain and its important routes again; record the scan date, scope, and exclusions.
- Review each finding and either fix it or document a reasoned false-positive/accepted-risk decision.
- Test the CSP in report-only mode against real app flows; then switch to an enforced policy without breaking Supabase, Sentry, workers, math rendering, or other required resources.
- Add SRI for eligible externally hosted static scripts/styles, or self-host them where practical.
- Check that security headers apply to HTML, API responses, error responses, and redirects at the actual hosting/CDN layer.

**Done when:** A current scan has no unresolved high/medium findings, the enforced CSP works across key user flows, and headers have been checked on the live deployment.

### 2. Define one authoritative production deployment

**Current evidence:** The repo contains Azure Static Web Apps deployment configuration and a separate `frontend/vercel.json` rewrite that sends `/api` to a Railway host. The README calls out these as distinct configurations. Source code cannot confirm which host, domain, backend, or environment is currently authoritative.

**Work to complete:**

- Document the canonical frontend host, API host, domains, environments, and release workflow.
- Verify the frontend build-time Supabase URL/key and backend runtime secrets are for the intended environment; keep the service-role key backend-only.
- Verify production CORS origins, auth redirect URLs, callback URLs, and API proxy/rewrite behavior.
- Decide how frontend and backend versions remain compatible during rollout and rollback.
- Record who can deploy and how a failed release is rolled back.

**Done when:** A new maintainer can identify the production path and deploy or roll back using one documented, repeatable procedure, and a smoke check confirms frontend, API, and auth all use the intended environment.

### 3. Add production operations and recovery evidence

**Current evidence:** The backend supports optional Sentry initialization when `SENTRY_DSN` is set. The repository does not record service-level objectives, measured uptime, alert ownership, restore-test results, or production incident procedures.

**Work to complete:**

- Enable and verify frontend and backend error reporting in production, including release/environment labels and useful request context without leaking secrets or user data.
- Add an externally reachable health check and alerts for availability, elevated error rates, latency, saturation, and failed background/provider work as applicable.
- Set initial service targets (availability and latency) and define who receives alerts and what response is expected.
- Document Supabase backup/retention settings and perform a restore drill in a non-production environment.
- Write a concise incident checklist for rollback, database issues, secret rotation, and provider outages.

**Done when:** Alerts have been exercised, an owner can find the cause of a failed request, and a restore/rollback drill has been completed and recorded.

### 4. Validate user-data isolation and database release safety

**Current evidence:** The backend normally uses caller-scoped PostgREST clients so Supabase RLS applies; server-owned writes use the service-role key. Migrations and a separate database test harness exist. Database behavior tests are not part of the main CI workflow described in the repo.

**Work to complete:**

- Include the Supabase schema/RLS tests in a safe automated release check using a disposable database.
- Add regression cases for cross-user reads/writes, admin-only operations, storage access, and service-role call sites when policies change.
- Document the production migration sequence, preflight, backup expectations, post-migration checks, and recovery strategy for nontrivial changes.
- Audit service-role usage and ensure every call is justified and explicitly scoped to the intended user/record.

**Done when:** RLS and migration checks run automatically against a disposable database, and each production schema change has a documented validation and recovery path.

## Priority 1: Resolve before scaling or relying on the platform for sustained use

### 5. Replace process-local capacity controls before horizontal scaling

**Current evidence:** Rate limits and execution worker capacity are process-local. The backend container intentionally starts a single Uvicorn worker; additional processes or replicas multiply effective in-process allowances. Worker execution uses Linux/POSIX resource limits, and the compiler is intentionally a bounded educational environment.

**Work to complete:**

- Load-test representative lesson, simulation, auth, and execution flows at expected concurrency; record latency, memory, CPU, queue wait, and failure rates.
- Establish per-user and global quotas that remain consistent across replicas, using shared rate-limit/coordination storage if deploying more than one process or replica.
- Set execution queue, concurrency, timeout, memory, CPU, and output limits from measured workload and host capacity; test overload behavior and graceful rejection.
- Confirm production worker logs show the expected kernel limits are active; alert when limits are unavailable or workers repeatedly restart.
- Document acceptable service capacity and a scale-up trigger.

**Done when:** A repeatable load test demonstrates the agreed capacity and overload behavior, and any multi-replica deployment enforces shared quotas and concurrency bounds.

### 6. Make CI verify the release-critical frontend and database paths

**Current evidence:** `.github/workflows/ci.yml` runs frontend lint/build and backend import/pytest checks. It does not run the frontend Vitest suite. Database integration/policy checks are separate. The README describes Python 3.11 for backend CI while the root `pyproject.toml` declares Python `>=3.13`; the Docker image uses Python 3.13.

**Work to complete:**

- Add frontend tests to CI, prioritizing login/logout, protected routes, lesson progress, notebook sync, and essential simulations.
- Integrate database schema/RLS tests using disposable infrastructure, without pointing CI at production data.
- Reconcile and document the supported Python version; align project metadata, local setup, CI, lock/dependency strategy, and production image.
- Add a post-deploy smoke test for the canonical frontend/API/auth setup and require successful checks before promotion where the host supports it.

**Done when:** CI covers the high-risk user journeys and database policies, and all documented/runtime Python versions agree.

### 7. Set user-facing limits for integrations and quantum execution

**Current evidence:** Browser statevector circuits are limited to 12 qubits. Simulations are classical and scale exponentially for statevector methods. IBM hardware execution is optional and limited by provider configuration, device availability, quotas, and application limits. Tutor responses also depend on external provider configuration. These are real product boundaries, not necessarily defects.

**Work to complete:**

- Ensure each simulation view labels the engine, assumptions, qubit/size cap, and whether results are simulated or hardware-generated.
- Show clear unavailable, rate-limited, quota-exhausted, and provider-error states for tutor and hardware features.
- Make hardware/tutor availability and current usage limits visible before a user invests time in a workflow.
- Track provider failures and quota consumption without collecting unnecessary personal data.

**Done when:** Users can tell what will run, what limits apply, and why an optional integration is unavailable; operational owners can see provider failures and quota pressure.

## Priority 2: Improve product trust and long-term quality

### 8. Measure product reliability and learning outcomes responsibly

**Current evidence:** The product documentation says there are no checked-in active-user, retention, uptime, or learning-outcome measurements. Course completion and certificates record activity under current rules; they do not establish independent mastery.

**Work to complete:**

- Choose privacy-conscious product events that answer specific questions about onboarding, lesson completion, tool failures, and return use.
- Define retention and learning measures before collecting data; minimize personal data and document retention/access rules.
- Validate assessment quality and learning claims with educators/learners; avoid presenting completion certificates as proof of mastery.
- Establish an accessibility review against the stated WCAG 2.2 AA target, including keyboard navigation, focus, screen readers, contrast, reduced motion, and mobile reading.

**Done when:** Product decisions can use defined, privacy-reviewed metrics and accessibility issues have an owned remediation backlog.

## Known product and technical boundaries

- **Small-scale simulation:** The browser sandbox supports up to 12 qubits, and statevector memory/compute grows exponentially. Server simulation supports specific engines and circuit features; it is not quantum hardware.
- **Bounded code execution:** Compiler jobs have finite runtime and resource allowances and are designed for educational workloads, not arbitrary hosted compute.
- **Hardware access:** IBM jobs depend on credentials, provider service, device availability, quota, and current circuit restrictions.
- **AI tutor availability:** Tutor behavior depends on external model/provider setup and availability; responses may have latency, cost, and correctness limitations.
- **Scaling:** Process-local rate limiting/worker pools make unconstrained multi-worker or multi-replica scaling unsafe without shared coordination and load validation.
- **Windows development parity:** POSIX resource limits are not equivalent on Windows. Local execution is not a substitute for validating isolation in the Linux production container.
- **Evidence limits:** Source and checked-in reports cannot prove the active deployment configuration, live security posture, uptime, production capacity, or educational effectiveness.

## Suggested implementation order

1. Re-scan and verify the live deployment; resolve current medium security findings and enforce a tested CSP.
2. Confirm the canonical deployment and secrets/origins; write the release and rollback procedure.
3. Enable monitoring, alerts, backup/restore verification, and basic health checks.
4. Automate frontend and database policy tests; reconcile Python support.
5. Load-test execution and API paths; adopt shared controls before adding replicas.
6. Improve integration limit/error messaging, accessibility, and privacy-conscious outcome measurement.

## Repository references

- `README.md` — architecture, deployment alternatives, simulation and integration limits.
- `PLATFORM_OVERVIEW.md` — current product scope and known limitations.
- `backend/README.md` — execution sandbox, rate limits, CORS, and optional integrations.
- `backend/app/main.py` — API configuration, CORS, middleware, and Sentry setup.
- `backend/app/services/limits.py` and `backend/app/services/worker_pool.py` — execution controls.
- `frontend/public/staticwebapp.config.json` — static hosting response headers and CSP.
- `.github/workflows/ci.yml` — current automated checks.
- `supabase/README.md` and `supabase/tests/` — migration and database policy workflow.
- `2026-09-16-ZAP-Report-.html` — historical scan report; revalidate findings against the current deployment.
