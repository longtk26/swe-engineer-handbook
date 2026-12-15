# PRODUCT.md: SWE Engineer Handbook (website)

> Strategy for design decisions. Visual values live in DESIGN.md.
> Last reviewed: 2026-12-15

## 1. Product in one line

A public website where one engineer reads and reviews their own handbook of software engineering concepts (shared Basics, then AI, Frontend, Backend, DevOps), ordered like the roadmap.sh roadmaps, so they can refresh any topic in minutes.

## 2. Users

| Role | Who they are | Context of use | Expertise | Frequency |
|---|---|---|---|---|
| Owner | The engineer who writes and reviews the handbook | Desktop at a desk for long review sessions; phone for a quick refresh before an interview or a meeting (Inferred) | High | Several times a week (Inferred) |
| Visitor | Anyone with the link: other engineers, interviewers, people learning the same roadmap (Inferred) | Desktop or phone, arriving on one page from a shared link (Inferred) | Medium to high | Occasional |

Primary user: **Owner**. When needs conflict, the owner's review and reading flow wins.

## 3. Core journeys

Ranked by importance. Each line: trigger -> steps -> success state.

1. **Refresh a concept:** wants to recall a topic -> home -> track -> section -> concept page -> reads the TL;DR, answers the self-check, opens the answers -> knows the topic again.
2. **Review a draft:** a new page was written -> opens the track overview -> finds pages marked draft -> reads the page end to end, diagrams included -> decides to approve it or ask for changes. On the owner's machine (local review, [F10](docs/features/F10-local-review.md)) both happen on the page: Approve in the review bar, or highlight text and comment; claude or agy fix the comments and the page reloads with the fix. On the public site the decision is made in git.
3. **Read a section in order:** wants to study a whole section -> section overview -> first concept -> "next" link through every page of the section -> reaches the end of the section.
4. **Open a shared link:** a visitor gets a link to one concept -> reads it -> follows a Related link or the sidebar to a nearby concept.

## 4. Capabilities

New project: the user's agreed scope is the evidence until the API exists. Swap evidence for code paths once `apps/api` is built.

| Capability | Status | Evidence | Notes |
|---|---|---|---|
| List the tracks with their progress counts | Confirmed | User scope, 2026-12-04; `GET /api/v1/tracks` in [F06](docs/features/F06-handbook-website.md); counts from `concepts/*/README.md` | Seven tracks: Basics (topics every role shares, listed first), AI, Frontend, Backend, DevOps, DSA (coding interviews; its section overviews end with a problems table), System Design (design interviews; no roadmap link, it follows a book) |
| Track overview: sections, pages, roadmap group, Covers, status per page | Confirmed | User scope, 2026-12-04; `GET /api/v1/tracks/:track`; [F05](docs/features/F05-progress-tracking.md) | Not-started concepts are listed without a link; `↪` rows point to the page in another section or track |
| Section overview page with its diagram and grouped concepts | Confirmed | `GET /api/v1/pages/:track/:section`; [templates/section.md](templates/section.md) | |
| Concept page: frontmatter, TL;DR, prose, tables, code, diagrams, self-check answers in a fold-out, Related, References | Confirmed | `GET /api/v1/pages/:track/:section/:slug`; [templates/concept.md](templates/concept.md) | Code in Python, Bash, SQL, JS, Go, HTTP, YAML, JSON, HTML today |
| Page status shown on the page and in navigation (draft, needs rewrite, not started, covered elsewhere; approved pages show no status, owner decision 2026-12-04) | Confirmed | Frontmatter `status` for written pages ([F03](docs/features/F03-review-workflow.md)); the Status column of `concepts/*/README.md` for not-started and `↪` rows | Approved and `last_reviewed` are the owner's review data and are not shown |
| Review notes shown as callouts | Confirmed | `> [!NOTE]` format in [F03](docs/features/F03-review-workflow.md) | Rare; GitHub alert syntax |
| Diagrams as images | Confirmed | `.drawio.svg` files, `GET /api/v1/assets/*path`; [F04](docs/features/F04-diagrams.md) | Drawn on a light, transparent canvas with dark text |
| Open a diagram in a zoomable viewer | Confirmed | Owner request, 2026-12-04; `DiagramViewer` in `apps/web` | Click a diagram: a dialog with zoom (buttons, wheel, pinch, keys) and drag to move. Without JavaScript the click opens the SVG in a new tab |
| Sidebar navigation in roadmap order | Confirmed | User choice "calm docs reader", 2026-12-04 | |
| Previous and next page links | Inferred | Page response includes previous and next in F06 | Supports journey 3 |
| On-page table of contents from headings | Inferred | Page response includes headings in F06 | Long pages have seven to nine sections |
| Light and dark mode | Inferred | F06 plan | Follows the system setting |
| Manual light/dark switch, remembered between visits | Inferred | None beyond the dark-mode plan | Stored as a theme preference only |
| A not-started concept has its own address and says it isn't written yet | Inferred | Not-started rows in `concepts/*/README.md`; the page endpoint returns them with status and no body | Lets a sidebar entry or shared link land somewhere honest |
| Link from a page to its source file on GitHub ("Edit on GitHub") | Inferred | The repository goes to GitHub in W4 of F06 | Helps journey 2: the owner reviews on the site and edits in git |
| Search | Planned | F06 "Later" | Do not design now |
| Progress dashboard | Planned | F06 "Later" | Do not design now; the track overview already shows counts |
| Approve a page from the site | Confirmed, local only | Owner request, 2026-12-15; `POST /api/v1/review/approve` in [F10](docs/features/F10-local-review.md), only when `REVIEW_ENABLED` is on | Only on the owner's machine (`make run`, `make be` + `make fe`). Sets `approved` and `last_reviewed` and updates the track README. Never on the public site |
| Highlight text and leave review comments or questions, and have claude or agy answer and fix them from the page | Confirmed, local only | Owner request, 2026-12-15 ("I will not run any command, just interact on the UI"; "could I talk with it in that window too?"); `/api/v1/review/comments`, `reviews/*.json` and the comment agent's `/api/review/fix` in F10 | Only the owner, only on their machine. A conversation in the comment's own card: Ask answers, Fix page changes the page. Not visitor comments |
| Quiz mode | Planned | Feature ideas in [docs/features/README.md](docs/features/README.md) | Do not design now |
| Accounts, login, personal settings beyond theme | Absent | User decision: public, no login, 2026-12-04 | Do not design |
| "My experience" section on concept pages | Absent | Owner decision, 2026-12-04: pages hold only what helps the reader understand fast | Removed from the template and every page |
| Visitor comments, likes, ratings, newsletter, analytics banners | Absent | Not in scope | Do not design. The owner's local review comments (above) are not shown to visitors |
| Editing content on the site | Absent | F06 rule: the public site never changes the Markdown | Do not design. Local review changes only a page's status; the text changes come from claude or agy |

