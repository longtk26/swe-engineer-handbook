// Ties a comment to text in the rendered article without changing the DOM: the article's text is
// flattened with whitespace collapsed, and a comment is found again by its quote plus the text around it.

const CONTEXT = 40;
/** Page furniture that is not part of the text a reader would quote. */
const SKIP = "button, .heading-anchor, .figure-zoom-hint, script, style, [data-review-ignore]";

export type TTextIndex = {
  /** The article's text, whitespace collapsed to single spaces. */
  text: string;
  nodes: Text[];
  /** For each character of text: the text node it came from and its offset there. */
  nodeOf: Int32Array;
  offsetOf: Int32Array;
};

export type TAnchor = { quote: string; prefix: string; suffix: string; heading: string };

export const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

export function buildTextIndex(root: HTMLElement): TTextIndex {
  const nodes: Text[] = [];
  const chars: string[] = [];
  const nodeOf: number[] = [];
  const offsetOf: number[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text;
    const index = nodes.push(node) - 1;
    const value = node.data;
    for (let i = 0; i < value.length; i++) {
      const space = /\s/.test(value[i]);
      if (space && (chars.length === 0 || chars[chars.length - 1] === " ")) continue;
      chars.push(space ? " " : value[i]);
      nodeOf.push(index);
      offsetOf.push(i);
    }
  }
  return { text: chars.join(""), nodes, nodeOf: Int32Array.from(nodeOf), offsetOf: Int32Array.from(offsetOf) };
}

/** A DOM range over text[start, end) of the index. */
export function rangeAt(index: TTextIndex, start: number, end: number): Range {
  const range = document.createRange();
  range.setStart(index.nodes[index.nodeOf[start]], index.offsetOf[start]);
  range.setEnd(index.nodes[index.nodeOf[end - 1]], index.offsetOf[end - 1] + 1);
  return range;
}

function occurrences(text: string, quote: string): number[] {
  const found: number[] = [];
  if (!quote) return found;
  for (let i = text.indexOf(quote); i !== -1; i = text.indexOf(quote, i + 1)) found.push(i);
  return found;
}

/** How many characters a and b share, counted from their ends (fromEnd) or their starts. */
function shared(a: string, b: string, fromEnd: boolean): number {
  let n = 0;
  while (n < a.length && n < b.length) {
    const x = fromEnd ? a[a.length - 1 - n] : a[n];
    const y = fromEnd ? b[b.length - 1 - n] : b[n];
    if (x !== y) break;
    n++;
  }
  return n;
}

/** Finds a saved comment's text again; with repeated text, the copy whose surroundings match best. */
export function findQuote(index: TTextIndex, anchor: Pick<TAnchor, "quote" | "prefix" | "suffix">): Range | null {
  const quote = normalize(anchor.quote);
  let best = -1;
  let bestScore = -1;
  for (const at of occurrences(index.text, quote)) {
    const before = index.text.slice(Math.max(0, at - CONTEXT), at);
    const after = index.text.slice(at + quote.length, at + quote.length + CONTEXT);
    const score = shared(before, normalize(anchor.prefix), true) + shared(after, normalize(anchor.suffix), false);
    if (score > bestScore) [best, bestScore] = [at, score];
  }
  return best < 0 ? null : rangeAt(index, best, best + quote.length);
}

function headingText(h: Element): string {
  const clone = h.cloneNode(true) as Element;
  clone.querySelectorAll(SKIP).forEach((e) => e.remove());
  return normalize(clone.textContent ?? "");
}

/** "Heading › Subheading" for the ## and ### above a point in the article. */
function headingAbove(root: HTMLElement, node: Node): string {
  let h2: Element | null = null;
  let h3: Element | null = null;
  for (const h of root.querySelectorAll("h2, h3")) {
    if (!(h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
    if (h.tagName === "H2") [h2, h3] = [h, null];
    else h3 = h;
  }
  return [h2, h3].filter((h): h is Element => h !== null).map(headingText).join(" › ");
}

/** The anchor of a selection inside root, or null when it holds no text of the article. */
export function anchorFromRange(root: HTMLElement, range: Range): TAnchor | null {
  if (!root.contains(range.commonAncestorContainer)) return null;
  const index = buildTextIndex(root);
  // The selected characters of the index, so skipped furniture (a heading's "#") never enters the quote.
  const touched = index.nodes.map((n) => range.intersectsNode(n));
  let first = -1;
  let last = -1;
  for (let i = 0; i < index.text.length; i++) {
    const node = index.nodes[index.nodeOf[i]];
    if (!touched[index.nodeOf[i]]) continue;
    const offset = index.offsetOf[i];
    if (range.comparePoint(node, offset) === 0 && range.comparePoint(node, offset + 1) === 0) {
      if (first < 0) first = i;
      last = i;
    }
  }
  if (first < 0) return null;
  while (first <= last && index.text[first] === " ") first++;
  while (last >= first && index.text[last] === " ") last--;
  if (first > last) return null;
  const at = first;
  const quote = index.text.slice(first, last + 1);
  return {
    quote,
    prefix: index.text.slice(Math.max(0, at - CONTEXT), at),
    suffix: index.text.slice(at + quote.length, at + quote.length + CONTEXT),
    heading: headingAbove(root, range.startContainer),
  };
}
