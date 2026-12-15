---
version: alpha
name: "Handbook Reader"
description: "A calm, studious documentation reader for one engineer's handbook: paper-like light mode, quiet dark mode, one blue accent."
colors:
  background: "#FAFAF7"
  background-dark: "#13161B"
  foreground: "#1C2230"
  foreground-dark: "#E4E7EC"
  card: "#FEFEFC"
  card-dark: "#191D23"
  card-foreground: "#1C2230"
  card-foreground-dark: "#E4E7EC"
  popover: "#FEFEFC"
  popover-dark: "#1C2027"
  popover-foreground: "#1C2230"
  popover-foreground-dark: "#E4E7EC"
  primary: "#2D58A6"
  primary-dark: "#8EAEEB"
  primary-foreground: "#FAFAF7"
  primary-foreground-dark: "#10213F"
  secondary: "#EAF0FA"
  secondary-dark: "#1C2638"
  secondary-foreground: "#1F3B70"
  secondary-foreground-dark: "#C9D7F3"
  muted: "#F1F1EC"
  muted-dark: "#1C2027"
  muted-foreground: "#575E6C"
  muted-foreground-dark: "#9AA2AF"
  accent: "#ECEBE4"
  accent-dark: "#252A33"
  accent-foreground: "#1C2230"
  accent-foreground-dark: "#E4E7EC"
  warning: "#7D4C00"
  warning-dark: "#E6C06A"
  warning-soft: "#FBF1DC"
  warning-soft-dark: "#2C2412"
  destructive: "#B42318"
  destructive-dark: "#F2A39B"
  border: "#E2E2DA"
  border-dark: "#2A2F37"
  ring: "#2D58A6"
  ring-dark: "#8EAEEB"
  figure: "#FEFEFC"
  figure-dark: "#E5E7E1"
  figure-foreground: "#1C2230"
  figure-foreground-dark: "#1C2230"
typography:
  display-lg:
    fontFamily: "Source Serif 4"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "Source Serif 4"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.25
  title-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.4
  body-lg:
    fontFamily: "IBM Plex Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.7
  body-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.3
  code-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  numeric:
    fontFamily: "IBM Plex Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.3
    fontFeature: "tnum"
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
rounded:
  sm: 4px
  md: 6px
  lg: 10px
  full: 9999px
