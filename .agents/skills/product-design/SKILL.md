---
name: product-design
description: Creates and maintains an app's design standard as two root files, PRODUCT.md (who it is for, what it can actually do, personality, principles; no visual values) and DESIGN.md (visual system in the Google Stitch DESIGN.md format, with YAML tokens and tiered do's and don'ts). Grounds every decision in the real codebase and backend, applies anti-slop taste rules (adapted from taste-skill and Hallmark), and hands the standard to the Next.js and Flutter skills. Use when starting a product's design, defining or refreshing a design system, writing or updating DESIGN.md or PRODUCT.md, or auditing an app against its standard.
---

# Product Design Skill (PRODUCT.md + DESIGN.md)

This skill turns a product into a written design standard that every agent and every stack skill in this project follows. It writes two files at the project root:

| File | Answers | Contains | Never contains |
|---|---|---|---|
| `PRODUCT.md` | Who is it for, what can it do, how should it feel? | Users, journeys, grounded capabilities, surfaces and registers, personality, references, principles, constraints | Hex values, font names, pixel sizes, component specs |
| `DESIGN.md` | What does it look like? | YAML design tokens + the 10 canonical sections of the Google Stitch DESIGN.md format | Features that PRODUCT.md does not list as confirmed |

`DESIGN.md` is an open format (Apache-2.0, Google Labs, currently `alpha`), so Stitch, Hallmark, taste-skill, Claude Code, Cursor and Gemini CLI can all read the same file.

**Precedence once the files exist:** `DESIGN.md` > stack skill defaults (`nextjs-skills`, `flutter-skills`) > generic taste defaults. Hallmark reads a root `DESIGN.md` as a locked system on its own. taste-skill (`design-taste-frontend`) does not know about DESIGN.md: when using it, tell it explicitly that DESIGN.md tokens and rules override its dials and defaults.

---

## 🧭 Reference Guides

| Topic | Reference | Read when |
|---|---|---|
| **PRODUCT.md template + capability grounding** | [references/product-md-template.md](references/product-md-template.md) | Step 2 |
| **DESIGN.md format, conventions, lint** | [references/design-md-spec.md](references/design-md-spec.md) | Steps 4 and 5 |
| **Taste: design read, registers, dials, rule tiers, banned patterns** | [references/taste-principles.md](references/taste-principles.md) | Steps 3 and 4 |
| **Token mapping to Next.js and Flutter** | [references/token-mapping.md](references/token-mapping.md) | Step 7, or when a stack skill applies DESIGN.md |

If the `design-taste-frontend` skill is installed, you may consult its sections 0 (brief inference), 1 (dials), 8 (dark mode) and 9 (AI tells) for more depth on brand surfaces. The condensed version in `taste-principles.md` is enough; do not load the whole 1,200-line skill by default.

---

## 🧩 Companion Skills (optional)

Not required: this skill works without them. They build marketing and landing pages; install only if you make those, and pick **one** (two page-building skills with different rules give inconsistent results).

**The agent must never install these itself.** Suggest them to the user and let the user run the command.

| Skill | Install (project-level; add `-g` for global) | Reads DESIGN.md? |
|---|---|---|
| Hallmark (recommended) | `npx skills add nutlope/hallmark` | Yes, as a locked system |
| taste-skill | `npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend` | No: tell it DESIGN.md overrides its dials and defaults |

---

## 🛡️ Prime Directives

1. **Read before asking.** Inspect the repo first. Ask the user only for what the code cannot tell you.
2. **Never invent facts.** Capabilities, metrics, testimonials, customer logos, prices and legal claims come from evidence or the user, never from inference. A feature without evidence is marked `Absent` or `Unknown`, not designed.
3. **Strategy and visuals stay separate.** A color, font or pixel value in PRODUCT.md is a defect. A product decision in DESIGN.md that is not traceable to PRODUCT.md is a defect.
4. **Product UI is not a landing page.** Most of our surfaces are app screens (commerce flows, admin, mobile). Use the `product` register rules for them; reserve expressive `brand` rules for marketing surfaces.
5. **Every rule has a tier.** Each do or don't in DESIGN.md is tagged `Floor` (never ships), `Reflex` (default to avoid, waivable with a written reason) or `Finish` (craft polish, never blocks).
6. **The files are the deliverable.** This skill does not rewrite app code unless the user asks. It may suggest the token export or the stack-skill mapping as a next step.

