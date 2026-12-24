#!/bin/sh
# Brings the database up to date before the web server starts.
set -e

# Visitors of a public demo can change anything, so every start restores it.
if [ "$SEED_DEMO" = "true" ]; then
    exec python manage.py seed_demo --migrate --reset
fi

exec python manage.py migrate --noinput
