import type { ShikiTransformer } from "shiki";

// Code blocks sit on DESIGN.md `muted` / `muted-dark`. Some theme colours fall short of 4.5:1 there,
// so each token colour is darkened (light) or lightened (dark) in steps until it passes.
const LIGHT_BG = "#f1f1ec";
const DARK_BG = "#1c2027";
const TARGET = 4.6;

function toRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: [number, number, number]) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a: string, b: string) {
  const [la, lb] = [luminance(toRgb(a)), luminance(toRgb(b))];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function toHex(rgb: [number, number, number]) {
  return `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
}

const cache = new Map<string, string>();

/** Moves a colour toward black (light background) or white (dark background) until it reaches the target. */
export function ensureContrast(hex: string, background: string): string {
  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) return hex;
  const key = `${hex}|${background}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const toward = luminance(toRgb(background)) > 0.5 ? 0 : 255;
  let rgb = toRgb(hex);
  for (let step = 0; step < 50 && contrastRatio(toHex(rgb), background) < TARGET; step++) {
    rgb = rgb.map((c) => c + (toward - c) * 0.06) as [number, number, number];
  }
  const result = toHex(rgb);
  cache.set(key, result);
  return result;
}

export const shikiContrastTransformer: ShikiTransformer = {
  name: "handbook:contrast",
  pre(node) {
    node.properties["data-language"] = this.options.lang;
  },
  span(node) {
    const style = node.properties.style;
    if (typeof style !== "string") return;
    node.properties.style = style
      .replace(/--shiki-light:(#[0-9a-fA-F]{6,8})/, (_, c: string) => `--shiki-light:${ensureContrast(c, LIGHT_BG)}`)
      .replace(/--shiki-dark:(#[0-9a-fA-F]{6,8})/, (_, c: string) => `--shiki-dark:${ensureContrast(c, DARK_BG)}`);
  },
};
