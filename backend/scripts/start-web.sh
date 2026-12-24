#!/bin/sh
set -e

python manage.py migrate --noinput

# Visitors of a public demo can change anything, so every start restores it.
if [ "$SEED_DEMO" = "true" ]; then
    python manage.py seed_demo --reset
fi

exec gunicorn config.wsgi --bind "0.0.0.0:${PORT:-8000}" --workers "${WEB_CONCURRENCY:-2}" \
    --threads 4 --access-logfile -
