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

RUN useradd --create-home --uid 1000 appuser \
    && chown -R appuser:appuser /app
USER appuser

ENV PYTHONUNBUFFERED=1

EXPOSE 8000

# --workers 1 is load-bearing, not a default left unset: the executor's
# per-process rlimits (app/services/limits.py) and in-process rate limiters
# bound a single uvicorn worker, so a second worker would multiply both.
# $PORT lets the platform override the port without rebuilding the image.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
