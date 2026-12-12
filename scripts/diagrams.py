"""Render Mermaid diagram sources into the handbook's .drawio.svg files (F04).

For each diagrams/<name>.mmd: Mermaid -> <name>.drawio -> <name>.drawio.svg (diagram embedded, light theme),
plus a PNG in .diagram-check/ to look at. The .mmd and .drawio are deleted afterwards unless --keep is given.

    python3 -I scripts/diagrams.py                 # every .mmd under concepts/ and docs/
    python3 -I scripts/diagrams.py concepts/ai/10-ai-agents --keep
    python3 -I scripts/diagrams.py --clean         # delete leftover .mmd sources that already have an SVG

A step-by-step GIF: name the source diagrams/<name>.steps.mmd and add one comment line per step,
    %% step: B | Call the model with the context
    %% step: C,D | Run the tools it asked for
(node ids to highlight | caption). Each step becomes a frame with those nodes outlined in orange and the caption
underneath; the frames loop as <name>.gif. The .steps.mmd source stays (it's in git) so the GIF can be rebuilt.
Needs ffmpeg.

Exit codes: 0 done, 1 a diagram failed to render, 2 no draw.io desktop CLI found.
With --json, prints {"rendered": [{"source", "svg", "png"}], "failed": [{"source", "error"}]}.
"""

import argparse
import copy
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
CHECK_DIR = REPO / ".diagram-check"
DEFAULT_ROOTS = ("concepts", "docs")
CANDIDATES = (
    "/Applications/draw.io.app/Contents/MacOS/draw.io",
    "/mnt/c/Program Files/draw.io/draw.io.exe",
    "/opt/drawio/drawio",
)
TIMEOUT = 120
STEP = re.compile(r"^\s*%%\s*step:\s*([^|]+)\|\s*(.+?)\s*$", re.MULTILINE)
HIGHLIGHT = "strokeColor=#E8590C;strokeWidth=5"
FRAME_SECONDS = 2.2
FONTS = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/Library/Fonts/Arial.ttf",
)


def find_drawio() -> str | None:
    if os.environ.get("DRAWIO"):
        return os.environ["DRAWIO"]
    for name in ("drawio", "draw.io"):
        if shutil.which(name):
            return shutil.which(name)
    return next((c for c in CANDIDATES if Path(c).is_file()), None)


def sources(paths: list[str]) -> list[Path]:
    found: list[Path] = []
    for p in paths or [str(REPO / r) for r in DEFAULT_ROOTS]:
        path = Path(p).resolve()
        if path.is_file() and path.suffix == ".mmd":
            found.append(path)
        elif path.is_dir():
            found += sorted(m for m in path.rglob("*.mmd") if "node_modules" not in m.parts)
    return found


def _run(drawio: str, cwd: Path, *args: str) -> None:
    # Run from the diagram's folder with bare file names: the Windows build under WSL can't read /home/... paths.
    proc = subprocess.run([drawio, *args], cwd=cwd, capture_output=True, text=True, timeout=TIMEOUT, check=False)
    out = cwd / args[args.index("-o") + 1]
    if proc.returncode != 0 or not out.is_file():
        raise RuntimeError((proc.stderr or proc.stdout or f"draw.io wrote no {out.name}").strip()[:400])


def _check_name(folder: Path, name: str) -> Path:
    rel = folder.relative_to(REPO) if folder.is_relative_to(REPO) else Path(folder.parent.name)
    return CHECK_DIR / ("-".join([p for p in rel.parts if p not in ("concepts", "diagrams")] + [name]) + ".png")


def _png_size(path: Path) -> tuple[int, int]:
    return struct.unpack(">II", path.read_bytes()[16:24])


def _ffmpeg(cwd: Path, *args: str) -> None:
    proc = subprocess.run(
        ["ffmpeg", "-v", "error", "-y", *args], cwd=cwd, capture_output=True, text=True, timeout=TIMEOUT, check=False
    )
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg: {proc.stderr.strip()[:400]}")


def _highlight(tree: ET.ElementTree, ids: list[str]) -> ET.ElementTree:
    """A copy of the diagram with the Mermaid nodes `ids` outlined in orange."""
    frame = copy.deepcopy(tree)
    found = set()
    for el in frame.iter():
        node = el.get("mermaidId", "").removeprefix("n:")
        if node not in ids or not el.get("mermaidId", "").startswith("n:"):
            continue
        cell = el if "style" in el.attrib else el.find("mxCell")
        if cell is None:
            continue
        kept = [p for p in cell.get("style", "").split(";") if p and not p.startswith(("strokeColor=", "strokeWidth="))]
        cell.set("style", ";".join(kept + [HIGHLIGHT]) + ";")
        found.add(node)
    if set(ids) - found:
        raise RuntimeError(f"no node with id {', '.join(sorted(set(ids) - found))} in the diagram")
    return frame


