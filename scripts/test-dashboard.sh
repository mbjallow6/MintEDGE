#!/bin/bash

# Check that the dashboard services are running and stream demo data.

set -euo pipefail

BACKEND_URL="http://localhost:8000"
FRONTEND_URL="http://localhost:5173"

echo "Checking dashboard services..."

if ! curl -s "$BACKEND_URL/" > /dev/null; then
    echo "Backend is not running at $BACKEND_URL" >&2
    echo "Start it with: cd dashboard/backend && python main.py" >&2
    exit 1
fi
echo "Backend is running at $BACKEND_URL"

if ! curl -s "$FRONTEND_URL/" > /dev/null; then
    echo "Frontend is not running at $FRONTEND_URL" >&2
    echo "Start it with: cd dashboard/frontend && npm run dev" >&2
    exit 1
fi
echo "Frontend is running at $FRONTEND_URL"

echo ""
echo "Dashboard: $FRONTEND_URL"
echo "API docs:  $BACKEND_URL/docs"
echo ""
read -r -p "Open the dashboard in your browser, then press Enter to stream 60 seconds of demo data."

curl -s -X POST "$BACKEND_URL/api/demo/stream"
echo ""
echo "Demo stream finished."
