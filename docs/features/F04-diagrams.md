# F04 Diagrams

| Status | Related features |
|---|---|
| Done | [F02 Concept page template](F02-concept-template.md), [F06 Handbook website](F06-handbook-website.md), [F09 System design and design interviews](F09-system-design-and-design-interviews.md) |

## In short

Diagrams are drawn with draw.io and saved as `.drawio.svg` files. Each file is an ordinary image in the page, and it also contains the full diagram, so draw.io can open and edit it.

## Why

Some concepts are much easier to understand as a picture: a pipeline, a loop, a request going through several parts. One file that is both the image and the editable source means no separate source file can get out of date.

## How it works

![From Mermaid text to an editable .drawio.svg](diagrams/diagram-pipeline.drawio.svg)

Claude writes the diagram as short text, draw.io turns it into a diagram, and the saved SVG is both the image and the source.

1. Claude writes the diagram as Mermaid text, or as draw.io XML when it needs exact positions. A loop such as the [review workflow](diagrams/review-workflow.drawio.svg) needs XML, because the automatic layout puts its labels on top of each other.
2. The draw.io desktop app turns it into an editable diagram, then exports it as `name.drawio.svg` with the diagram embedded and the light theme (`-e --theme light`). Without the light theme, draw.io writes colours that turn dark when the reader's screen is in dark mode.
3. The temporary files are deleted. Only the `.drawio.svg` is kept.

**`make diagrams`** does steps 2 and 3 for every `diagrams/*.mmd` it finds (or `p=<folder>`), and writes a PNG of each to `.diagram-check/` (not in git) to look at. `keep=1` keeps the `.mmd` while you fix a diagram. It finds draw.io on macOS, on PATH, or under WSL at `/mnt/c/Program Files/draw.io/draw.io.exe` (`DRAWIO=` overrides). **Step-by-step GIFs:** a source named `<name>.steps.mmd` with one `%% step: <node ids> | <caption>` line per step becomes `<name>.gif`. draw.io converts the Mermaid once, the script outlines each step's nodes in the XML (so every frame has the same layout), exports a PNG per step, and ffmpeg adds the caption and joins the frames (about 2 seconds each, looping). The `.steps.mmd` stays in git so the GIF can be rebuilt. A headless draft (F07) only writes the `.mmd` files: the app renders them and shows the drafter the PNGs to fix.
4. The page shows it like any image: `![Short description](diagrams/name.drawio.svg)`.

**Editing a diagram yourself:** open the `.drawio.svg` in the draw.io desktop app, change it, and save. To edit it inside VS Code instead, install the *Draw.io Integration* extension (`hediet.vscode-drawio`).

**Tools used:**

| Tool | Used for |
|---|---|
| `drawio` skill (from `jgraph/drawio-mcp`, in `.agents/skills/drawio/`) | Tells Claude how to write and export diagrams |
| draw.io desktop 32.6.1 | Converts Mermaid, exports SVG with the diagram embedded |
| `scripts/diagrams.py` (`make diagrams`) | Runs the conversion and export for every `.mmd`, and renders PNGs to check |
| ffmpeg | Turns the frames of a `.steps.mmd` into a looping GIF |

## Rules

- **When to draw:** every concept page has at least one diagram (owner's decision, 2026-12-12): the mechanism under How it works, and often a "before" picture of the problem. A flow, a pipeline, a lifecycle, a structure of parts or a comparison with structure always gets one. A process the reader must follow step by step (a loop, a request's path, a handshake) gets a step-by-step GIF: the same still diagram, with each frame outlining one step in orange and a caption underneath. At most one GIF a page. Every section overview gets one.
- **Where:** a `diagrams/` folder next to the page that uses it.
- **Names:** lowercase and hyphenated, describing the content, e.g. `rag-pipeline.drawio.svg`.
- **In the page:** a short description in the image's alt text, then **In short:** with one or two sentences saying what to notice, then the details.
- **Where it's needed:** a concept page that talks about a diagram shows it, even when the section overview has the same one. No "see the diagram in the overview" pointers.
- **Colours by role,** from draw.io's calm palette, the same in every diagram: blue (`#EEF4FF`/`#9DB8F2`) for steps, purple (`#F3EEFF`/`#B9A6F0`) for data and models, green (`#E7F6EC`/`#8BCB9F`) for results, yellow (`#FFF6E0`/`#E8C36A`) for decisions, orange (`#FFF0E5`/`#F0B48A`) for rework and retries, gray (`#F2F4F7`/`#B8C0CC`) for outside systems.
- **Loops and branches:** for a Mermaid flowchart with a loop back, try the ELK layout (`config: layout: elk`) and keep whichever layout renders cleaner; when labels still overlap, write XML with fixed positions.
- **Check before keeping it:** Claude renders each diagram and looks at it. Overlapping labels or crossing lines get fixed before the diagram goes into a page.
- Never edit the SVG by hand; edit it in draw.io.
- **On the website** a diagram opens in a viewer when clicked, where readers can zoom and move it, so a detailed diagram stays readable on a phone ([F06](F06-handbook-website.md)).

## Next steps

None for now.
