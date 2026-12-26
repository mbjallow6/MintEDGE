#!/bin/bash

# Start the MintEDGE dashboard backend and frontend with Docker Compose.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_ROOT"

if ! docker info > /dev/null 2>&1; then
    echo "Docker is not running. Start Docker and try again." >&2
    exit 1
fi

if ! docker compose version > /dev/null 2>&1; then
    echo "Docker Compose is not available. Install the Docker Compose plugin." >&2
    exit 1
fi

echo "Starting MintEDGE Dashboard..."
docker compose down
docker compose build
docker compose up -d

echo ""
echo "Frontend: http://localhost:5173"
echo "Backend:  http://localhost:8000"
echo "API docs: http://localhost:8000/docs"
echo ""
echo "Logs: docker compose logs -f"
echo "Stop: docker compose down"
