#!/bin/bash
# Usage: bash scripts/migrate-up.sh [steps]   (no steps = apply all pending)
set -euo pipefail

# A DB_URL already set in the environment wins over .env
ENV_DB_URL="${DB_URL:-}"
if [ -f .env ]; then
    set -a; source .env; set +a
fi
DB_URL="${ENV_DB_URL:-${DB_URL:-postgres://postgres:postgres@localhost:5433/handbook?sslmode=disable}}"
STEPS="${1:-}"

echo "Running migrations up..."
migrate -path migrations -database "$DB_URL" up $STEPS
echo "Migrations applied."
