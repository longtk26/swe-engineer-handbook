# Token Mapping: DESIGN.md -> Next.js and Flutter

How to apply DESIGN.md tokens in the two frontend stacks of this project. The stack skills (`nextjs-skills`, `flutter-skills`) point here when a DESIGN.md exists.

**Rule:** token names in code follow DESIGN.md names. Never hard-code a value in a component that exists as a token.

---

## 1. Colors

| DESIGN.md token | Next.js CSS variable (`globals.css`) | Tailwind class | Flutter `ColorScheme` field |
|---|---|---|---|
| `background` | `--background` | `bg-background` | `surface` |
| `foreground` | `--foreground` | `text-foreground` | `onSurface` |
| `card` | `--card` | `bg-card` | `surfaceContainerLow` |
| `card-foreground` | `--card-foreground` | `text-card-foreground` | `onSurface` |
| `popover` | `--popover` | `bg-popover` | `surfaceContainerHigh` |
| `primary` | `--primary` | `bg-primary`, `text-primary` | `primary` |
| `primary-foreground` | `--primary-foreground` | `text-primary-foreground` | `onPrimary` |
| `secondary` | `--secondary` | `bg-secondary` | `secondaryContainer` |
| `secondary-foreground` | `--secondary-foreground` | `text-secondary-foreground` | `onSecondaryContainer` |
| `muted` | `--muted` | `bg-muted` | `surfaceContainerHighest` |
| `muted-foreground` | `--muted-foreground` | `text-muted-foreground` | `onSurfaceVariant` |
| `accent` | `--accent` | `bg-accent` | `tertiaryContainer` |
| `accent-foreground` | `--accent-foreground` | `text-accent-foreground` | `onTertiaryContainer` |
| `destructive` | `--destructive` | `bg-destructive` | `error` |
| `destructive-foreground` | `--destructive-foreground` | `text-destructive-foreground` | `onError` |
| `border` | `--border` | `border-border` | `outlineVariant` |
| `input` | `--input` | `border-input` | `outline` |
| `ring` | `--ring` | `ring-ring` | (focus color via `ThemeData.focusColor`) |
| `success`, `warning` (+ `-foreground`) | `--success`, `--warning` (add to `@theme`) | `bg-success` | `ThemeExtension<AppStatusColors>` |

`<role>-dark` tokens go to the `.dark { ... }` block on web and to the dark `ColorScheme` on Flutter.

### Next.js

Match the color format the project's `globals.css` already uses:

- **HSL triplets** (shadcn with Tailwind v3, as in `nextjs-skills/references/design-tokens.md`): convert hex to `H S% L%` without `hsl()`, for example `#1F6F5C` -> `166 56% 28%`.
- **`oklch()` values** (shadcn with Tailwind v4): convert hex to `oklch(L C H)`.
- **Hex** is fine when the project writes raw colors in an `@theme` block.

Generating a starting point:

```bash
npx @google/design.md export --format css-tailwind DESIGN.md > design-tokens.css   # Tailwind v4 @theme
npx @google/design.md export --format json-tailwind DESIGN.md > tailwind.theme.json # Tailwind v3 theme.extend
```

The export produces theme tokens, not the shadcn `:root` / `.dark` variable pairs. Review it and copy values into `globals.css` under the names above; do not import it blindly over existing variables.

### Flutter

Generate `lib/core/theming/app_colors.dart` from the tokens (hex `#RRGGBB` -> `Color(0xFFRRGGBB)`), then build both schemes in `app_theme.dart`:

```dart
final lightScheme = ColorScheme.light(
  primary: AppColors.primary,
  onPrimary: AppColors.primaryForeground,
  surface: AppColors.background,
  onSurface: AppColors.foreground,
  error: AppColors.destructive,
  onError: AppColors.destructiveForeground,
  outline: AppColors.input,
  outlineVariant: AppColors.border,
  // map the remaining roles per the table above
);
```

Dart field names are the camelCase of the token (`primary-foreground` -> `primaryForeground`, `primary-dark` -> `primaryDark`).

---

## 2. Typography

| DESIGN.md token | Tailwind | Flutter `TextTheme` |
|---|---|---|
| `display-lg` | `text-display-lg` (custom in `@theme`) | `displayLarge` |
| `headline-md` | `text-headline-md` | `headlineMedium` |
| `title-md` | `text-title-md` | `titleMedium` |
| `body-lg` / `body-md` | `text-body-lg` / `text-base` | `bodyLarge` / `bodyMedium` |
| `label-md` | `text-label-md` | `labelMedium` |
| `numeric` | `tabular-nums` + family | `TextStyle(fontFeatures: [FontFeature.tabularFigures()])` |

- Next.js: load families with `next/font` and expose them as CSS variables (`--font-sans`, `--font-display`).
- Flutter: load with `google_fonts` or bundled assets in `pubspec.yaml`; build styles in `app_text_styles.dart`.
- `lineHeight` unitless -> CSS `line-height` as is; Flutter `TextStyle.height` as is.
- `letterSpacing` in `em` -> Flutter logical pixels: `em * fontSize` (for example `-0.02em` at 40px -> `-0.8`).

---

## 3. Spacing, radius, motion

| Kind | Conversion to Flutter | Web |
|---|---|---|
| `px` | 1 px = 1 logical pixel | As is |
| `rem` | x 16 | As is |
| `spacing.*` | `abstract final class AppSpacing { static const lg = 16.0; }` | Tailwind `--spacing-*` or utilities |
| `rounded.*` | `BorderRadius.circular(AppRadius.md)` | `--radius` and `rounded-*` |
| `motion.*.duration` | `Duration(milliseconds: 220)` | `duration-[220ms]` or CSS variable |
| `motion.*.timingFunction` | `Cubic(0.2, 0, 0, 1)` | `ease-[cubic-bezier(0.2,0,0,1)]` |

Respect reduced motion: web `@media (prefers-reduced-motion: reduce)`, Flutter `MediaQuery.of(context).disableAnimations`.

---

## 4. Components

DESIGN.md `components` define fills, text colors and radii per variant. Implement them on top of the foundation, never by editing generated primitives:

- Next.js: variants on shadcn components via `cva` in your own wrapper, not by editing `components/ui/*` (see `nextjs-skills`).
- Flutter: `AppButton`, `AppCard` and similar wrappers in `lib/core/widgets/` reading from `Theme.of(context)` (see `flutter-skills`).

Each component's loading, empty, error and disabled states listed in DESIGN.md must exist in code.

---

## 5. Keeping code and DESIGN.md in sync

- Change tokens in DESIGN.md first, run `lint`, then propagate to code.
- Before renaming a token, `grep -rn "<old-name>"` across `src/` and `lib/` and update every use in the same change.
- When code and DESIGN.md disagree, DESIGN.md wins unless the user decides otherwise; then update DESIGN.md.
