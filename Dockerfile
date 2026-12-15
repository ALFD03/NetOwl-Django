FROM python:3.11-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --system --create-home app \
    && mkdir /app/logs \
    && chown app:app /app/logs

COPY backend/ ./backend/
COPY entrypoint.sh ./

USER app
WORKDIR /app/backend
EXPOSE 5173
ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["gunicorn", "netowl_web.wsgi:application", "--bind", "0.0.0.0:5173", \
     "--workers", "5", "--timeout", "60", "--forwarded-allow-ips", "*", \
     "--max-requests", "1000", "--max-requests-jitter", "100", "--access-logfile", "-"]
