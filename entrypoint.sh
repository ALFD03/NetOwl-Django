#!/bin/sh
set -e

# Solo el servidor web aplica las migraciones del esquema.
if [ "${1:-}" = gunicorn ]; then
    python manage.py migrate --noinput
fi

exec "$@"
