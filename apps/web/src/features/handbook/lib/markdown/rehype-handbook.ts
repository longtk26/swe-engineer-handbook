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
          node.properties.className = ["tldr"];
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
