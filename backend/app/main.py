import os
import threading
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

# Error monitoring is opt-in via SENTRY_DSN so local dev needs no account.
_sentry_dsn = os.environ.get("SENTRY_DSN")
if _sentry_dsn:
    import sentry_sdk

    sentry_sdk.init(
        dsn=_sentry_dsn,
        environment=os.environ.get("SENTRY_ENVIRONMENT", "production"),
        traces_sample_rate=float(os.environ.get("SENTRY_TRACES_SAMPLE_RATE", "0")),
    )

from app.routes.simulate import router as simulate_router
from app.routes.lessons import router as lessons_router
from app.routes.execute import router as execute_router
from app.routes.progress import router as progress_router
from app.routes.saved_code import router as saved_code_router
from app.routes.saved_circuits import router as saved_circuits_router
from app.routes.activity import router as activity_router
from app.routes.projects import router as projects_router
from app.routes.engagement import router as engagement_router
from app.routes.assessment import router as assessment_router
from app.routes.admin import router as admin_router
from app.routes.admin_contests import router as admin_contests_router
from app.routes.contests import router as contests_router
from app.routes.devices import router as devices_router
from app.routes.review import router as review_router
from app.routes.certificate import router as certificate_router
from app.routes.credits import router as credits_router
from app.routes.entitlements import router as entitlements_router
from app.routes.tutor import router as tutor_router
from app.routes.hardware import router as hardware_router
from app.routes.billing import router as billing_router
from app.routes.labs import router as labs_router
from app.services.worker_pool import get_pool
from app.services.guard import RequestGuard
from app.services.worker_seccomp import set_not_dumpable

# The API's environment holds every secret. Compiler workers run as the same
# user, and a same-user process can read /proc/<pid>/environ and /proc/<pid>/mem
# of a dumpable one, so the API makes itself not dumpable before any worker
# exists. A no-op off Linux. See app/services/worker_seccomp.py.
set_not_dumpable()
from app.services.http_cache import CachePolicyMiddleware
from app.simulator.stim_simulator import qiskit_classes

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Construct the pool under the running loop, but do not spawn workers here:
    # they start on the first /api/execute call and stay warm afterwards, so an
    # idle deployment holds no executor memory.
    pool = get_pool()
    # Qiskit loads after startup rather than before it, so a cold replica
    # answers lessons and progress without waiting on it. Daemon: a shutdown
    # mid-import must not hang on it. See qiskit_classes().
    threading.Thread(target=qiskit_classes, name="qiskit-warmup", daemon=True).start()
    yield
    await pool.shutdown()

app = FastAPI(title="Quantum Codebook API", lifespan=lifespan)

# Middleware order. Starlette wraps each add_middleware around the ones added
# before it, so the LAST one added is the OUTERMOST and sees the request
# first. Reading top to bottom here is therefore inside-out:
#
#   CachePolicy  (innermost) stamps Cache-Control on each route's answer
#   RequestGuard             per-address rate limit and request body cap
#   CORS                     answers preflights and adds CORS headers to
#                            everything inside it, a 429 or 413 from the
#                            guard included, so the browser can read it
#   GZip         (outermost) compresses bodies over its floor
#
# The guard sits inside CORS so a refusal still carries
# Access-Control-Allow-Origin, and a preflight never costs a token.
app.add_middleware(CachePolicyMiddleware)
app.add_middleware(RequestGuard)

# Allowed browser origins. This endpoint runs user-submitted Python, so the
# API must not be callable from arbitrary origins in production. Configure via
# CORS_ALLOW_ORIGINS (comma-separated) at deploy time; defaults to local dev.
# Note: the CORS spec forbids "*" together with credentials, so an explicit
# allow-list is required whenever allow_credentials=True.
_default_origins = "http://localhost:5173,http://127.0.0.1:5173"
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CORS_ALLOW_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Lesson JSON, admin reports and simulation results are all text that shrinks
# to about a quarter compressed. No route streams, so buffering a response to
# compress it changes nothing a client can observe; the floor skips bodies too
# small to be worth the CPU.
app.add_middleware(GZipMiddleware, minimum_size=1024)

app.include_router(simulate_router, prefix="/api")
app.include_router(lessons_router, prefix="/api/lessons")
app.include_router(execute_router, prefix="/api")
app.include_router(progress_router, prefix="/api")
app.include_router(saved_code_router, prefix="/api")
app.include_router(saved_circuits_router, prefix="/api")
app.include_router(activity_router, prefix="/api")
app.include_router(devices_router, prefix="/api")
app.include_router(projects_router, prefix="/api")
app.include_router(engagement_router, prefix="/api")
app.include_router(review_router, prefix="/api")
app.include_router(certificate_router, prefix="/api")
app.include_router(credits_router, prefix="/api")
app.include_router(entitlements_router, prefix="/api")
app.include_router(tutor_router, prefix="/api")
app.include_router(hardware_router, prefix="/api")
app.include_router(billing_router, prefix="/api")
app.include_router(labs_router, prefix="/api")
app.include_router(assessment_router, prefix="/api")
# Contests are the *graded* half of assessment: server-side scoring, a clock the
# server owns, and an invite list. Separate from assessment_router because the
# two make opposite trust assumptions -- see the header of routes/contests.py.
app.include_router(contests_router, prefix="/api/contests")
# Every route on this one resolves the caller through require_admin(); the
# prefix is not the protection. See backend/app/routes/admin.py.
app.include_router(admin_router, prefix="/api/admin")
# Same prefix, same require_admin on every handler. A separate module only
# because admin.py is already five screens long.
app.include_router(admin_contests_router, prefix="/api/admin")


@app.get("/")
def root():
    return {"message": "Quantum Codebook API running"}

