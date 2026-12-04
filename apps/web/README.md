# Handbook web

The public reader for the handbook: Next.js 16 (App Router, Cache Components), Tailwind 4 and shadcn/ui, styled by the root `DESIGN.md`. It reads everything from the Go API in `../api` and never changes the Markdown. Plan and API contract: [F06](../../docs/features/F06-handbook-website.md).

## Run

From the repository root, with the API running (`make be`):

```bash
make fe          # dev server on http://localhost:3000
make build       # production build (prerenders every page from the API)
make check       # typecheck + lint
```

Environment (see `.env.example`):

| Variable | Default | Used for |
|---|---|---|
| `HANDBOOK_API_URL` | `http://127.0.0.1:8090` | Server-side API calls and the `/assets/*` rewrite |
| `HANDBOOK_REPO_URL` | unset | "Edit on GitHub" and links to repository files; hidden when unset |

## Layout

| Path | What |
|---|---|
| `src/app/` | Routes: `/`, `/[track]`, `/[track]/[section]`, `/[track]/[section]/[slug]` |
| `src/features/handbook/api/` | Cached API client (`'use cache'`, 10-minute revalidation) |
| `src/features/handbook/lib/markdown/` | unified pipeline: GFM, sanitize, Shiki, link rewriting, figures, callouts |
| `src/features/handbook/components/` | Shell, sidebar, page header, article, pager, theme switch |
| `src/components/ui/` | shadcn/ui primitives (never edited by hand) |

## Rules

- Reading works without JavaScript: pages render on the server, the theme is a cookie plus a server action, and the dynamic pages set `instant = false` rather than wrap content in Suspense.
- Pages fetch in Server Components, not React Query (a documented deviation from `nextjs-skills`).
- pnpm only.
