# Multi-tenant project management platform

[![CI](https://github.com/Shihabul-Shuvo/Multi-Tenant-SaaS-Project-Management-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/Shihabul-Shuvo/Multi-Tenant-SaaS-Project-Management-Platform/actions/workflows/ci.yml)

A small Jira-style tool where several organizations share one installation without seeing each
other's data. The backend is Django REST Framework with PostgreSQL, Celery and Redis. The
frontend is React with TypeScript.

**Live demo:** <https://project-management-demo-0un7.onrender.com>. Use the "Try the demo" buttons to
sign in. It runs on a free server that sleeps when idle, so the first visit can take a minute or two.

## What it does

- **Organizations** are tenants. A user can belong to several, with a different role in each.
- **Invitations** go out by email. Links expire, work once, and only for the invited address.
- **Projects** have members, dates, progress figures and a short key, so tasks get references
  such as `WEB-12`.
- **Tasks** have a status, priority, assignee, due date and comments, with search and filters.
- **Activity feed** records who changed what, including old and new values.
- **Notifications** cover assignments, status changes, comments and upcoming due dates.

## Roles

| | Admin | Manager | Member |
|---|:-:|:-:|:-:|
| See projects | all | joined | joined |
| Create and edit projects, manage project members | ✓ | joined | |
| Create, assign, edit and delete tasks | ✓ | joined | |
| Change status and description of own tasks | ✓ | ✓ | ✓ |
| Comment | ✓ | ✓ | ✓ |
| Delete projects | ✓ | | |
| Manage members, roles and invitations | ✓ | | |

[`tests/test_permissions.py`](backend/tests/test_permissions.py) checks this table by calling
33 endpoint and payload combinations as 7 kinds of user.

## Run it

You need Docker.

```bash
docker compose up --build
```

Open <http://localhost:8000>. The API docs are at <http://localhost:8000/api/docs/>.
Demo accounts, all with the password `demo-pass-2026`:

| Email | Role |
|---|---|
| admin@demo.example | Admin |
| manager@demo.example | Manager |
| member@demo.example | Member |

## Develop

You need [uv](https://docs.astral.sh/uv/) and Node 22. Run Postgres and Redis in Docker and
everything else on your machine:

```bash
docker compose up -d db redis

cd backend
cp .env.example .env
uv sync
uv run python manage.py migrate
uv run python manage.py seed_demo
uv run python manage.py runserver
uv run celery -A config worker --loglevel info    # second terminal, add --pool solo on Windows

cd frontend                                       # third terminal
npm install
npm run dev                                       # http://localhost:5173
```

Checks, which also run in CI:

```bash
cd backend && uv run pytest -n auto && uv run ruff check .
cd frontend && npm test -- --run && npm run lint
```

## Code layout

```
backend/
  config/          settings, URLs, Celery
  apps/
    common/        error format, pagination, demo data
    accounts/      users, sign-in, tokens
    organizations/ tenants, memberships, invitations
    projects/      projects, project members, statistics
    tasks/         tasks and comments
    activity/      activity feed
    notifications/ in-app and email notifications, reminders
  tests/
frontend/          React app
```

Inside an app, views handle HTTP, `services.py` changes data and `selectors.py` reads it.

## Deploy

One Docker image serves the API and the compiled frontend. [`render.yaml`](render.yaml) sets up
a free demo on Render with a [Neon](https://neon.com) database.

## Not included

Email verification at sign-up, password reset, file attachments and live updates over
WebSockets. The frontend polls for notifications instead.
