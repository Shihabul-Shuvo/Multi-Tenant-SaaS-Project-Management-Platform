FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.11 /uv /bin/uv
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1 \
    PATH="/app/.venv/bin:$PATH" \
    DJANGO_SETTINGS_MODULE=config.settings.production
WORKDIR /app

COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev
# The base image ships without compiled files, which makes every process start slowly.
RUN python -m compileall -q /usr/local/lib/python3.12

COPY backend/ ./
RUN python -m compileall -q apps config
COPY --from=frontend /frontend/dist ./frontend_dist
# collectstatic only needs settings that load, not real credentials.
RUN DJANGO_SECRET_KEY=build ALLOWED_HOSTS=localhost \
    DATABASE_URL=postgres://build REDIS_URL=redis://build \
    python manage.py collectstatic --noinput

# Git on Windows does not record the executable bit.
RUN chmod +x scripts/*.sh

RUN useradd --system --create-home app
USER app
EXPOSE 8000
CMD ["./scripts/start-web.sh"]
