# DESIGN.md Format, Project Conventions & Lint

DESIGN.md follows the open **Google Stitch DESIGN.md** format (Google Labs, Apache-2.0, `version: alpha`). Because the format is still alpha, check the live spec when in doubt:

```bash
npx @google/design.md spec            # full spec as markdown
npx @google/design.md spec --rules    # spec plus lint rules
```

Source: https://github.com/google-labs-code/design.md

---

## 1. File anatomy

1. **YAML front matter** between two lines that are exactly `---`. Machine-readable tokens.
2. **Prose sections** with `##` headings in canonical order. Human- and agent-readable rationale.

Each top-level YAML key may be defined only once in the whole file. Duplicate section headings are errors.

### Top-level token keys

| Key | Type | Value format |
|---|---|---|
| `version` | string | `alpha` |
| `name` | string | Design system name |
| `description` | string | One line |
| `colors` | map name -> Color | Any CSS color; **use hex** (`"#1F6F5C"`) for portability to Flutter |
| `typography` | map name -> Typography | `fontFamily`, `fontSize` (px/em/rem), `fontWeight` (number), `lineHeight` (dimension or unitless), `letterSpacing`, `fontFeature`, `fontVariation` |
| `spacing` | map level -> Dimension or number | `16px` |
| `rounded` | map level -> Dimension | `8px` |
| `motion` | map name -> Motion | `duration` and `delay` in ms, `timingFunction` |
| `components` | map component -> map property -> value or `{token.ref}` | `"{colors.primary}"` |
| `omitted` | list | Sections intentionally left out |

Token references use `{group.name}`, for example `"{colors.primary-foreground}"`. Quote them in YAML.

### Canonical section order

All optional, but present sections must follow this order (`section-order` lint):

1. **Overview** (alias: Brand & Style)
2. **Colors**
3. **Typography**
4. **Layout** (alias: Layout & Spacing)
5. **Elevation & Depth** (alias: Elevation)
6. **Shapes**
7. **Motion** (aliases: Motion & Micro-interaction(s))
8. **Voice & Content Strategy**
9. **Components**
10. **Do's and Don'ts**

Unknown headings are preserved, not errors. Put project-specific extras (for example `## Platform Notes`) after the canonical ones.

---

## 2. Project conventions (on top of the spec)

### Color roles

Use these semantic names so the mapping to shadcn/ui CSS variables and Flutter `ColorScheme` stays mechanical (see `token-mapping.md`). Add roles only when PRODUCT.md needs them.

`background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `destructive`, `destructive-foreground`, `success`, `success-foreground`, `warning`, `warning-foreground`, `border`, `input`, `ring`

### Dark mode

The format has no modes yet. Define every role twice: `<role>` for light and `<role>-dark` for dark (flat names, kebab-case). Describe the switching rule in the Colors section. Skip the dark set only if PRODUCT.md explicitly says the product is light-only.

### Components and contrast linting

`contrast-ratio` checks component background and text pairs. For every component with a fill, give `backgroundColor` and `textColor`, and add a `-dark` variant that points at the dark roles. That makes the linter check both modes and keeps dark tokens from showing up as `orphaned-tokens`. Confirm the property names against `spec --rules` if the linter ignores them.

### Typography scale

Use Material-style names so Flutter `TextTheme` maps one to one: `display-lg`, `headline-md`, `title-md`, `body-lg`, `body-md`, `label-md`, plus `numeric` (tabular figures for prices, quantities, timestamps) when the product shows data.

### Overview carries the design read

The Overview section must contain, per surface: the one-line design read, register, dials and component foundation (see `taste-principles.md`). Later agents read this before building.

### Do's and Don'ts carry tiers

Every bullet starts with its tier: `[Floor]`, `[Reflex]` or `[Finish]`, then the rule, then the reason.

---

## 3. Skeleton

Values below are placeholders showing the shape. Choose real values from PRODUCT.md; do not ship these.

```markdown
---
version: alpha
name: "<Product> Design System"
description: "<One line: personality and primary surface>"
colors:
  primary: "#1F6F5C"
  primary-foreground: "#F7F5F0"
  primary-dark: "#5FB89F"
  primary-foreground-dark: "#0E1A17"
  background: "#F7F5F0"
  background-dark: "#111413"
  foreground: "#1B1F1D"
  foreground-dark: "#E9ECEA"
  muted: "#E7E4DC"
  muted-dark: "#1E2321"
  muted-foreground: "#5C625F"
  muted-foreground-dark: "#9AA19D"
  destructive: "#B3261E"
  destructive-foreground: "#FFFFFF"
  destructive-dark: "#F2B8B5"
  destructive-foreground-dark: "#3A0B08"
  border: "#D9D5CB"
  border-dark: "#2C322F"
  ring: "#1F6F5C"
  ring-dark: "#5FB89F"
