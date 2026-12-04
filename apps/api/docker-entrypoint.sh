#!/bin/sh
# Apply pending migrations, then start the API (which syncs the content into Postgres).
# DATABASE_URL must be a direct connection: golang-migrate holds a session-level advisory
# lock, which a transaction-mode pooler (Neon's -pooler host) does not keep.
set -eu

: "${DATABASE_URL:?DATABASE_URL must be set}"

migrate -path /app/migrations -database "$DATABASE_URL" up
exec /app/api
