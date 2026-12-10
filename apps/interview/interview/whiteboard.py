"""An Excalidraw whiteboard read as text, so the interviewer can talk about the candidate's actual drawing (F09).

The page sends the scene's elements (Excalidraw's own JSON). This turns them into lines such as
    box "API servers" (inside "Region A")
    "Load balancer" → "API servers": "HTTP"
    text "~10k QPS at peak"
and lists what changed since the last turn. An arrow counts as connected to a shape when Excalidraw bound it,
or when its end lies on or near the shape: people often draw arrows that stop just short of a box.
"""

NEAR = 40  # pixels around a shape that still count as "on" it, for an arrow's end
SHAPES = {"rectangle": "box", "ellipse": "circle", "diamond": "diamond", "frame": "frame"}
MAX_LINES = 120


def _alive(elements: list) -> list[dict]:
    return [e for e in elements if isinstance(e, dict) and not e.get("isDeleted")]


def _box(e: dict) -> tuple[float, float, float, float]:
    x, y, w, h = (float(e.get(k) or 0) for k in ("x", "y", "width", "height"))
    return min(x, x + w), min(y, y + h), max(x, x + w), max(y, y + h)


def _inside(inner: dict, outer: dict) -> bool:
    a, b = _box(inner), _box(outer)
    return inner is not outer and a[0] >= b[0] and a[1] >= b[1] and a[2] <= b[2] and a[3] <= b[3] \
        and (a[2] - a[0]) * (a[3] - a[1]) < (b[2] - b[0]) * (b[3] - b[1])


def _clean(text: str) -> str:
    return " ".join(str(text or "").split())


def describe(elements: list) -> list[str]:
    """The whiteboard as lines of text, shapes first (top to bottom, left to right), then arrows, then free text."""
    alive = _alive(elements)
    by_id = {e.get("id"): e for e in alive}
    labels: dict[str, str] = {}  # shape or arrow id → its bound text
    free = []
    for e in alive:
        if e.get("type") != "text":
            continue
        text = _clean(e.get("originalText") or e.get("text"))
        if not text:
            continue
        if e.get("containerId") in by_id:
            labels[e["containerId"]] = text
        else:
            free.append(e)
    shapes = sorted((e for e in alive if e.get("type") in SHAPES), key=lambda e: (round(_box(e)[1] / 40), _box(e)[0]))
    unlabeled = {}
    for e in shapes:
        if e["id"] not in labels:
            kind = SHAPES[e["type"]]
            unlabeled[kind] = unlabeled.get(kind, 0) + 1
            labels[e["id"]] = f"unlabeled {kind} {unlabeled[kind]}"
    name = lambda e: labels[e["id"]] if labels[e["id"]].startswith("unlabeled") else f'"{labels[e["id"]]}"'

    lines = []
    for e in shapes:
        parents = [o for o in shapes if _inside(e, o)]
        where = ""
        if parents:
            parent = min(parents, key=lambda o: (_box(o)[2] - _box(o)[0]) * (_box(o)[3] - _box(o)[1]))
            where = f" (inside {name(parent)})"
        kind = "" if labels[e["id"]].startswith("unlabeled") else f"{SHAPES[e['type']]} "
        lines.append(f"{kind}{name(e)}{where}")

    def at_end(arrow: dict, which: int, binding: str) -> dict | None:
        bound = (arrow.get(binding) or {}).get("elementId")
        if bound in by_id and by_id[bound].get("type") in SHAPES:
            return by_id[bound]
        pts = arrow.get("points") or [[0, 0]]
        px, py = float(arrow.get("x") or 0) + pts[which][0], float(arrow.get("y") or 0) + pts[which][1]
        near = [s for s in shapes if _box(s)[0] - NEAR <= px <= _box(s)[2] + NEAR and _box(s)[1] - NEAR <= py <= _box(s)[3] + NEAR]
        return min(near, key=lambda s: (_box(s)[2] - _box(s)[0]) * (_box(s)[3] - _box(s)[1])) if near else None

    lines_count = 0
    for a in alive:
        if a.get("type") not in ("arrow", "line"):
            continue
        start, end = at_end(a, 0, "startBinding"), at_end(a, -1, "endBinding")
        if a.get("type") == "line" and not (start and end):
            lines_count += 1
            continue
        head_start, head_end = a.get("startArrowhead"), a.get("endArrowhead")
        sign = "↔" if head_start and head_end else "←" if head_start else "→" if head_end or a["type"] == "arrow" else "—"
        left = name(start) if start else "(nothing)"
        right = name(end) if end else "(nothing)"
        label = f': "{labels[a["id"]]}"' if a["id"] in labels else ""
        lines.append(f"{left} {sign} {right}{label}")
    for t in sorted(free, key=lambda e: (round(_box(e)[1] / 40), _box(e)[0])):
        lines.append(f'text "{_clean(t.get("originalText") or t.get("text"))}"')
    strokes = sum(1 for e in alive if e.get("type") == "freedraw")
    images = sum(1 for e in alive if e.get("type") == "image")
    extras = [f"{n} {what}" for n, what in ((strokes, "freehand strokes"), (lines_count, "loose lines"), (images, "images")) if n]
    if extras:
        lines.append("also: " + ", ".join(extras))
    return lines[:MAX_LINES] + ([f"… and {len(lines) - MAX_LINES} more"] if len(lines) > MAX_LINES else [])


def text(lines: list[str]) -> str:
    return "\n".join(f"- {line}" for line in lines) if lines else "(the whiteboard is empty)"


def changes(before: list[str], after: list[str]) -> str:
    """What was added and removed since the last turn, as text; '' when nothing changed."""
    added = [x for x in after if x not in before]
    removed = [x for x in before if x not in after]
    parts = []
    if added:
        parts.append("added: " + "; ".join(added))
    if removed:
        parts.append("removed: " + "; ".join(removed))
    return "\n".join(parts)