motion:
  fast:
    duration: 120ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  standard:
    duration: 200ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body-lg}"
  page-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.foreground-dark}"
    typography: "{typography.body-lg}"
  site-header:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body-md}"
    height: 56px
  site-header-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.foreground-dark}"
    typography: "{typography.body-md}"
    height: 56px
  sidebar-link:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px 12px
  sidebar-link-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.muted-foreground-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px 12px
  sidebar-link-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px 12px
  sidebar-link-active-dark:
    backgroundColor: "{colors.accent-dark}"
    textColor: "{colors.accent-foreground-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px 12px
  toc-link:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.label-md}"
  toc-link-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.muted-foreground-dark}"
    typography: "{typography.label-md}"
  toc-link-active:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
    typography: "{typography.label-md}"
  toc-link-active-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.primary-dark}"
    typography: "{typography.label-md}"
  link:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
  link-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.primary-dark}"
  tldr:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.lg}"
    padding: 16px 20px
  tldr-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.card-foreground-dark}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.lg}"
    padding: 16px 20px
  inline-code:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.code-md}"
    rounded: "{rounded.sm}"
    padding: 1px 5px
  inline-code-dark:
    backgroundColor: "{colors.muted-dark}"
    textColor: "{colors.foreground-dark}"
    typography: "{typography.code-md}"
    rounded: "{rounded.sm}"
    padding: 1px 5px
  code-block:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.code-md}"
    rounded: "{rounded.lg}"
    padding: 16px
  code-block-dark:
    backgroundColor: "{colors.muted-dark}"
    textColor: "{colors.foreground-dark}"
    typography: "{typography.code-md}"
    rounded: "{rounded.lg}"
    padding: 16px
  figure:
    backgroundColor: "{colors.figure}"
    textColor: "{colors.figure-foreground}"
    rounded: "{rounded.lg}"
    padding: 16px
  figure-dark:
    backgroundColor: "{colors.figure-dark}"
    textColor: "{colors.figure-foreground-dark}"
    rounded: "{rounded.lg}"
    padding: 16px
  figure-caption:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.label-md}"
  figure-caption-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.muted-foreground-dark}"
    typography: "{typography.label-md}"
  self-check:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.lg}"
    padding: 12px 16px
  self-check-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.card-foreground-dark}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.lg}"
    padding: 12px 16px
  callout-note:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 12px 16px
  callout-note-dark:
    backgroundColor: "{colors.warning-soft-dark}"
    textColor: "{colors.warning-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 12px 16px
  badge-draft:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  badge-draft-dark:
    backgroundColor: "{colors.secondary-dark}"
    textColor: "{colors.secondary-foreground-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  badge-needs-rewrite:
    backgroundColor: "{colors.warning-soft}"
    textColor: "{colors.warning}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  badge-needs-rewrite-dark:
    backgroundColor: "{colors.warning-soft-dark}"
    textColor: "{colors.warning-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  badge-not-started:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  badge-not-started-dark:
    backgroundColor: "{colors.muted-dark}"
    textColor: "{colors.muted-foreground-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 2px 8px
  progress-count:
    backgroundColor: "{colors.card}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.numeric}"
  progress-count-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.muted-foreground-dark}"
    typography: "{typography.numeric}"
  track-row:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 16px 20px
  track-row-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.card-foreground-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 16px 20px
  pager-link:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 12px 16px
  pager-link-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.card-foreground-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 12px 16px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 8px 14px
  button-primary-dark:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.primary-foreground-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 8px 14px
  button-ghost:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    size: 36px
  button-ghost-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.foreground-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    size: 36px
  menu:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.popover-foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 4px
  menu-dark:
    backgroundColor: "{colors.popover-dark}"
    textColor: "{colors.popover-foreground-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 4px
  error-state:
    backgroundColor: "{colors.card}"
    textColor: "{colors.destructive}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 16px 20px
  error-state-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.destructive-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 16px 20px
  sidebar-link-hover:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px 12px
  sidebar-link-hover-dark:
    backgroundColor: "{colors.muted-dark}"
    textColor: "{colors.foreground-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 6px 12px
  card-hover:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
  card-hover-dark:
    backgroundColor: "{colors.muted-dark}"
    textColor: "{colors.foreground-dark}"
  blockquote:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.body-lg}"
  blockquote-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.muted-foreground-dark}"
    typography: "{typography.body-lg}"
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
  divider-dark:
    backgroundColor: "{colors.border-dark}"
    height: 1px
  focus-ring:
    backgroundColor: "{colors.ring}"
    width: 2px
  focus-ring-dark:
    backgroundColor: "{colors.ring-dark}"
    width: 2px
---

## Overview

| Surface | Design read | Register | Variance / Motion / Density | Foundation |
|---|---|---|---|---|
| Handbook reader (`apps/web`) | Reading this as: a documentation reader for one engineer reviewing their own knowledge, with a calm and studious language, leaning toward shadcn/ui with a book-like serif for titles, a plain sans for text, and paper-toned surfaces. | product | 2 / 2 / 4 | shadcn/ui (Next.js), restyled by these tokens |

The dials start from the editorial preset (6 / 4 / 3), because reading long text is the main job (principle 1). Variance drops to 2: every page is the same template (principle 4), so placement never changes. Motion drops to 2: only feedback and state changes move (principle 5). Density rises to 4: a sidebar and an "On this page" list sit next to the text, so you always know where you are (principle 2).

The look is a quiet book page. Warm off-white paper, ink-coloured text, one muted blue for links and the current position, and serif titles that make a page feel like a chapter. Status colours appear only where a page's state is shown, because "show the true state" (principle 3) needs them to stand out from everything else.

## Colors

