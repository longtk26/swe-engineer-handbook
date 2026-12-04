#!/bin/bash
# Usage: bash scripts/migrate-downto.sh <version>
set -euo pipefail

# A DB_URL already set in the environment wins over .env
ENV_DB_URL="${DB_URL:-}"
if [ -f .env ]; then
    set -a; source .env; set +a
fi
DB_URL="${ENV_DB_URL:-${DB_URL:-postgres://postgres:postgres@localhost:5433/handbook?sslmode=disable}}"
VERSION="${1:-}"

if [ -z "$VERSION" ]; then
    echo "Usage: bash scripts/migrate-downto.sh <version>"
    exit 1
fi

echo "Rolling back to version ${VERSION}..."
migrate -path migrations -database "$DB_URL" goto "$VERSION"
echo "Now at version ${VERSION}."
