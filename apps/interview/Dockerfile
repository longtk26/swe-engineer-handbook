# Interview practice for make run (compose.yaml at the repository root). The image holds only the tools and
# the Python packages: the handbook is mounted at /handbook, and the claude and agy CLIs, their logins and
# the speech models come from this machine (see compose.yaml).
FROM node:22-bookworm-slim AS node
FROM ghcr.io/astral-sh/uv:0.11.15 AS uv

FROM python:3.12-slim-bookworm
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*
# Node runs TypeScript solutions in the coding interview (practice/dsa/runner.py).
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=uv /uv /usr/local/bin/uv

ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_PYTHON_DOWNLOADS=never UV_LINK_MODE=copy UV_COMPILE_BYTECODE=1
WORKDIR /build
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-install-project --no-dev

# HOME for whichever user compose runs this as: the mounted logins live here.
RUN mkdir -p /home/me && chmod 1777 /home/me
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
ENV HOME=/home/me PATH=/home/me/bin:/opt/venv/bin:$PATH PYTHONUNBUFFERED=1
WORKDIR /handbook/apps/interview
EXPOSE 8765
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["python", "-m", "interview"]
