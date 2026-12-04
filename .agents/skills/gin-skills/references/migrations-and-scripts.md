# Go / Gin Migrations & Scripts Reference

SQL migrations with golang-migrate, the wrapper scripts, local Postgres, and the Makefile.

---

## 🗄️ SQL Migrations (`migrations/`)

Migrations are pairs of raw SQL files, timestamped and created with `make newmg name=<name>`:

```text
migrations/
├── 20260403163646_init_users_table.up.sql
└── 20260403163646_init_users_table.down.sql
```

```sql
-- 20260403163646_init_users_table.up.sql
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(32) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

```sql
-- 20260403163646_init_users_table.down.sql
DROP TABLE IF EXISTS users;
```

Rules:
- Migrations are the **only** source of schema. The GORM model in `app/models/` mirrors it; never use `AutoMigrate`.
- Every `.up.sql` has a `.down.sql` that fully reverses it. Test both: `make mgup && make mgdown && make mgup`.
- Uniqueness the code relies on (a `409 Conflict`) must be a `UNIQUE` constraint, not just an application check.
- Use `TIMESTAMPTZ` and `gen_random_uuid()` (built into Postgres 13+, no extension needed).
- Never edit a migration that has been applied in a shared environment; add a new one.

---

## 📜 Scripts (`scripts/`)

All four scripts use `set -euo pipefail`. They take `DB_URL` from the environment first, then from `.env`, then fall back to a local default:

```bash
ENV_DB_URL="${DB_URL:-}"
if [ -f .env ]; then
    set -a; source .env; set +a
fi
DB_URL="${ENV_DB_URL:-${DB_URL:-postgres://postgres:postgres@localhost:5432/app?sslmode=disable}}"
```

| Script | Behaviour |
|---|---|
| `migrate-up.sh [steps]` | Apply all pending migrations, or only N |
| `migrate-down.sh [steps]` | Roll back **1** migration by default, or N; never everything by accident |
| `migrate-upto.sh <version>` | `migrate goto <version>` |
| `migrate-downto.sh <version>` | `migrate goto <version>` |

The scripts need the golang-migrate CLI: `go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest`.

---

## ⌨️ Makefile

| Target | What it does |
|---|---|
| `make run` | `go run cmd/main.go` |
| `make test` | Unit tests, no database |
| `make test-db` | `go test -tags=integration ./...`; set `DATABASE_URL` to a **disposable** database |
| `make lint` | Fails if `gofmt -l .` lists files, then `go vet ./...` |
| `make db` | `docker compose up -d postgres` (Postgres 17) |
| `make newmg name=create_orders` | New up/down pair |
| `make mgup [steps=N]` / `make mgdown [steps=N]` | Apply / roll back |
| `make mgupto version=V` / `make mgdownto version=V` | Go to a specific version |

Point a target at another database for one run: `DB_URL=postgres://...:55432/app?sslmode=disable make mgup`.

---

## ⚙️ Configuration (`.env.example`)

```bash
PORT=8080
ENV=development            # production: Gin release mode, parameterized SQL logs
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=app
DB_URL=postgres://postgres:postgres@localhost:5432/app?sslmode=disable   # migration scripts
JWT_SECRET=change-me-to-a-random-string-of-at-least-32-chars          # required, 32+ chars
JWT_EXPIRES_IN=1h
LOG_LEVEL=info             # debug | info | warn | error
LOG_FORMAT=console         # console | json
```

`configs.LoadConfig()` loads `.env` when present (real environment variables win) and returns an error that stops startup when `JWT_SECRET` is missing or too short, or when `JWT_EXPIRES_IN` cannot be parsed. `.env` is gitignored; only `.env.example` is committed.