---

## 🔀 Modes

| Mode | Trigger | Behaviour |
|---|---|---|
| **create** | Neither file exists | Full flow, steps 0 to 7 |
| **update** | One or both files exist and the user wants a change | Read both files, change only what was asked, keep token names stable, run `diff` in step 5 |
| **audit** | User asks whether the app follows the standard | Steps 0 and 5 only, then report violations by tier with file paths. Do not edit unless asked |

A legacy `.impeccable.md`, `design.md` (lowercase) or an existing design spec is starting material: read it and migrate its content, then tell the user which file you migrated from.

---

## 🧱 Workflow

### Step 0. Pre-flight (read the project)

Collect evidence before speaking to the user. Note each finding with its file path.

1. **Existing standard:** `PRODUCT.md`, `DESIGN.md`, `design.md`, `.impeccable.md`, `.hallmark/brand-spec.md`, `/docs`, `README.md`, PRDs, ADRs.
2. **What the product can do:** routes and controllers, OpenAPI or Swagger files, DTOs, entities and migrations, enums for states (order status, payment status), auth roles and guards. See the grounding rules in `product-md-template.md`.
3. **What the product looks like today:**
   - Next.js: `src/app/globals.css`, `tailwind.config.*` or `@theme` blocks, `components.json` (shadcn), `components/ui/`.
   - Flutter: `lib/core/theming/` (`app_colors.dart`, `app_text_styles.dart`, `app_theme.dart`), `pubspec.yaml` fonts and `google_fonts`.
   - Brand assets: logos, icon sets, fonts in `public/` or `assets/`.
4. **Surfaces:** list every UI surface (marketing site, customer web app, mobile app, admin panel) and its stack.

### Step 1. Ask once

Send **one** message. Pre-fill each item with your inference from step 0 so the user only corrects. Cover:

- **Audience:** primary users, their context (device, environment, frequency of use, expertise).
- **Surfaces and priority:** which surfaces exist and which matters most.
- **Personality:** three to five adjectives, plus what the product must never feel like.
- **References and anti-references:** products or sites to learn from and to avoid.
- **Hard constraints:** accessibility target, locales and RTL, regulated domain, existing brand that must be kept.

Rules: never send a multi-round questionnaire. If the user skips an item, infer it and label it `Inferred` in the file. Facts (numbers, quotes, logos, legal claims) are never inferred; leave a `TODO(user):` marker instead.

### Step 2. Write PRODUCT.md

Follow [references/product-md-template.md](references/product-md-template.md) exactly: section order, the capability table with evidence and status, a register (`brand` or `product`) per surface, and three to five ranked principles that each name the trade-off they win.

Check before moving on: `grep -nE '#[0-9a-fA-F]{3,8}\b|[0-9]+(px|rem|dp)\b' PRODUCT.md` must return nothing, and no font family names appear.

### Step 3. Design read and dials

For each surface, from PRODUCT.md and [references/taste-principles.md](references/taste-principles.md):

1. Write the one-line design read: `Reading this as: <surface> for <audience>, with a <vibe> language, leaning toward <foundation or aesthetic family>.`
2. Choose the register and set `VARIANCE / MOTION / DENSITY` (1 to 10) from the presets, adjusting with a stated reason.
3. Pick **one** component foundation per stack (for example shadcn/ui on Next.js, Material 3 on Flutter), consistent with the stack skills.

These go into the DESIGN.md **Overview** so later agents inherit them.

