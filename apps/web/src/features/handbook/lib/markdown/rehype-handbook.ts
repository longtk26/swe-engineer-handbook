import type { Element, ElementContent, Root, RootContent } from "hast";
import { toString } from "hast-util-to-string";
import { visit, SKIP } from "unist-util-visit";
import type { THeading } from "./types";
import { rewriteHref, rewriteImageSrc } from "./links";

type Options = { sourcePath: string; headings: THeading[] };

// A README status cell such as "📝 draft" (PRODUCT.md: the site shows its own labels, not the emoji).
const statusCell = /^(?:⬜|📝|🔁|✅)\s*(not-started|draft|needs-rewrite|approved)$/u;

const alertMarker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/;
const alertLabels: Record<string, string> = { TIP: "Tip", IMPORTANT: "Important", WARNING: "Warning", CAUTION: "Caution" };

const isElement = (node: RootContent | ElementContent | undefined, tag?: string): node is Element =>
  node?.type === "element" && (tag === undefined || node.tagName === tag);

const isBlank = (node: RootContent | ElementContent) => node.type === "text" && node.value.trim() === "";

function element(tagName: string, properties: Element["properties"], children: ElementContent[]): Element {
  return { type: "element", tagName, properties, children };
}

function addClass(node: Element, name: string) {
  const existing = node.properties.className;
  if (Array.isArray(existing)) {
    if (!existing.includes(name)) existing.push(name);
  } else if (typeof existing === "string") {
    node.properties.className = [existing, name];
  } else {
    node.properties.className = [name];
  }
}

const rowsOf = (table: Element): Element[] =>
  table.children
    .filter((c): c is Element => isElement(c, "thead") || isElement(c, "tbody"))
    .flatMap((part) => part.children.filter((r): r is Element => isElement(r, "tr")));

const cellsOf = (row: Element): Element[] => row.children.filter((c): c is Element => isElement(c, "th") || isElement(c, "td"));

function dropApprovedOnlyStatusColumn(table: Element) {
  const rows = rowsOf(table);
  const column = rows[0] ? cellsOf(rows[0]).findIndex((cell) => toString(cell).trim() === "Status") : -1;
  if (column < 0) return;
  const body = rows.slice(1).map((row) => cellsOf(row)[column]);
  const allApproved =
    body.length > 0 &&
    body.every((cell) => cell?.children.length === 1 && isElement(cell.children[0], "span") && cell.children[0].properties.dataStatus === "approved");
  if (!allApproved) return;
  for (const row of rows) {
    const cell = cellsOf(row)[column];
    row.children = row.children.filter((c) => c !== cell);
  }
}

/** Extracts inline phrasing nodes from a question <li> so <summary> holds valid phrasing content. */
function unwrapQuestionContent(li: Element): ElementContent[] {
  const meaningful = li.children.filter((c) => !isBlank(c));
  if (meaningful.length === 1 && isElement(meaningful[0], "p")) {
    return meaningful[0].children;
  }
  const result: ElementContent[] = [];
  meaningful.forEach((child, idx) => {
    if (isElement(child, "p")) {
      if (idx > 0) result.push(element("br", {}, []));
      result.push(...child.children);
    } else {
      result.push(child);
    }
  });
  return result;
}

/** Normalizes the leading "TL;DR:" marker into a quiet header inside the TL;DR box. */
function formatTldrBox(blockquote: Element) {
  blockquote.properties.className = ["tldr"];
  const firstP = blockquote.children.find((c): c is Element => isElement(c, "p"));
  if (!firstP) return;

  const firstChild = firstP.children[0];
  let extracted = false;
  if (isElement(firstChild, "strong") && /^TL;DR:?\s*$/i.test(toString(firstChild).trim())) {
    firstP.children.shift();
    const next = firstP.children[0];
    if (next?.type === "text") next.value = next.value.replace(/^:?\s+/, "");
    extracted = true;
  } else if (firstChild?.type === "text" && /^TL;DR:?\s*/i.test(firstChild.value)) {
    firstChild.value = firstChild.value.replace(/^TL;DR:?\s*/i, "");
    extracted = true;
  }

  if (extracted) {
    blockquote.children.unshift(element("p", { className: ["tldr-label"] }, [{ type: "text", value: "TL;DR" }]));
  }
}

/**
 * Pairs the ordered list under `## Self-check` with the matching `<details><summary>Answers</summary><ol>`
 * so each question gets its own independent active-recall card without spoiling the remaining answers.
 */