- **Paper and ink.** `background` is a warm off-white and `foreground` a blue-tinted near-black, so long reading is easy on the eyes. Pure white and pure black are never used for large surfaces.
- **One accent.** `primary` (muted blue) marks links, the active "On this page" entry, the TL;DR box's left rule and the focus ring. It matches the blue that diagrams use for steps ([F04](docs/features/F04-diagrams.md)), so the site and its figures look like one system. `secondary` is a pale tint of it, used only for the draft badge. `accent` is a neutral warm tint that marks the current page in the sidebar, so "where you are" never looks like a status.
- **Meaning colours** carry review state only, and only for unfinished pages: approved is a page's normal state and is never labelled, because it means nothing to a visitor (owner decision, 2026-12-04). `warning` = the owner asked for changes (the needs-rewrite badge and review notes), `muted` = not started, `secondary` = draft. `destructive` is kept for real errors (a page that failed to load). Status is never shown by colour alone: every badge has an icon and a text label (see Components).
- **Figures.** Diagrams are drawn with dark text on a transparent canvas. They always sit on the `figure` surface, which stays light in dark mode (`figure-dark`, a softened off-white), so diagrams are never inverted or re-coloured.
- **Dark mode.** Every role has a `-dark` twin (`figure-foreground-dark` equals `figure-foreground`, because the figure surface stays light). With no saved choice, the dark values apply through a `prefers-color-scheme: dark` media query, so dark mode works without JavaScript. The header switch saves `theme=light|dark` in a cookie; the server reads it and puts `class="light"` or `class="dark"` on `<html>`, which overrides the media query (a theme preference only, not personal data). Light mode is designed first. Dark mode keeps the same hierarchy: anything that stands out in light stands out in dark. `primary` keeps its hue and only gets lighter.
- **shadcn mapping.** shadcn's `--input` uses `border`, and `--card`/`--popover` use the roles of the same name. Colours map to CSS variables as in the product-design skill's token mapping.

## Typography

- **Source Serif 4** for the page title (`display-lg`) and section headings (`headline-md`). A serif makes a concept page read like a chapter of a book, which fits "studious" without being academic. It is used only for these two levels.
- **IBM Plex Sans** for everything else: article text (`body-lg`), sidebar and interface text (`body-md`), sub-headings (`title-md`), badges, captions and the table of contents (`label-md`). It is clear at small sizes and has a technical feel without being cold.
- **IBM Plex Mono** (`code-md`) for inline code and code blocks. It belongs to the same family as the text face, so code inside a sentence doesn't jump out.
- **Line length:** article prose is at most 66 characters wide, centered inside the reading column. Tables, code blocks, diagrams, self-check cards and related links share the same left and right edges as the text, so the page reads as one straight column; a table or code block wider than that scrolls sideways inside itself, never the page.
- **Hierarchy:** use weight and colour before size. Heading levels in a page: `#` = `display-lg`, `##` = `headline-md`, `###` = `title-md`. A `####` or deeper heading is demoted: shown as bold `body-lg` text, without an anchor and not listed in "On this page".
- **Numbers:** counts of pages ("8 of 92 pages written") use `numeric` (tabular figures), so they line up across track rows.
- Fonts are loaded with `next/font` (self-hosted, `display: swap`), Latin subset, with only the weights in the tokens.

## Layout

- **Three columns at 1280 px and wider:** sidebar (280 px), article (a 66-character column centered in the remaining space; tables, code and diagrams keep to the same edges), and the "On this page" list (220 px) on the right. A desktop Focus mode toggle (and `[` shortcut) collapses the sidebar for distraction-free reading. **1024 to 1279 px:** the right "On this page" column hides and a collapsible inline "On this page" disclosure appears above the article; sidebar and article remain. **Under 1024 px:** the sidebar becomes a sheet opened from a menu button in the header (with a track switcher at its top so phone readers can switch tracks without returning home), the inline "On this page" disclosure sits above the article, and the article takes the full width with `lg` side padding. Nothing breaks at 360 px wide.
- **Header** (56 px, sticky): site name in `IBM Plex Sans` (home link), track switcher (Basics, AI, Frontend, Backend, DevOps), desktop Focus mode toggle on docs pages, and theme switch. Separated from the page by a `divider`, with a subtle 2 px `primary` CSS scroll-progress hairline on long article pages (zero JS, respects reduced motion).
- **Sidebar:** the current track's sections in roadmap order, each section expandable to its pages with a compact written/total count (`numeric`, tabular figures); the current section is open, the current page highlighted. Not-started pages appear in muted text without a link, so the sidebar shows the whole roadmap honestly (principle 3). It scrolls on its own and keeps the current page in view.
- **Article top:** breadcrumbs (track › section), the title, then one quiet meta line: the status badge (unfinished pages only), the roadmap group, reading time derived from word count, section position (`2 of 4`), and quick jump links to `Pitfalls` or `Self-check` when present on the page. The `last_reviewed` date is not shown.
- **Article bottom:** previous and next page links (two `pager-link`s with directional arrows side by side, stacked under 640 px), then "Edit on GitHub" as a plain link.
- **Spacing rhythm:** an 8 px base with a 4 px half step (`spacing` tokens). Paragraphs are `lg` apart, major `##` sections are `3xl` apart with a subtle top hairline after the first section, and a figure has `xl` above and below.
- **Touch targets:** on touch screens (`pointer: coarse`) every link and button in the header, sidebar, breadcrumbs, pager and "On this page" list is at least 48 px tall (sidebar links get `min-height: 48px`, ghost buttons grow to 48 px). With a mouse, the token sizes apply (sidebar links about 34 px, ghost buttons 36 px). Links inside running text are exempt, as WCAG allows.

