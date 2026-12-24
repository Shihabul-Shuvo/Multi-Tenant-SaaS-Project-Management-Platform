#!/bin/sh
# Web server, worker and scheduler in one container, for hosts whose free plan
# has no background workers. Use separate services (docker-compose.yml) otherwise.
set -e

celery -A config worker --beat --schedule /tmp/celerybeat-schedule \
    --concurrency 1 --loglevel info &

exec ./scripts/start-web.sh
