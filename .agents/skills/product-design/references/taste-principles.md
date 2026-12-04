# Taste Principles (condensed)

Condensed for writing a design standard, not for building one page. Adapted from:

- **taste-skill** (`design-taste-frontend`, Leonxlnx/taste-skill, MIT): design read, the three dials, dark mode protocol, AI tells.
- **Hallmark** (nutlope/hallmark, MIT): read before asking, ask once, never invent facts, Floor / Reflex / Finish tiers, lint plus fresh review.
- **Impeccable** (pbakaus/impeccable): the PRODUCT.md and DESIGN.md split, brand vs product register.

Both taste-skill and Hallmark are scoped to landing pages, portfolios and redesigns. This file extends their ideas to product UI (app screens, admin, mobile), which is most of what we build.

---

## 1. Design read

Before choosing anything visual, write one line per surface:

> **Reading this as:** \<surface\> for \<audience\>, with a \<vibe\> language, leaning toward \<foundation or aesthetic family\>.

Examples:
- *Customer mobile app for repeat grocery buyers, with a calm and warm language, leaning toward Material 3 with a custom type pair and restrained motion.*
- *Admin panel for warehouse staff on desktops, with a dense and precise language, leaning toward shadcn/ui tables and a neutral palette with one accent.*
- *Marketing site for first-time visitors comparing shops, with a confident editorial language, leaning toward large type, real product photography and scroll-revealed sections.*

Signals that drive the read: surface kind, the user's vibe words, named references, audience, existing brand assets, and quiet constraints (accessibility, regulated domain, kids, public sector). **Constraints override aesthetic preference.**

---

## 2. Registers

| | `brand` register | `product` register |
|---|---|---|
| Job | Persuade, create a first impression | Complete a task, often repeatedly |
| Examples | Landing page, campaign, onboarding splash | Catalog, cart, checkout, account, admin, settings |
| Variance | Higher; asymmetric layouts welcome | Low; predictable, consistent placement |
| Motion | Expressive entrances allowed | Functional only: feedback, continuity, state change |
| Density | Airy | Medium to high; scanning matters |
| Copy | Headline-led | Label-led; verbs on actions |

One product usually has both. Record the register per surface in PRODUCT.md and apply the matching dials.

---

## 3. The three dials

`DESIGN_VARIANCE` (1 symmetric to 10 artsy), `MOTION_INTENSITY` (1 static to 10 cinematic), `VISUAL_DENSITY` (1 gallery to 10 cockpit).

| Surface preset | Variance | Motion | Density |
|---|---|---|---|
| Landing, SaaS or consumer (brand) | 7 | 6 | 4 |
| Landing, premium or luxury (brand) | 7 | 6 | 3 |
| Editorial, blog (brand) | 6 | 4 | 3 |
| Customer app, browse and discovery (product) | 4 | 4 | 5 |
| Checkout, payments, account security (product, trust-first) | 2 | 2 | 5 |
| Admin, dashboards, back office (product) | 2 | 2 | 7 |
| Public sector, regulated, accessibility-critical | 3 | 2 | 5 |
| Redesign, preserve | match existing | +1 | match existing |

Adjust from the preset only with a stated reason (a vibe word, a reference, a constraint). Record the final values in DESIGN.md Overview.

---

## 4. Foundation

- **One component system per stack.** In this project: shadcn/ui on Next.js, Material 3 on Flutter (see the stack skills). Never mix systems in one app.
- If the brief clearly matches an official system (GOV.UK Frontend, USWDS, Shopify Polaris, Fluent, Carbon), use the official package and tokens instead of imitating it.
- Never ship a foundation in its default state. DESIGN.md must change radii, type, color and shadows enough that the app is recognisably itself.
- Aesthetic families (glass, bento, brutalist, editorial) are not packages. Name them honestly in Overview as inspiration.

---

## 5. Color, type and dark mode

- **Contrast:** WCAG AA for body text (4.5:1) and UI glyphs and large text (3:1), in both modes.
- **No pure `#000000` or `#FFFFFF`** for large surfaces; use off-black and off-white. Pure values kill depth.
- **One accent** carries the brand; semantic colors (success, warning, destructive) are reserved for meaning.
- **Hierarchy parity:** whatever stands out in light mode stands out in dark mode.
- **Brand fidelity:** the primary stays recognisable in dark mode; adjust lightness, not hue.
- **Respect `prefers-color-scheme`** (web) and platform brightness (Flutter) unless PRODUCT.md says otherwise.
- **Type:** do not default to Inter with slate-900 by reflex; choose families for the personality. Serif is for editorial and luxury, not dense data. Control hierarchy with weight and color before size. Use tabular numerals for prices, quantities and timestamps.

---

## 6. Rule tiers

Every rule in DESIGN.md Do's and Don'ts carries one tier.

### Floor (never ships)

- Text and UI contrast below WCAG AA, in either mode.
- No visible focus state on interactive elements.
- Motion that ignores `prefers-reduced-motion` or the OS "reduce motion" setting.
- Touch targets under 44x44 pt (iOS) or 48x48 dp (Android and web touch).
- Meaning carried by color alone (status, errors, required fields).
- Any data view without loading, empty and error states.
- Layout that breaks at 360 px wide, or horizontal scroll on the page body.
- Invented facts: metrics, testimonials, customer logos, reviews, prices, legal claims, or features that PRODUCT.md marks `Absent`, `Planned` or `Unknown`.
- Dark patterns: fake scarcity counters, countdown timers without a real deadline, pre-checked upsells, confirm-shaming.

### Reflex (avoid by default; a waiver needs a written reason in DESIGN.md)

Visual
- Purple-to-blue or AI-mesh gradients; neon glows; gradient-filled headlines.
- Inter plus slate-900 as an unexamined default.
- Three equal feature cards in a row; card inside card; glassmorphism on everything.
- `transition: all`; infinite decorative loops.
- Emoji as icons; hand-drawn SVG icons when an icon set exists (pick one set: Phosphor, Tabler, Radix, Material Symbols).
- Decorative status dots before every list item or nav link; dots only for real state.
- Section-number eyebrows (`01 / Capabilities`), tracked all-caps micro-labels everywhere, middle-dot meta strings (`foo · bar · baz`).
- Fake product UI built from divs in place of a real screenshot.
- Default shadcn/ui or default Material styling left untouched.
- Default spinners for content that has a known shape; use skeletons that match the layout.

Copy
- Filler verbs: elevate, seamless, unleash, supercharge, revolutionize, next-gen.
- Placeholder names (John Doe, Acme, Nexus) and fake-perfect numbers (99.99%, 1234567).
- Em-dash and en-dash in UI copy; restructure with a period, comma, colon or parentheses.
- Scroll cues, decorative locale or weather strips, version stamps on marketing pages.

### Finish (polish; never blocks)

- Optical alignment of icons with text baselines.
- A consistent radius family (nested radius = outer radius minus padding).
- Shadows tinted toward the background hue, not neutral gray.
- Pressed, hover and focus states that differ in more than color.
- Numbers in tables right-aligned with tabular figures.
- Empty states that tell the user the next action.

---

## 7. Process habits

1. **Read before asking:** inspect code, theme files and brand assets first.
2. **Ask once:** one message, inferences pre-filled for the user to correct.
3. **Facts are never inferred:** leave `TODO(user):` instead.
4. **Check mechanically, then review freshly:** run the linter, then ask a fresh-context reviewer to look for defects.
