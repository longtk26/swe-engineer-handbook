# F06 Handbook website

| Status | Related features |
|---|---|
| In progress | [F01 Handbook structure](F01-handbook-structure.md), [F02 Concept page template](F02-concept-template.md), [F04 Diagrams](F04-diagrams.md), [F05 Progress tracking](F05-progress-tracking.md), [F08 DSA and coding interviews](F08-dsa-and-coding-interviews.md), [F10 Local review](F10-local-review.md) |

## In short

A public website for reading the handbook: browse tracks, sections and concept pages with their diagrams, in a calm documentation-style layout. The Markdown files in this repository stay the source of truth; the website only reads them.

## Why

Reading Markdown in an editor works, but a website is nicer for reviewing knowledge: a sidebar that follows the track order, rendered diagrams and code, an on-page table of contents, dark mode, and access from any device.

## How it works

![The Next.js site calls the Go API, which reads the Markdown and keeps a page index in Postgres](diagrams/website-architecture.drawio.svg)

Pushing to GitHub redeploys both apps, so the site always shows what's in the repository.

| Part | Technology | Hosted on | Job |
|---|---|---|---|
| Web | Next.js (App Router), shadcn/ui, Tailwind | Vercel | Renders pages; calls the API from the server, so the browser only talks to the site |
| API | Go, Gin, Uber Fx, GORM (from the `feat/go-gin` template) | Render, Fly.io or Railway (chosen at deploy time) | Reads the Markdown and diagrams at startup, serves them as JSON under `/api/v1` |
| Database | Postgres | Neon (through Vercel) | Holds the page index (track, section, title, status, headings); later also search and progress data |
| Content | Markdown + `.drawio.svg` | Copied into the API's container image | The handbook itself; edited in git as today |

**Decisions made (2026-12-04):**

- **First version: reader only.** Progress dashboard, search and quiz mode come later. Review actions (approve, comments) exist only on your machine: [F10](F10-local-review.md).
- **Public, no login.** The template's users and auth modules are removed.
- **Markdown is the source of truth.** Postgres stores only data derived from it, or data that isn't content.
- **Look: a calm docs reader.** Quiet, readable, sidebar navigation, light and dark mode. Written down in `PRODUCT.md` and `DESIGN.md` at the repository root.

### Repository layout

```
swe-engineer-handbook/
├── concepts/ docs/ templates/   the handbook (unchanged)
├── PRODUCT.md  DESIGN.md        design standard for the website
└── apps/
    ├── api/                     Go Gin API (from the feat/go-gin template)
    └── web/                     Next.js site
```

### API (first version)

| Method and path | Returns |
|---|---|
| `GET /api/v1/tracks` | All tracks with their sections and progress counts |
| `GET /api/v1/tracks/:track` | One track: sections, pages, statuses (the track README as data) |
| `GET /api/v1/pages/:track/:section/:slug` | One page: frontmatter, Markdown body, headings, previous and next page. A not-started concept comes back with `body: null`; a `↪` row is 404 |
| `GET /api/v1/pages/:track/:section` | A section overview page (`body: null` when the section has no folder yet) |
| `GET /api/v1/assets/*path` | An image next to a page (`.svg`, `.png`, `.jpg`, `.gif`, `.webp`), path relative to `concepts/` |
| `GET /health` | `ok` |

**How the API reads the handbook.** On every start it reads the root README (tracks, in order), each track README (sections and every concept, written or not) and each written page, then replaces the page index in Postgres in one transaction. A page's frontmatter wins over the README for status, title and group. `↪` labels such as `↪ Backend 04 Git` are turned into links to the page, or to the section when no page matches. A broken link or bad frontmatter is logged as a warning and doesn't stop the start.

The web app renders the Markdown itself (GitHub-flavoured Markdown, code highlighting, `<details>` answers, relative image links rewritten to the assets endpoint). Every page is prerendered at build time and refreshed from the API every 10 minutes. Reading works without JavaScript, the theme switch included; scripts only add the copy buttons, the mobile menu and the highlighted "On this page" entry.

### Run it locally