function transformSelfCheckAndSections(tree: Root) {
  let currentSection: string | null = null;

  for (let i = 0; i < tree.children.length; i++) {
    const node = tree.children[i];
    if (!isElement(node)) continue;

    if (node.tagName === "h2") {
      currentSection = typeof node.properties.id === "string" ? node.properties.id : null;
      continue;
    }

    if (currentSection === "pitfalls" && node.tagName === "ul") {
      addClass(node, "pitfalls-list");
      continue;
    }

    if (currentSection === "related" && node.tagName === "ul") {
      addClass(node, "related-list");
      for (const item of node.children) {
        if (!isElement(item, "li")) continue;
        let hasLink = false;
        visit(item, "element", (child) => {
          if (child.tagName === "a") hasLink = true;
        });
        if (!hasLink) addClass(item, "related-unwritten");
      }
      continue;
    }

    if (currentSection === "references" && node.tagName === "ul") {
      addClass(node, "references-list");
      continue;
    }

    if (currentSection === "self-check" && node.tagName === "ol") {
      let nextIdx = i + 1;
      while (nextIdx < tree.children.length && isBlank(tree.children[nextIdx])) nextIdx++;
      const details = tree.children[nextIdx];
      if (!isElement(details, "details")) continue;

      const answersOl = details.children.find((c): c is Element => isElement(c, "ol"));
      if (!answersOl) continue;

      const questions = node.children.filter((c): c is Element => isElement(c, "li"));
      const answers = answersOl.children.filter((c): c is Element => isElement(c, "li"));
      if (questions.length === 0 || questions.length !== answers.length) continue;

      const cards: ElementContent[] = [element("div", { dataSelfCheckControls: "true" }, [])];
      for (let q = 0; q < questions.length; q++) {
        const questionContent = unwrapQuestionContent(questions[q]);
        const answerChildren = answers[q].children.filter((c) => !isBlank(c));
        const wrappedAnswer =
          answerChildren.length > 0 && answerChildren.every((c) => !isElement(c, "p") && !isElement(c, "ul") && !isElement(c, "ol") && !isElement(c, "pre"))
            ? [element("p", {}, answerChildren)]
            : answerChildren;

        cards.push(
          element("details", { className: ["self-check-item"] }, [
            element("summary", { className: ["self-check-question"] }, [
              element("span", { className: ["self-check-num"], ariaHidden: "true" }, [{ type: "text", value: String(q + 1) }]),
              element("span", { className: ["self-check-qtext"] }, questionContent),
              element("span", { className: ["self-check-cue"], ariaHidden: "true" }, [{ type: "text", value: "Answer" }]),
            ]),
            element("div", { className: ["self-check-answer"] }, wrappedAnswer),
          ]),
        );
      }

      const wrapper = element("div", { className: ["self-check-list"], dataSelfCheck: "true" }, cards);
      tree.children.splice(i, nextIdx - i + 1, wrapper);
    }
  }
}

/** Rewrites links and images for the site and gives handbook conventions their DESIGN.md components. */
export function rehypeHandbook({ sourcePath, headings }: Options) {
  return (tree: Root) => {
    visit(tree, "element", (node) => {
      if (node.tagName === "a" && typeof node.properties.href === "string") {
        const href = rewriteHref(node.properties.href, sourcePath);
        if (href === null) {
          node.tagName = "span";
          node.properties = {};
        } else {
          node.properties.href = href;
        }
      }
      if (node.tagName === "td") {
        const match = statusCell.exec(toString(node).trim());
        if (match) node.children = [element("span", { dataStatus: match[1] }, [])];
      }
      if (node.tagName === "img" && typeof node.properties.src === "string") {
        node.properties.src = rewriteImageSrc(node.properties.src, sourcePath) ?? "";
        node.properties.loading = "lazy";
        node.properties.decoding = "async";
      }
    });

    // Approved shows no badge, so a status column that holds only approved pages is dropped.
    visit(tree, "element", (node) => {
      if (node.tagName === "table") dropApprovedOnlyStatusColumn(node);
    });

    // Transform Self-check Q&A pairs and tag semantic handbook sections before wrapping elements.
    transformSelfCheckAndSections(tree);

    let tldrDone = false;
    visit(tree, "element", (node, index, parent) => {
      if (!parent || index === undefined) return;

      // A paragraph holding only an image becomes a figure; the next short paragraph is its caption.
      if (node.tagName === "p") {
        const content = node.children.filter((c) => !isBlank(c));
        const img = content[0];
        if (content.length === 1 && isElement(img, "img")) {
          const siblings = parent.children;
          let next = index + 1;
          while (next < siblings.length && isBlank(siblings[next])) next++;
          const candidate = siblings[next];
          const children: ElementContent[] = [
            // Without JavaScript the link opens the SVG in a new tab; MarkdownLink upgrades it to the zoom viewer.
            element(
              "a",
              {
                className: ["figure-surface"],
                href: img.properties.src,
                target: "_blank",
                rel: ["noopener"],
                dataDiagram: typeof img.properties.alt === "string" ? img.properties.alt : "Diagram",
              },
              [img],
            ),
          ];
          if (isElement(candidate, "p") && !candidate.children.some((c) => isElement(c, "img")) && toString(candidate).length < 300) {
            children.push(element("figcaption", {}, candidate.children));
            siblings.splice(next, 1);
          }
          parent.children[index] = element("figure", { className: ["diagram"] }, children);
          return SKIP;
        }
      }

      if (node.tagName === "blockquote") {
        const firstP = node.children.find((c): c is Element => isElement(c, "p"));
        const firstText = firstP?.children[0];
        const text = toString(node).trim();
        if (!tldrDone && text.startsWith("TL;DR")) {
          tldrDone = true;
          formatTldrBox(node);
          return;
        }
        if (firstText?.type === "text") {
          const match = alertMarker.exec(firstText.value);
          if (match) {
            firstText.value = firstText.value.slice(match[0].length);
            if (match[1] === "NOTE") {
              parent.children[index] = element("aside", { className: ["callout-note"], dataCallout: "note" }, node.children);
            } else {
              firstP!.children.unshift(element("strong", {}, [{ type: "text", value: `${alertLabels[match[1]]}: ` }]));
            }
          }
        }
      }

      if (node.tagName === "table") {
        parent.children[index] = element("div", { className: ["table-wrap"], tabIndex: 0 }, [node]);
        return SKIP;
      }

      if ((node.tagName === "h2" || node.tagName === "h3") && typeof node.properties.id === "string") {
        const id = node.properties.id;
        headings.push({ depth: node.tagName === "h2" ? 2 : 3, text: toString(node), id });
        node.children.push(
          element("a", { className: ["heading-anchor"], href: `#${id}`, ariaLabel: `Link to ${toString(node)}` }, [
            { type: "text", value: "#" },
          ]),
        );
      }
    });
  };
}
