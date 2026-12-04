# Handbook API

The Go API behind the handbook website ([F06](../../docs/features/F06-handbook-website.md)). It reads the handbook's Markdown on start, keeps a page index in Postgres, and serves it as JSON under `/api/v1`. Public and read-only: there are no accounts.

Built from the `feat/go-gin` template (Gin, Uber Fx, GORM, zerolog, golang-migrate), with its `users` and `auth` modules removed. Follow `.agents/skills/gin-skills/` when changing it.

## Run it

```bash
cp .env.example .env     # local defaults: API on :8090, Postgres on :5433
make db                  # Postgres 17 in Docker (project "swe-handbook")
make mgup                # apply migrations (needs the golang-migrate CLI)
make run                 # reads ../../concepts, rebuilds the index, listens on :8090
```

```bash
curl 127.0.0.1:8090/api/v1/tracks
curl 127.0.0.1:8090/api/v1/pages/ai/02-how-llms-work/tokens
```

## Endpoints

| Method | Path | Returns |
|---|---|---|
| GET | `/health` | `ok` |
| GET | `/api/v1/tracks` | Tracks in order, with section counts and pages per status |
| GET | `/api/v1/tracks/:track` | One track: sections, every concept (written or not), status, Covers, `coveredIn` links for `↪` rows |
| GET | `/api/v1/pages/:track/:section` | A section overview: Markdown body, headings, previous and next page |
| GET | `/api/v1/pages/:track/:section/:slug` | A concept page: frontmatter, body (`null` when not started), headings, previous and next page |
| GET | `/api/v1/assets/*path` | An image under `concepts/`, e.g. `/api/v1/assets/ai/02-how-llms-work/diagrams/generation-loop.drawio.svg` |

Errors: `{"code": "NOT_FOUND", "message": "..."}`. Path parameters must be slugs (`400 VALIDATION_ERROR` otherwise). JSON fields are camelCase.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `8090` | |
| `ENV` | `development` | `production` switches Gin to release mode |
| `DATABASE_URL` | | Wins over the `DB_*` parts; use Neon's URL (with `sslmode=require`) in production |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `localhost`, `5433`, `postgres`, `postgres`, `handbook` | Local database |
| `DB_URL` | | Used by the migration scripts only |
| `CONTENT_DIR` | `../..` | The handbook root (holds `README.md` and `concepts/`) |
| `LOG_LEVEL`, `LOG_FORMAT` | `info`, `console` | |

## Docker image (production)

`Dockerfile` builds from the repository root and bakes the handbook content (`README.md`, `concepts/`) into the image. On start, `docker-entrypoint.sh` applies the migrations, then runs the API, which syncs the content into Postgres. A content change therefore needs a new image; Render rebuilds on every push to `main` that touches `concepts/` (see `render.yaml`).

```bash
docker build -f apps/api/Dockerfile -t swe-handbook-api .      # from the repository root
docker run -p 8090:8090 -e DATABASE_URL=postgres://... swe-handbook-api
```

`DATABASE_URL` must be a direct connection (Neon's host without `-pooler`): golang-migrate holds a session-level advisory lock.

## Tests

```bash
make lint && make test   # unit tests: rules, the Markdown loader (fixture in testdata/), use cases
make test-db             # integration tests; DATABASE_URL must be a disposable, migrated database
```

## Structure

```
app/modules/content/
  domain/entity/            Track, Section, Concept, Status, Heading
  domain/rules/             pure rules: status parsing, progress, slugs, headings, reading order, ↪ links
  domain/content.repository.go
  ports/out/                IContentSource: where the handbook is read from
  infrastructure/markdown/  reads README tables, frontmatter and pages from disk; serves assets via os.Root
  infrastructure/persistence/  GORM repository (tracks, sections, concepts tables)
  internal/use-cases/       sync-content, list-tracks, get-track, get-section-page, get-concept-page, open-asset
  internal/                 presenter, router, startup sync hook
migrations/                 SQL (golang-migrate)
```
