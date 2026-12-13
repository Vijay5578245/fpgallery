#!/usr/bin/env bash
# Start the FastAPI backend (port 8000) and the Nuxt frontend (port 3000).
# Ctrl+C stops both.
set -euo pipefail
cd "$(dirname "$0")"

(cd backend && FPG_DEBUG=1 uv run uvicorn app.main:app --reload --port 8000) &
API_PID=$!
trap 'kill $API_PID 2>/dev/null' EXIT

cd frontend && npm run dev
