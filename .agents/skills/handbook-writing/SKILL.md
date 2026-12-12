---
name: handbook-writing
description: How to write and rewrite pages in this handbook (concept pages, section READMEs, design pages) so they are fast to read. Start from the problem before the concept, keep text in short blocks, and explain with a diagram plus a one-line summary. Use for any page under concepts/, whether you draft it in Claude Code, in agy or through the interview app.
---

# Writing handbook pages

The owner reads these pages to learn and to review. Long paragraphs tire the reader, and a concept explained before its problem doesn't stick. Every page follows the three rules below, on top of the writing rules in `CLAUDE.md` and the template in `templates/`.

## 1. Problem first, then the concept

Nobody invented a concept for its own sake: someone hit a problem first. Show that problem before naming the answer.

- **`## The problem` opens the page**, right after the TL;DR. Give one concrete situation where the obvious approach breaks: a small scenario with real numbers ("a 40-turn agent session resends 120,000 tokens on every turn"). Not a definition, not a history lesson.
- **End that section with the question the concept answers**, e.g. *"How do we keep the conversation going without resending all of it?"* The next section answers it.
- **Do the same inside the page.** Each `###` part of "How it works" opens with the smaller problem it solves (one sentence), then the mechanism.
- **Name the concept after the reader feels the need for it.** A term may appear in the TL;DR. In the body, explain it where it solves something.

## 2. Short blocks, not walls

- **A paragraph is at most 3 sentences** (about 60 words). Longer: split it, or turn it into steps, bullets or a table.
- **One idea per block.** Steps are a numbered list, options or trade-offs are a table, and a set of rules is bullets with a **bold lead-in**.
- **Length:** a concept page is about 900–1,600 words, code and self-check included. Over 2,000 words means two pages, or cuts. The interview-relevant core comes first; edge cases go last or go.
- **Cut** history, vendor marketing, lists of every option, hedges ("it's worth noting that"), and anything said twice.
- **Show, don't describe:** a 5–15 line code or config snippet, or a before/after pair, beats a paragraph about it.

## 3. A picture, then a one-line summary

Readers get a flow or a structure from a picture faster than from prose. Every concept page has at least one diagram, and most have two or three:

| Where | What the diagram shows |
|---|---|
| `## The problem` | Often a **before** picture: where the naive way breaks (the red step, the overflowing box) |
| `## How it works` | Always: the mechanism as a flow, a loop, a layered structure or a sequence |
| A `###` part with its own moving pieces | When the text would otherwise need a paragraph to say what connects to what |
| Section README | One overview diagram of how the section's concepts fit together |

Each diagram is followed by its summary, then the details:

```markdown
![The agent loop: call the model, run tools, append results, repeat](diagrams/agent-loop.drawio.svg)

**In short:** the model only decides; your code runs the loop and the tools, and it stops on the API's stop signal.

1. …the steps the picture shows, one line each
```

- **The summary is one or two sentences in bold "In short:"**, saying what to notice, not describing the boxes.
- **Then the details**: short steps or bullets that follow the picture's order and labels.
- **A process the reader must follow step by step** (a loop, a request's path, a handshake, a pipeline where order matters): make it a **step-by-step GIF**. The diagram stays still and each frame outlines the step's boxes in orange, with a caption underneath ("3/5 Branch on the stop reason"). Words alone often fail here. Use one GIF per page at most, for the process the page is about; everything else stays a still diagram.

### Making the diagrams

Diagrams are draw.io `.drawio.svg` files in a `diagrams/` folder next to the page. Follow the `drawio` skill and [F04](../../../docs/features/F04-diagrams.md): role colours with `classDef` from F04's palette (blue `#EEF4FF`/`#9DB8F2` steps, purple `#F3EEFF`/`#B9A6F0` data and models, green `#E7F6EC`/`#8BCB9F` results, yellow `#FFF6E0`/`#E8C36A` decisions, orange `#FFF0E5`/`#F0B48A` rework and retries, gray `#F2F4F7`/`#B8C0CC` outside systems; for the problem picture, the breaking step may use red `#FDECEC`/`#E58C8C`), `config: layout: elk` for loops, subgraphs styled quietly (`style <subgraph id> fill:#FFFFFF,stroke:#B8C0CC`, or draw.io fills them a loud yellow), short labels (2–5 words a box), at most about 10 boxes. Split a bigger picture into two.

- **Write the Mermaid source to `diagrams/<name>.mmd`** next to the page, and embed `diagrams/<name>.drawio.svg` in the page.
- **Render it with `make diagrams`** (it runs `scripts/diagrams.py`: Mermaid → `.drawio` → `.drawio.svg` with the light theme, plus a PNG under `.diagram-check/` to look at). If you can't run it, for example in a headless draft where only read commands run, leave the `.mmd` files: the interview app renders them after your turn and shows you the PNGs.
- **Look at every PNG.** Fix overlapping labels, cut-off text and crossing lines in the `.mmd`, then render again.

### Making a step-by-step GIF

Name the source `diagrams/<name>.steps.mmd` and add one comment line per step, in order: the node ids to outline, then the caption (under about 60 characters, a full thought, not a label):

```
flowchart LR
  A[Build context] --> B[Call model] --> C{Tool call?}
  C -- yes --> D[Run tool] -- append result --> A
  C -- no --> E[Final answer]
  %% step: A | Your code builds the context: prompt, tools, history
  %% step: B | The model reads it and replies
  %% step: C | Branch on the API's stop reason, never on the prose
  %% step: D | Run the tool, append its result, loop back
  %% step: E | No tool call: the loop ends with the answer
```

`make diagrams` turns it into `diagrams/<name>.gif` (about 2 seconds a step, looping) and writes each frame to `.diagram-check/` to look at. Unlike other sources, the `.steps.mmd` stays and goes into git, so the GIF can be rebuilt. Embed the GIF like any diagram, then **In short:**, then a numbered list matching the steps:

```markdown
![The agent loop, step by step](diagrams/agent-loop.gif)

**In short:** …
```

## Page shape (concept page)

```
> **TL;DR:** 2–3 sentences you could say in an interview
## The problem        concrete breaking scenario (+ before diagram) → the question
## How it works       diagram → **In short:** → steps; ### parts open with their sub-problem
## In practice        a small real snippet or setting, common defaults
## Pitfalls           only where readers really slip (optional)
## Self-check / Related / References   as in the template
```

Design pages (`templates/design.md`) and section READMEs follow the same three rules inside their own structure: the requirements or the section intro start from the problem, and each part leads with a picture and its summary.

## Before you finish

- [ ] The page opens with a concrete problem and ends that section with the question.
- [ ] No paragraph over 3 sentences, and the page is under about 1,600 words.
- [ ] At least one diagram, each followed by **In short:** and then the details. The page's main process is a step-by-step GIF when words alone would be hard to follow.
- [ ] Every diagram was rendered and its PNG checked (or its `.mmd` left for the app to render).
- [ ] Status, progress tables and two-way Related links, as `CLAUDE.md` says.
