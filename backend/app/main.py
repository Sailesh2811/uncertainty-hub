import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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
from app.services.worker_pool import get_pool

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Construct the pool under the running loop, but do not spawn workers here:
    # they start on the first /api/execute call and stay warm afterwards, so an
    # idle deployment holds no executor memory.
    pool = get_pool()
    yield
    await pool.shutdown()

app = FastAPI(title="Quantum Codebook API", lifespan=lifespan)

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

app.include_router(simulate_router, prefix="/api")
app.include_router(lessons_router, prefix="/api/lessons")
app.include_router(execute_router, prefix="/api")
app.include_router(progress_router, prefix="/api")
app.include_router(saved_code_router, prefix="/api")
app.include_router(saved_circuits_router, prefix="/api")
app.include_router(activity_router, prefix="/api")
app.include_router(projects_router, prefix="/api")
app.include_router(engagement_router, prefix="/api")
app.include_router(assessment_router, prefix="/api")


@app.get("/")
def root():
    return {"message": "Quantum Codebook API running"}

