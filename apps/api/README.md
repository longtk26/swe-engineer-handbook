# Handbook API

The Go API behind the handbook website ([F06](../../docs/features/F06-handbook-website.md)). It reads the handbook's Markdown on start, keeps a page index in Postgres, and serves it as JSON under `/api/v1`. Public and read-only: there are no accounts. On the owner's machine only, `REVIEW_ENABLED=true` adds the review routes below ([F10](../../docs/features/F10-local-review.md)).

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

### Local review (F10)

Only when `REVIEW_ENABLED` is on (`make run` and `make be` turn it on; Render never does). These routes write into the repository: page frontmatter and the track README's progress table under `concepts/`, and comments under `reviews/<track>/<section>/<page>.json`. `path` is a page's `sourcePath`, e.g. `concepts/dsa/01-foundations/big-o-time-and-space-complexity.md` or a section's `README.md`. A watcher reloads pages and comments changed on disk every 2 seconds.

| Method | Path | Does |
|---|---|---|
| GET | `/api/v1/review/version` | `{"version": n}`: grows on every change, so the website knows when to reload |
| GET | `/api/v1/review/page?path=` | `{"path", "status", "canApprove", "comments"}`, read fresh from the files; `status` is `""` for a section overview |
| POST | `/api/v1/review/approve` | `{"path"}`: a draft or needs-rewrite page becomes approved (frontmatter, `last_reviewed`, track README row and progress line); `409 CONFLICT` otherwise |
| POST | `/api/v1/review/comments` | `{"path", "quote", "prefix", "suffix", "heading", "body"}` → `201` with the comment |
| PATCH | `/api/v1/review/comments/:id` | `{"path", "status": "open" \| "resolved"}` → the comment |
| POST | `/api/v1/review/comments/:id/messages` | `{"path", "by": "owner" \| "claude" \| "agy", "text"}` → `201` with the comment: one more turn in its conversation; a follow-up from the owner reopens a resolved comment |
| DELETE | `/api/v1/review/comments/:id?path=` | `204`; the file goes with its last comment |

A comment is `{"id", "quote", "prefix", "suffix", "heading", "body", "status", "createdAt", "resolvedAt", "thread"}`. `body` is the owner's first message; `thread` is the conversation after it, a list of `{"by", "text", "at"}` (always present, `[]` when empty). Times are UTC RFC3339, or `""`.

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
| `REVIEW_ENABLED` | off | `true` turns on the local review routes and watcher (F10); never on Render |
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
