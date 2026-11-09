# stim, qiskit-aer and cirq ship manylinux wheels for 3.13, so this needs no
# compiler toolchain -- slim is enough. Match the interpreter the venv/tests
# actually run against (see README / pytest output) rather than guessing.
FROM python:3.13-slim

WORKDIR /app

# python:3.13-slim's own layer lags Debian's security repo; pull in patched
# OS packages (perl, glibc, pcre2, sqlite3, zlib -- the CVEs `docker scout`
# flags on this base image) at build time instead of trusting the base tag.
RUN apt-get update \
    && apt-get upgrade -y \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Dependencies before app code so `docker build` only reinstalls them when
# requirements.txt actually changes.
COPY requirements.txt .
# msgpack/setuptools pins are CVE fixes for transitive deps nothing in
# requirements.txt names directly (msgpack via supabase-realtime, setuptools
# via pip itself) -- pinned here so a resolver change can't silently drop
# back below the fixed version.
RUN pip install --no-cache-dir -r requirements.txt "msgpack>=1.2.1" "setuptools>=78.1.1"

COPY . .

# /app stays owned by root: the runtime user can read the code but not change
# it. Compiler workers run user programs as this user, and a program that
# gets past the Python sandbox must not be able to rewrite a module the API
# loads on its next start. The API writes only to temp directories.
RUN useradd --create-home --uid 1000 appuser \
    && chmod -R a+rX,go-w /app
USER appuser

# No user site directory, for the same reason: a usercustomize.py planted in
# ~/.local would run in every later interpreter, the API's included.
ENV PYTHONUNBUFFERED=1 \
    PYTHONNOUSERSITE=1 \
    PYTHONDONTWRITEBYTECODE=1

EXPOSE 8000

# --workers 1 is load-bearing, not a default left unset: the executor's
# per-process rlimits (app/services/limits.py) and in-process rate limiters
# bound a single uvicorn worker, so a second worker would multiply both.
# $PORT lets the platform override the port without rebuilding the image.
#
# The rest bounds what one replica will take on, so a burst degrades to a few
# fast 503s instead of a slow container that the autoscaler then clones:
#   --limit-concurrency  open requests the process holds before answering
#                        503 (UVICORN_LIMIT_CONCURRENCY, default 100; a lesson
#                        page is five to ten short calls, so this is dozens of
#                        readers at once)
#   --timeout-keep-alive idle keep-alive connections are closed after 5 s
#                        rather than uvicorn's default, so a crowd that has
#                        gone quiet does not hold sockets open
#   --backlog            pending connections the kernel queues before refusing
#   --forwarded-allow-ips the platform ingress is the only path to this port,
#                        so its X-Forwarded-* headers are trusted and
#                        request.client is the reader's address (the per-
#                        address limiter in app/services/guard.py reads it)
#   --no-access-log      one log line per request is paid for twice, as CPU
#                        here and as ingestion in the platform's log store;
#                        errors still go to Sentry and to stderr. Set
#                        ACCESS_LOG=1 to turn request logging back on.
#   exec                 replaces the shell, so no dumpable `sh` parent keeps
#                        the secrets in a /proc/<pid>/environ a worker could read
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1 --limit-concurrency ${UVICORN_LIMIT_CONCURRENCY:-100} --timeout-keep-alive 5 --backlog 256 --forwarded-allow-ips='*' $( [ \"$ACCESS_LOG\" = \"1\" ] || echo --no-access-log )"]