def render_steps(src: Path, drawio: str) -> dict:
    """<name>.steps.mmd -> <name>.gif: one frame per `%% step:` line, its nodes outlined, its caption below."""
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg is needed for a .steps.mmd GIF")
    base = src.read_text()
    steps = [([i.strip() for i in ids.split(",") if i.strip()], caption) for ids, caption in STEP.findall(base)]
    if not steps:
        raise RuntimeError("a .steps.mmd needs `%% step: <node ids> | <caption>` lines")
    font = next((f for f in FONTS if Path(f).is_file()), None)
    name = src.name.removesuffix(".steps.mmd")
    folder = src.parent
    CHECK_DIR.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder, prefix=".frames-") as tmp:
        work = Path(tmp)
        # Convert once and highlight in the XML: every frame keeps the same layout, and Mermaid's `style` lines
        # get mangled by draw.io's converter when the node also has a class.
        shutil.copy(src, work / "base.mmd")
        _run(drawio, work, "-x", "-f", "xml", "-o", "base.drawio", "base.mmd")
        tree = ET.parse(work / "base.drawio")
        raw = []
        for k, (ids, _) in enumerate(steps, 1):
            _highlight(tree, ids).write(work / f"f{k:02}.drawio", encoding="utf-8")
            png = f"f{k:02}.png"
            _run(
                drawio, work, "-x", "-f", "png", "-b", "16", "-s", "2", "--theme", "light", "-o", png, f"f{k:02}.drawio"
            )
            raw.append(work / png)
        width = max(_png_size(p)[0] for p in raw)
        height = max(_png_size(p)[1] for p in raw)
        frames = []
        for k, (p, (_, caption)) in enumerate(zip(raw, steps), 1):
            (work / f"c{k:02}.txt").write_text(f"{k}/{len(steps)}   {caption}")
            vf = f"pad={width}:{height + 90}:(ow-iw)/2:0:white"
            if font:
                vf += f",drawtext=fontfile={font}:textfile=c{k:02}.txt:x=32:y=h-62:fontsize=34:fontcolor=0x1F2937"
            out = work / f"s{k:02}.png"
            _ffmpeg(work, "-i", p.name, "-vf", vf, out.name)
            check = _check_name(folder, f"{name}-step{k}")
            shutil.copy(out, check)
            frames.append((out, str(check)))
        listing = (
            "".join(f"file '{f.name}'\nduration {FRAME_SECONDS}\n" for f, _ in frames)
            + f"file '{frames[-1][0].name}'\n"
        )
        (work / "list.txt").write_text(listing)
        palette = "scale='min(1600,iw)':'min(1600,ih)':force_original_aspect_ratio=decrease:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none"
        _ffmpeg(work, "-f", "concat", "-safe", "0", "-i", "list.txt", "-vf", palette, "-loop", "0", "out.gif")
        shutil.move(work / "out.gif", folder / f"{name}.gif")
    return {
        "source": str(src),
        "gif": str(folder / f"{name}.gif"),
        "png": frames[0][1],
        "frames": [c for _, c in frames],
    }


def render(src: Path, drawio: str, keep: bool) -> dict:
    if src.name.endswith(".steps.mmd"):
        return render_steps(src, drawio)
    name = src.name.removesuffix(".mmd")
    folder = src.parent
    xml, svg, png = f"{name}.drawio", f"{name}.drawio.svg", f"{name}.check.png"
    _run(drawio, folder, "-x", "-f", "xml", "-o", xml, src.name)
    try:
        _run(drawio, folder, "-x", "-f", "svg", "-e", "--theme", "light", "-o", svg, xml)
        _run(drawio, folder, "-x", "-f", "png", "-b", "10", "-s", "2", "--theme", "light", "-o", png, xml)
    finally:
        (folder / xml).unlink(missing_ok=True)
    CHECK_DIR.mkdir(exist_ok=True)
    check = _check_name(folder, name)
    shutil.move(folder / png, check)
    if not keep:
        src.unlink()
    return {"source": str(src), "svg": str(folder / svg), "png": str(check)}


def clean(paths: list[str]) -> list[str]:
    removed = []
    for src in sources(paths):
        if src.name.endswith(".steps.mmd"):  # the GIF's source: kept in git
            continue
        if src.with_name(src.name.removesuffix(".mmd") + ".drawio.svg").is_file():
            src.unlink()
            removed.append(str(src))
    return removed


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="*", help=".mmd files or folders (default: concepts/ and docs/)")
    ap.add_argument("--keep", action="store_true", help="keep the .mmd sources, to fix and render again")
    ap.add_argument("--clean", action="store_true", help="only delete .mmd sources that already have their SVG")
    ap.add_argument("--json", action="store_true", help="print the result as JSON")
    args = ap.parse_args()

    if args.clean:
        removed = clean(args.paths)
        print(json.dumps({"removed": removed}) if args.json else "\n".join(f"removed {r}" for r in removed))
        return 0
    todo = sources(args.paths)
    drawio = find_drawio()
    if todo and not drawio:
        msg = "no draw.io desktop CLI found: install draw.io desktop or set DRAWIO=/path/to/draw.io"
        print(json.dumps({"rendered": [], "failed": [], "error": msg}) if args.json else msg, file=sys.stdout)
        return 2
    rendered, failed = [], []
    for src in todo:
        try:
            rendered.append(render(src, drawio, args.keep))
        except (RuntimeError, subprocess.TimeoutExpired) as e:
            failed.append({"source": str(src), "error": str(e)})
    if args.json:
        print(json.dumps({"rendered": rendered, "failed": failed}))
    else:
        for r in rendered:
            out = Path(r.get("svg") or r["gif"])
            out = out.relative_to(REPO) if out.is_relative_to(REPO) else out
            print(f"{out}  (check: {', '.join(Path(p).name for p in r.get('frames', [r['png']]))} in .diagram-check/)")
        for f in failed:
            print(f"FAILED {f['source']}: {f['error']}", file=sys.stderr)
        if not todo:
            print("no .mmd diagram sources found")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