**To read it, with only Docker:** `make run` from the repository root (`compose.yaml`). It starts Postgres, the API, the website on http://localhost:3100, and interview practice ([F07](F07-interview-practice.md)) on http://localhost:8765, and waits until all of them answer. The first run builds the images (a few minutes); after that, the website's container rebuilds its pages from the API each time it starts (about a minute). `make logs` follows them; `make stop` ends them and keeps the database.

The API container reads `concepts/` and `README.md` from your working folder when it starts, so after editing a page run `docker compose restart api web`.

**To work on the code:** in two terminals, with Docker, Go, [golang-migrate](https://github.com/golang-migrate/migrate) (`brew install golang-migrate`) and pnpm:

```bash
make be   # Postgres in Docker (port 5433), migrations, then the API on http://127.0.0.1:8090
make fe   # the website on http://localhost:3100, reading from that API
```

The API reads the Markdown once when it starts, so restart `make be` after editing a page. `make help` lists the other targets (`db-stop`, `check`, `test`, `build`).

### Deploy

| Part | Where | How it updates |
|---|---|---|
| API (`apps/api`) | Render, free web service in Singapore, from `render.yaml` | Docker image with the content baked in; rebuilt on a push to `main` that touches `apps/api/`, `concepts/` or `README.md`, after CI passes |
| Database | Neon (created from Vercel's Storage tab), Singapore | The API replaces the page index on every start |
| Web (`apps/web`) | Vercel, functions in `sin1` (`apps/web/vercel.json`) | Rebuilt on every push; pages refresh from the API every 10 minutes |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | Lint, unit and integration tests, Docker build, web typecheck and lint |

First deploy, in this order (the web build reads the API, and the API needs the database):

1. **Push** `main` to `github.com/longtk26/swe-engineer-handbook`.
2. **Neon.** In Vercel: Storage > Create Database > Neon, region Singapore (`aws-ap-southeast-1`). Copy the direct connection string (`DATABASE_URL_UNPOOLED`, host without `-pooler`, `sslmode=require`).
3. **Render.** New > Blueprint > the repository. Paste the Neon string as `DATABASE_URL`. Wait for the deploy, then open `https://<service>.onrender.com/health` (`ok`).
4. **Vercel.** Add New > Project > the repository, Root Directory `apps/web`. Environment variables: `HANDBOOK_API_URL=https://<service>.onrender.com` and `HANDBOOK_REPO_URL=https://github.com/longtk26/swe-engineer-handbook`. Deploy.

Things to know:

- The free Render service sleeps after 15 minutes without requests and takes about a minute to wake. Readers get cached pages from Vercel meanwhile; only builds and the 10-minute refreshes wait for it.
- After a content push, Vercel can build before Render has finished deploying the new content. Those pages catch up at the next 10-minute refresh.
- Every page request reaches the API from Vercel's servers, so the API's per-IP limit (100 requests per second) is in practice one budget for the whole site. Caching keeps traffic far below it: a full build makes about 280 requests in 11 seconds.

## Rules

- Follow the skills: `product-design` for `PRODUCT.md` and `DESIGN.md`, `nextjs-skills` for `apps/web`, `gin-skills` for `apps/api`.
- The website never changes the Markdown in the first version.
- Content and code change separately: a new page needs no code change.

## Next steps

| Milestone | Scope |
|---|---|
| W0 Design standard ✓ | `PRODUCT.md` and `DESIGN.md` with the product-design skill, linted, reviewed by a fresh agent |
| W1 API ✓ | Bootstrap `apps/api` from the template, drop auth, content module (Markdown loader, page index in Postgres, endpoints), tests |
| W2 Web ✓ | Bootstrap `apps/web`, apply `DESIGN.md` tokens, layout shell (header, sidebar, content, on-page contents), home, track, section and concept pages, light and dark mode |
| W3 Local stack ✓ | Postgres in Docker Compose, `make be` and `make fe` at the repository root |
| W4 Deploy (in progress) | API Dockerfile, GitHub repository, Neon database, API on Render, Fly.io or Railway, web on Vercel, CI for lint and tests |

Later: progress dashboard ([F05](F05-progress-tracking.md) on the web), search, quiz mode. Review from the UI is local only ([F10](F10-local-review.md)).
