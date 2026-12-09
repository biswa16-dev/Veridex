# Stage 1: Build React + Vite + TypeScript frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Production Python FastAPI runtime for Google Cloud Run
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080 \
    STORAGE_BACKEND=sqlite \
    SQLITE_DB_PATH=/tmp/veridex.db

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/app ./app
COPY --from=frontend-builder /build/frontend/dist ./static

# Run as non-root user for hardened Cloud Run container security
RUN addgroup --system veridex && adduser --system --ingroup veridex veridex \
    && chown -R veridex:veridex /app
USER veridex

EXPOSE 8080

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