typography:
  display-lg:
    fontFamily: "<Display family>"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.02em
  body-md:
    fontFamily: "<Text family>"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  numeric:
    fontFamily: "<Text family>"
    fontSize: 16px
    fontWeight: 500
    fontFeature: "tnum"
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
rounded:
  sm: 6px
  md: 10px
  lg: 16px
  full: 9999px
motion:
  fast:
    duration: 120ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  standard:
    duration: 220ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
  button-primary-dark:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.primary-foreground-dark}"
    rounded: "{rounded.md}"
---

## Overview
Design read, register, dials and foundation per surface (table). Two or three sentences linking the look to PRODUCT.md personality and principles.

## Colors
Role of each token, light/dark switching rule, which roles may carry meaning (success, warning, destructive), and that meaning is never color-only.

## Typography
Families and why, scale usage (which token for page titles, list rows, prices), line length limits, numerals.

## Layout
Grid and breakpoints per surface, spacing rhythm, density targets, safe areas on mobile, minimum touch target.

## Elevation & Depth
How surfaces stack (background < card < popover), shadow or border strategy per mode.

## Shapes
Radius family and where each level applies; icon set and stroke weight.

## Motion
Which interactions animate, durations from tokens, reduced-motion behaviour.

## Voice & Content Strategy
Tone per surface, microcopy rules (buttons are verbs, errors say what to do next), empty-state pattern, number and date formats, banned words.

## Components
Only components the confirmed capabilities need. For each: purpose, anatomy, variants, and loading / empty / error / disabled states.

## Do's and Don'ts
- [Floor] Body text meets WCAG AA in both modes. Reason: PRODUCT.md constraint, accessibility.
- [Reflex] No purple-to-blue gradients. Reason: generic AI default, conflicts with "precise" personality.
- [Finish] Prices use the `numeric` token. Reason: columns of prices align.
```

---

## 4. Lint

```bash
npx @google/design.md lint DESIGN.md                    # JSON findings; exit 1 if any error
npx @google/design.md diff DESIGN.before.md DESIGN.md   # exit 1 if the new file regresses
npx @google/design.md export --format css-tailwind DESIGN.md   # Tailwind v4 @theme
npx @google/design.md export --format json-tailwind DESIGN.md  # Tailwind v3 theme.extend
npx @google/design.md export --format dtcg DESIGN.md           # W3C design tokens JSON
```

| Rule | Severity | What to do |
|---|---|---|
| `broken-ref` | error | Fix the reference or add the token |
| `missing-primary` | warning | Define `colors.primary` |
| `contrast-ratio` | warning | Adjust the pair to reach 4.5:1; treat as must-fix |
| `section-order` | warning | Reorder to canonical order |
| `unknown-key` | warning | Usually a typo (`colours`); fix it |
| `token-like-ignored` | warning | Move custom data into prose or a known key |
| `orphaned-tokens` | warning | Reference the token in a component or remove it |
| `missing-typography` | warning | Add typography tokens |
| `missing-sections`, `token-summary`, `omitted-rules` | info | Read; act if useful |

On Windows PowerShell use `npx -p @google/design.md designmd lint DESIGN.md`.
