#!/bin/sh
# Web server, worker and scheduler in one container, for hosts whose free plan
# has no background workers. Use separate services (docker-compose.yml) otherwise.
set -e

./scripts/prepare.sh

# Free plans have very little CPU. The delay lets the web server start first.
(sleep 30 && exec celery -A config worker --beat --schedule /tmp/celerybeat-schedule \
    --concurrency 1 --loglevel info) &

exec gunicorn config.wsgi --bind "0.0.0.0:${PORT:-8000}" --workers "${WEB_CONCURRENCY:-1}" \
    --threads 4 --access-logfile -
