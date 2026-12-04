#!/bin/bash
# Usage: bash scripts/migrate-down.sh [steps]   (default 1: never roll back everything by accident)
set -euo pipefail

# A DB_URL already set in the environment wins over .env
ENV_DB_URL="${DB_URL:-}"
if [ -f .env ]; then
    set -a; source .env; set +a
fi
DB_URL="${ENV_DB_URL:-${DB_URL:-postgres://postgres:postgres@localhost:5433/handbook?sslmode=disable}}"
STEPS="${1:-1}"

echo "Rolling back ${STEPS} migration(s)..."
migrate -path migrations -database "$DB_URL" down "$STEPS"
echo "Rollback completed."