## Elevation & Depth

Flat by default. Surfaces are separated by tone and 1 px `border` lines, not shadows: `background` < `card` (track rows, pager links, self-check) < `popover` (menus, the mobile sidebar sheet). Only the sheet and menus get a shadow, small and tinted toward `foreground` at low opacity, so they read as floating above the page. In dark mode, the steps between surfaces come from lighter tones, not shadows.

## Shapes

- Radius family: `sm` (inline code), `md` (buttons, sidebar links), `lg` (boxes: TL;DR, code blocks, figures, self-check, callouts, cards), `full` (badges and progress bars). A box nested inside another box takes the outer radius minus the padding.
- Icons: **Lucide** (shadcn's default set), 16 px in text and badges, 20 px in the header, 1.75 stroke. No other icon set and no emoji as icons.
- Status icons: draft = `pencil-line`, needs rewrite = `rotate-ccw`, not started = `circle-dashed`, covered elsewhere = `corner-down-right`.

## Motion

- What moves: the fold-out answers open and close (`standard`), the sidebar section expands (`standard`), the mobile sheet slides in (`standard`), and hover and focus colour changes (`fast`). Nothing else moves.
- Only `opacity`, `transform` and `grid-template-rows` (for the fold-outs) are animated. Never `transition: all`.
- With `prefers-reduced-motion: reduce`, every movement becomes an instant change; colour fades of `fast` or less are kept.
- No scroll-triggered animations, no loading animations on content that has a known shape (skeletons are static blocks).

## Voice & Content Strategy

- The site adds very little text of its own; the Markdown speaks. Site text is plain, short and in the same voice as the handbook: second person, present tense, no hype.
- Labels: "On this page", "Previous", "Next", "Edit on GitHub", "Answers" (the fold-out summary comes from the Markdown).
- Status labels: "Draft", "Needs rewrite", "Not started", "Covered in <section>". The Markdown's status emoji are not shown as icons.
- Empty states say what's true and what's next. A track with no pages: "No pages yet. This track starts after the others." A not-started concept (direct link): the title, the not-started badge, "Not written yet." and a link back to its section. The API returns these concepts with no body (PRODUCT.md capability).
- Error states say what happened and what to do: "This page couldn't be loaded. Reload it, or go back to the section." Never a raw error code.
- Dates: `YYYY-MM-DD`, as in the frontmatter. Counts say how much is written: "8 of 92 pages written". Review states (approved, draft) stay out of counts.
- Banned in site copy: elevate, seamless, unleash, supercharge, journey, unlock; em dashes and en dashes (use a colon, comma or parentheses).

## Components

Only what the confirmed capabilities in PRODUCT.md need. Every data view has loading, empty and error states. Pages are server-rendered, so "loading" means a route transition.

**Hover:** sidebar links use `sidebar-link-hover`; track rows and pager links use `card-hover` plus a `primary` title; ghost buttons use `muted`. Hover never changes size or position. **Disabled:** the reader has no disabled controls (a missing previous or next page leaves an empty slot rather than a greyed button). If one is ever needed it uses `muted-foreground` text, no hover, and `aria-disabled`.

- **site-header:** site name in `IBM Plex Sans`, track switcher (links, the current track marked with `aria-current` and a 2 px `primary` underline), optional Focus mode toggle (`button-ghost`, desktop docs pages, progressive enhancement), theme switch (`button-ghost` with a sun or moon icon and an accessible label), and a 2 px `primary` scroll-progress hairline on article pages. Under 1024 px it also has the menu button for the sidebar sheet.
- **sidebar** (`sidebar-link`, `sidebar-link-active`): track title in `IBM Plex Sans`, sections as expandable groups with compact written/total counts (`numeric`), pages as links with a small status icon on the right for draft and needs rewrite (approved is the normal state and gets no icon). Not-started pages are muted text with the not-started icon, linking to their "Not written yet" page. Every icon has a visually hidden text label ("Draft") and a `title` tooltip, so the status is never colour or shape alone. Inside the mobile sheet, a compact track switcher sits at the top. Loading: static skeleton rows. Empty track: the empty-state sentence above. Error: one line in `destructive` with a "Reload" link to the same URL.
- **breadcrumbs:** track › section, `label-md`, `muted-foreground`, links in `primary` on hover.
- **status badge** (`badge-draft`, `badge-needs-rewrite`, `badge-not-started`): icon + label, never colour only. Used in the page meta line and the track overview table. Approved pages get no badge; a table column with only approved pages is left out.
- **tldr:** the Markdown's leading `> **TL;DR:**` quote, rendered as a `card` box with a 1 px `border`, a 3 px `primary` left rule, a quiet `TL;DR` label header and `rounded.lg`. Only the first blockquote that starts with "TL;DR" gets this style.
- **blockquote:** any other quote: a 3 px `border` left rule, `muted-foreground` text, italic only when the Markdown says so.
- **prose:** headings with anchor links (a `#` that appears on hover and on focus), subtle top hairlines before subsequent `##` sections, tables with a tinted `thead`, first-column emphasis and a `border` rule under the header row and between rows (no zebra stripes), lists, links in `primary` with an underline offset of 3 px. `## Pitfalls` lists get a quiet warning left accent per item; `## Related` renders as a compact 2-column link grid; `## References` renders in tighter `body-md` footnote style.
- **code-block:** `muted` background with a 1 px `border`, `code-md`, a top bar showing the language label on the left and a wrap-lines toggle plus copy button (`button-ghost`, shows "Copied" for 2 seconds) on the right. Syntax colours start from Shiki's `github-light` and `github-dark-dimmed` themes, applied to text colour only. Their defaults fail 4.5:1 on `muted` for some tokens (variables, keywords, tags and comments in light; comments in dark), so W2 overrides each failing colour with a darker (light) or lighter (dark) version of the same hue and checks every token colour with a contrast script before shipping. Long lines scroll inside the block unless wrapped.
- **figure:** the diagram on the `figure` surface with `rounded.lg`, `lg` padding, `cursor-zoom-in` and a subtle corner expand hint; the sentence after the image becomes the caption (`figure-caption`), placed below the box on the page `background`, never inside the light figure surface. The image keeps its alt text, and the surface forces `color-scheme: light` so a diagram never turns dark. Clicking opens the **diagram viewer**; without JavaScript, or with a modifier key, it opens the SVG in a new tab. Error (asset missing): the alt text in a dashed `border` box.
- **diagram-viewer:** a dialog almost the size of the screen (`popover` surface, `rounded.xl`). Header: the alt text as title (`body-md`, semibold, one line), then ghost icon buttons: zoom out, the zoom level (`label-md`, tabular), zoom in, fit, open in a new tab, close; each 48 px on touch screens. Body: the diagram on the light `figure` surface, moved with drag and zoomed with the wheel, a pinch, double-click or the `+` `-` `0` keys and arrows (50% to 800%). Footer: one `label-md` line with those controls. Escape closes it and focus returns to the diagram.
- **self-check:** when `## Self-check` has an ordered list of questions paired with `<details><summary>Answers</summary>` containing a matching ordered list, each question renders as its own native `<details>` active-recall card (numbered question in `<summary>`, answer revealed independently without spoiling the rest), plus a progressive-enhancement "Reveal all / Hide all" toggle. Unmatched `<details>` blocks fall back to the standard `card` fold-out. Native `<details>`, so it works without JavaScript and with screen readers.
- **callout-note:** owner review notes (`> [!NOTE]`) in `warning-soft` with a `message-square` icon and the label "Review note". Other GitHub alerts (`[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) are not used in the handbook today; if one appears it renders as a `blockquote` with its label in bold, until it gets its own style.
- **on-this-page** (`toc-link`, `toc-link-active`): `##` and `###` headings with visual hierarchy between levels; the heading in view is marked in `primary` with a 2 px left rule. Hidden for pages with fewer than three headings. Under 1280 px, rendered as a native collapsible `<details>` bar above the article.
- **pager-link:** "Previous" or "Next" with directional arrow icons in `label-md` `muted-foreground`, the page title below in `body-md`. A missing side leaves an empty slot, so "Next" stays on the right.
- **track-row** (home page): track name, a one-line description from the track README, and the `progress-count` text ("8 of 92 pages written"). No progress bar: counts carry the meaning, and a bar would add a status that is told apart by colour alone. One row per track, stacked, not a grid of cards. Empty track (DevOps): "No pages yet" in place of the counts.
- **track overview table:** one table per section with a progressive-enhancement filter (`All`, `Written`, `Needs review`) above the sections so readers can hide not-started rows when reviewing; columns Concept, Group, Covers, Status; not-started rows unlinked and in `muted-foreground`; `↪` rows link to where the topic is covered.
- **review-bar** (local review only, [F10](docs/features/F10-local-review.md)): a `card` box with a 1 px `border` and `rounded.lg` between the page header and the article, in the reading column. One line: a `message-square-text` icon and "Review" (`label-md`, semibold), the status badge (or "Approved" with a check icon in `muted-foreground`), the open and resolved counts (`label-md`, tabular), and an **Approve** `button-primary` on the right for draft and needs-rewrite pages. Approve asks once inline ("Approve this page?" with Cancel and Approve; it says how many comments stay open). A `label-md` hint below says how to comment. A fix row follows: **Fix page for all N open comments** (`button-secondary`) and the brain-picker; while a run goes, a spinning `loader-circle` (still under reduced motion), what the agent is doing, and a tabular timer; after it, "claude replied:" and the run's summary, or the error in `destructive`. When the comment agent is off, one `muted-foreground` line says how to start it. Comments sit in a native `<details>` ("Comments (n)", open when any is open), open ones first, resolved ones at 75% opacity. Loading: the line without counts. Error: one `label-md` line in `destructive` with "Dismiss". Disabled: buttons while a write is in flight.
- **review-highlight:** the text of an open comment, painted with the CSS Custom Highlight API (the DOM is never changed): a `warning-soft` background mixed with a little `warning` and a 2 px `warning` underline; the comment in focus gets a stronger mix. Warning, because a comment asks for a change (Colors). Clicking the text opens its comment card. Browsers without the API still list the comments in the bar.
- **brain-picker** (local review only): a two-way toggle for who answers, claude or agy, in a 1 px `input` border with `rounded.md`. The picked side is `primary` on `primary-foreground`, the other `muted-foreground`. `label-md`, or 12 px in the comment card to match its extra-small buttons. One choice for the composer, the card and the review bar, remembered by the browser. Hidden when only one CLI is installed: the Ask button already names it.
- **comment-composer** and **comment-card:** a `popover` box (`rounded.lg`, 1 px `border`, `shadow-md`, 400 px wide, kept inside the window) under the selection. The composer shows the quoted text with a 3 px `warning` left rule and a textarea ("Ask a question, or say what should change"), a "Who answers" line with the brain-picker, then **Ask claude** (`button-primary` with a `message-circle-question` icon, named after the picked CLI; Ctrl or ⌘ + Enter), **Fix page** (`button-secondary` with `pencil-line`), Save, and Cancel (`button-ghost`, on the right); Ask and Fix page hide when the comment agent is off. Saving with Ask or Fix page turns the composer into the comment's card in the same place. A card is a conversation: the heading path (`label-md`, `muted-foreground`), the quote, then the messages, oldest first, in a list that scrolls (at most 18 rem) and keeps the newest in view. The owner's messages are labelled "You"; an agent's sit on `muted` with its name. While the agent works, a `muted` row with a spinning `loader-circle`, "claude is thinking" or "claude is changing the page", and a tabular timer. Below: a `warning` line when the quoted text is gone from the page, a reply textarea, and the compact brain-picker, Ask, Fix page and Send (ghost), with icon buttons on the right: Show in page, Resolve or Reopen, Delete. A floating **Comment** `button-primary` appears under a text selection in the article. Escape closes any of them.
- **error-state:** a `card` with the error sentence in `destructive`, an icon, and "Reload" as a link styled as `button-primary`, pointing at the same URL (works without JavaScript). Used for a failed page and for the 404 page (with "Back to home" instead).

## Do's and Don'ts

- [Floor] Text and icons meet WCAG AA (4.5:1 for text, 3:1 for icons and large text) in light and dark mode, including badges, captions and the TL;DR box. Reason: PRODUCT.md accessibility constraint.
- [Floor] Every link and button has a visible focus ring (2 px `ring`, 2 px offset). Reason: the site must be fully usable from the keyboard.
- [Floor] Status is shown with an icon and a text label, never colour alone. Reason: principle 3 and accessibility.
- [Floor] No horizontal scroll on the page body at 360 px; tables and code scroll inside their own box. Reason: phone reading is a core context.
- [Floor] Reading a page needs no client-side JavaScript: content, fold-outs and links work with it off. Reason: principle 5.
- [Floor] Nothing that PRODUCT.md marks Planned or Absent appears: no search box, no login, no quiz, no visitor comments. The approve button and review comments render only when local review is on (`REVIEW_ENABLED`), never on the public site. Reason: the capability table is the contract, and those two are confirmed for the owner's machine only.
- [Floor] Motion respects `prefers-reduced-motion`. Reason: accessibility.
- [Floor] Navigation targets are at least 48 px tall on touch screens. Reason: phone reading is a core context (PRODUCT.md users).
- [Floor] Dark mode and the saved theme work without client-side JavaScript (media query plus server-read cookie). Reason: principle 5.
- [Reflex] Never invert or re-colour diagrams in dark mode; show them on the light `figure` surface. Reason: diagram colours carry meaning ([F04](docs/features/F04-diagrams.md)).
- [Reflex] No hero section, no feature cards, no illustrations on the home page; it is a list of tracks. Reason: the home page is the table of contents (PRODUCT.md section 5).
- [Reflex] No gamification: no streaks, confetti, percentages in big type or "keep going" nags. Reason: PRODUCT.md anti-reference.
- [Reflex] No gradients, glows or glass effects. Reason: conflicts with "calm".
- [Reflex] No default shadcn look: radii, fonts, colours and borders come from these tokens. Reason: the foundation is restyled, not shipped as is.
- [Reflex] Serif only for `#` and `##` headings. Reason: serif text at small sizes and in the interface reads as decoration.
- [Reflex] No em dashes or en dashes and no hype words in site copy. Reason: Voice & Content Strategy.
- [Finish] Heading anchors appear on hover and focus, and copying a heading link gives a stable URL fragment. Reason: sharing one section of a page (journey 4).
- [Finish] Status icons sit on the text baseline in the sidebar and badges. Reason: misaligned icons make the calm layout look careless.
- [Finish] Page counts use tabular figures so track rows line up. Reason: counts are compared across rows.
- [Finish] The sidebar scrolls the current page into view on load. Reason: principle 2, always know where you are.

## Platform Notes

- Next.js App Router in `apps/web`, Tailwind v4 with the colour roles as CSS variables in `globals.css` (`:root` for light; the `-dark` tokens under `@media (prefers-color-scheme: dark) { :root:not(.light) }` and under `.dark`), shadcn/ui components restyled by those variables. Follow `nextjs-skills`.
- Markdown is rendered on the server (remark-gfm, rehype for heading ids, Shiki for code). The GitHub alert syntax `> [!NOTE]` maps to `callout-note`.
