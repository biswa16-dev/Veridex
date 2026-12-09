# Stage 1: Build React + Vite + TypeScript frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Production Python FastAPI + Nginx Reverse Proxy runtime for Google Cloud Run
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080 \
    STORAGE_BACKEND=sqlite \
    SQLITE_DB_PATH=/tmp/veridex.db \
    TRUST_PROXY_HEADERS=true \
    TRUSTED_PROXY_IPS=127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16

WORKDIR /app

# Install lightweight Nginx reverse proxy & remove apt cache
RUN apt-get update && apt-get install -y --no-install-recommends nginx-light \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/app ./app
COPY --from=frontend-builder /build/frontend/dist ./static
COPY deploy/nginx/nginx.conf.template /etc/nginx/nginx.conf.template
COPY deploy/nginx/veridex_proxy_params.conf /etc/nginx/veridex_proxy_params.conf
COPY deploy/start.sh /app/start.sh

# Normalize line endings and harden permissions for non-root execution
RUN sed -i 's/\r$//' /app/start.sh /etc/nginx/nginx.conf.template /etc/nginx/veridex_proxy_params.conf \
    && chmod +x /app/start.sh \
    && addgroup --system veridex \
    && adduser --system --ingroup veridex veridex \
    && chown -R veridex:veridex /app

USER veridex

EXPOSE 8080

CMD ["/app/start.sh"]
