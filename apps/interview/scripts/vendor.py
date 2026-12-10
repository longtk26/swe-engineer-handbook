"""Downloads the whiteboard (Excalidraw, MIT) and React into static/vendor/, so it works offline (F09).

    python3 scripts/vendor.py        (make interview-setup runs it)

Each npm tarball is checked against its pinned sha512 before anything is extracted, and only the files named
below are written, to paths this script chooses. static/vendor/ is not committed.
"""

import base64
import hashlib
import io
import sys
import tarfile
import urllib.request
from pathlib import Path

VENDOR = Path(__file__).resolve().parents[1] / "static" / "vendor"
PACKAGES = [
    # (tarball, sha512 from the npm registry, {path in the tarball (or a folder ending in /): where it goes})
    (
        "https://registry.npmjs.org/react/-/react-18.3.1.tgz",
        "wS+hAgJShR0KhEvPJArfuPVN1+Hz1t0Y6n5jLrGQbkb4urgPE/0Rve+1kMB1v/oWgHgm4WIcV+i7F2pTVj+2iQ==",
        {"package/umd/react.production.min.js": "react.production.min.js", "package/LICENSE": "LICENSE-react"},
    ),
    (
        "https://registry.npmjs.org/react-dom/-/react-dom-18.3.1.tgz",
        "5m4nQKp+rZRb09LNH59GM4BxTh9251/ylbKIbpe7TpGxfJ+9kv6BLkLBXIjjspbgbnIBNqlI23tRnTWT0snUIw==",
        {"package/umd/react-dom.production.min.js": "react-dom.production.min.js", "package/LICENSE": "LICENSE-react-dom"},
    ),
    (
        "https://registry.npmjs.org/@excalidraw/excalidraw/-/excalidraw-0.17.6.tgz",
        "fyCl+zG/Z5yhHDh5Fq2ZGmphcrALmuOdtITm8gN4d8w4ntnaopTXcTfnAAaU3VleDC6LhTkoLOTG6P5kgREiIg==",
        {
            "package/dist/excalidraw.production.min.js": "excalidraw/excalidraw.production.min.js",
            "package/dist/excalidraw.production.min.js.LICENSE.txt": "excalidraw/LICENSE.txt",
            "package/dist/excalidraw-assets/": "excalidraw/excalidraw-assets/",
        },
    ),
]
MARKER = VENDOR / ".versions"


def fetch(url: str, sha512: str) -> bytes:
    with urllib.request.urlopen(url, timeout=120) as r:
        data = r.read()
    got = base64.b64encode(hashlib.sha512(data).digest()).decode()
    if got != sha512:
        sys.exit(f"checksum mismatch for {url}: refusing to install it")
    return data


def extract(data: bytes, files: dict[str, str]) -> int:
    n = 0
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        for m in tar.getmembers():
            if not m.isfile():
                continue
            for src, dst in files.items():
                if src.endswith("/") and m.name.startswith(src):
                    rel = m.name[len(src):]
                    if ".." in Path(rel).parts:
                        continue
                    target = VENDOR / dst / rel
                elif m.name == src:
                    target = VENDOR / dst
                else:
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(tar.extractfile(m).read())
                n += 1
    return n


def main() -> None:
    wanted = "\n".join(url for url, _, _ in PACKAGES)
    if MARKER.is_file() and MARKER.read_text() == wanted:
        print("whiteboard ready (static/vendor/)")
        return
    for url, sha, files in PACKAGES:
        print(f"downloading {url.rsplit('/', 1)[-1]}")
        count = extract(fetch(url, sha), files)
        if count < len([f for f in files if not f.endswith("/")]):
            sys.exit(f"{url}: some files were missing from the package")
    MARKER.write_text(wanted)
    print("whiteboard ready (static/vendor/)")


if __name__ == "__main__":
    main()