## 5. Surfaces & register

| Surface | Stack | Register | Primary role | Priority |
|---|---|---|---|---|
| Handbook reader (home, track, section, concept pages) | Next.js (`apps/web`) | product | Owner | 1 |

There is no marketing site. The home page is the table of contents, not a pitch.

## 6. Personality

| Is | Is not |
|---|---|
| Calm | Empty, sleepy, low-contrast |
| Clear | Simplistic, dumbed down |
| Studious | Academic, stiff, jargon for its own sake |
| Honest | Polished to hide gaps (drafts and missing pages are shown as they are) |

## 7. References & anti-references

| Learn from | What exactly |
|---|---|
| Long-form technical documentation sites (Inferred) | A left sidebar that mirrors the content tree, a right-hand "on this page" list, previous and next links at the bottom |
| Printed reference books (Inferred) | Comfortable line length, quiet page furniture, figures that sit in the text with a caption |
| The roadmap.sh roadmaps | A clear reading order through a large topic; you always know where you are in the whole |

| Avoid | Why |
|---|---|
| Course and learning platforms with streaks, badges and progress nags | The owner reviews on their own schedule; gamification adds noise to a reference |
| Blog-style layouts with hero images and cards | A handbook is navigated, not scrolled through for discovery |
| Dense developer dashboards | Reading needs air; the site is for understanding, not monitoring |

## 8. Design principles

1. **Reading comes first.** Text, code and diagrams are comfortable to read for a long session. Wins over showing more on one screen.
2. **Always know where you are.** Track, section and page position are visible on every page, in roadmap order. Wins over a minimal, chrome-free page.
3. **Show the true state.** Draft, needs-rewrite and not-started pages are labelled plainly and never dressed up as finished. Wins over making the handbook look complete.
4. **The content shapes the site.** Every page uses the same template, so the site renders it consistently and adds no layout of its own per page. Wins over custom, per-page design.
5. **Fast and light.** Pages load quickly on a phone and work without client-side JavaScript for reading. Wins over interactive flourishes.

## 9. Constraints

- **Accessibility:** WCAG 2.2 AA in both light and dark mode (Inferred). The site is fully usable from the keyboard, and fold-out answers work with a screen reader.
- **Locales:** English only, left to right. Dates written as `YYYY-MM-DD`, as in the frontmatter.
- **Regulation and trust:** none. The site is public, so it must never show the owner's private notes beyond what the Markdown holds, and never offers a control that writes to the repository: those exist only in local review (F10).
- **Platforms and performance:** current desktop and mobile browsers; pages are server-rendered on Vercel; a phone on a slow network is the performance target (Inferred).
- **Existing brand:** none; there is no logo. Diagrams already use a fixed calm palette by role ([F04](docs/features/F04-diagrams.md)), and the site must sit well next to it.
- **Content format:** Markdown files in this repository are the source of truth. The site cannot require extra fields or markup in the pages.

## 10. Content facts

The UI may show only what comes from the Markdown files and the counts derived from them (pages per status, per track). No other numbers, quotes or claims.

- The site's display name is "SWE Handbook" (owner, 2026-12-04): the header logo and the page titles use it.
- TODO(user): whether to show the owner's name or a link to their profile in the footer.

## 11. Open questions & mismatches

- The API host (Render, Fly.io or Railway) is chosen at deploy time (W4); it doesn't affect the design.
- Search, progress dashboard and quiz mode are Planned. They get a design when they are scheduled. Review actions are designed for local review only (F10).
- Status emoji in the Markdown tables (⬜ 📝 🔁 ✅ ↪) are for reading in an editor. The site shows status from the frontmatter with its own labels and icons, so the emoji are not rendered as icons.
