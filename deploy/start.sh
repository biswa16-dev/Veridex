#!/bin/sh
set -eu

PORT_NUM="${PORT:-8080}"
BACKEND_PORT="8000"

mkdir -p /tmp/nginx_client_temp /tmp/nginx_proxy_temp /tmp/nginx_fastcgi_temp /tmp/nginx_uwsgi_temp /tmp/nginx_scgi_temp

# Render Nginx reverse proxy config for Cloud Run / container dynamic PORT
sed -e "s|\${PORT}|${PORT_NUM}|g" \
    -e "s|\${BACKEND_UPSTREAM}|127.0.0.1:${BACKEND_PORT}|g" \
    /etc/nginx/nginx.conf.template > /tmp/nginx.conf

nginx -t -c /tmp/nginx.conf -e /dev/stderr

# Start internal FastAPI backend bound strictly to loopback (unreachable directly from outside)
uvicorn app.main:app \
    --host 127.0.0.1 \
    --port "${BACKEND_PORT}" \
    --no-server-header \
    --proxy-headers \
    --forwarded-allow-ips="127.0.0.1" &

BACKEND_PID=$!

cleanup() {
    kill -TERM "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup INT TERM

# Wait briefly for internal FastAPI backend readiness
i=0
while [ "$i" -lt 30 ]; do
    if python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:${BACKEND_PORT}/api/health', timeout=1)" >/dev/null 2>&1; then
        break
    fi
    i=$((i + 1))
    sleep 0.2
done

# Run Nginx reverse proxy in foreground on public $PORT
exec nginx -c /tmp/nginx.conf -e /dev/stderr -g "daemon off;"