### Step 4. Write DESIGN.md

Follow [references/design-md-spec.md](references/design-md-spec.md):

1. YAML front matter: `version: alpha`, `name`, `description`, then `colors` (light and `-dark` roles), `typography`, `spacing`, `rounded`, `motion`, `components` using `{token.refs}`.
2. Prose sections in canonical order: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Voice & Content Strategy, Components, Do's and Don'ts.
3. Every prose rule says **why**, citing a PRODUCT.md principle or constraint where one applies.
4. Do's and Don'ts: start from the Floor and Reflex lists in `taste-principles.md`, keep the ones that apply, add product-specific rules, tag each with its tier.
5. Components: only for components the confirmed capabilities need. Each one lists its loading, empty, error and disabled states.

When migrating an existing theme, keep the existing token names and values unless PRODUCT.md gives a reason to change them, and say what changed.

### Step 5. Verify

Run the official linter (Node required; `npx` downloads `@google/design.md`):

```bash
npx @google/design.md lint DESIGN.md                    # exit 1 on errors
npx @google/design.md diff DESIGN.before.md DESIGN.md   # update mode: exit 1 on regressions
```

- Fix every `error` (`broken-ref`). Fix `contrast-ratio`, `section-order`, `missing-primary`, `unknown-key` warnings; explain any warning you keep.
- If the linter cannot run (no Node, no network, permission refused), say so in the hand-off and do the same checks by hand: references resolve, section order, every component text/background pair reaches WCAG AA 4.5:1 (3:1 for large text and UI glyphs).
- In **update** mode, before renaming or removing a token, search the codebase for its uses (`grep -rn "<token>" src lib`). Never drop a token that code still uses without telling the user.
- In **audit** mode, also scan the app code for Floor and Reflex violations listed in DESIGN.md.

### Step 6. Fresh review

If a subagent tool is available, ask a fresh-context agent (no access to this conversation) to review both files against this checklist and report defects only:

- PRODUCT.md has no visual values; every capability has evidence or a status.
- DESIGN.md designs nothing that PRODUCT.md marks `Absent` or `Unknown`.
- Every DESIGN.md principle-level choice traces to PRODUCT.md.
- Light and dark tokens both exist for every color role; contrast holds in both.
- Each Do or Don't has a tier and a reason.

Apply the fixes it finds that you agree with; mention any you rejected and why.

### Step 7. Hand off

Report in a few lines: the files written, the design read and dials per surface, lint result, the `TODO(user):` items, and the next step. Next steps are usually one of:

- Apply tokens to Next.js: `npx @google/design.md export --format css-tailwind DESIGN.md` or map by hand per [references/token-mapping.md](references/token-mapping.md).
- Apply tokens to Flutter: generate `AppColors`, `AppTextStyles`, `AppTheme` per `token-mapping.md`.
- Push to Stitch for screen generation (the Stitch tools accept DESIGN.md directly).

---

## ✅ Completion Checklist

- [ ] Pre-flight evidence collected with file paths before asking the user anything
- [ ] Exactly one question message sent (or none, if the user already supplied everything)
- [ ] `PRODUCT.md` follows the template order; contains no hex, px, rem, dp or font names
- [ ] Every capability row has evidence and a status (`Confirmed`, `Inferred`, `Absent`, `Unknown`)
- [ ] Each surface has a register, a design read and dials recorded in DESIGN.md Overview
- [ ] `DESIGN.md` front matter parses, has `colors.primary`, typography, light and dark roles
- [ ] DESIGN.md sections are in canonical order; unknown headings only after the canonical ones
- [ ] Every Do or Don't is tagged `Floor`, `Reflex` or `Finish` and gives a reason
- [ ] No invented metrics, testimonials, logos or features anywhere
- [ ] `lint` run with no errors (or the manual checks done and the reason stated)
- [ ] Update mode: no token used by code removed or renamed silently
