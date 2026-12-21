#!/usr/bin/env python3
"""Create the recruiter-facing GitHub Pages artifact for the wix 2026 lookbook.

The artifact is a closed allowlist computed from the published homepage: start at
wix/index.html, follow local HTML/CSS/JS/manifest references, and copy only the
files that exist inside the repository. Internal dashboards and retired redirect
routes listed in wix/public-routes.json are never published (component examples
are published only when a public page links to them). The full source tree is not
a public asset catalogue; everything not reachable from the homepage stays out of
_recruiter_release/ and returns 404.
"""
from __future__ import annotations

import json
import posixpath
import re
from pathlib import Path
from shutil import copy2, rmtree

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_recruiter_release"
WIX = ROOT / "wix"
ENTRY = "wix/index.html"

ROUTES = json.loads((WIX / "public-routes.json").read_text(encoding="utf-8"))
EXCLUDED_ROUTES = frozenset(
    "wix/" + str(route)
    for key in ("internal_not_navigation", "retired_redirects")
    for route in ROUTES.get(key, [])
)

ATTR_RE = re.compile(r'(?:href|src|poster|data-src|data-fallback-src|data-nav-cta)="([^"]+)"')
SRCSET_RE = re.compile(r'srcset="([^"]+)"')
URL_RE = re.compile(r"url\(['\"]?([^)'\"]+)")
JS_ASSET_RE = re.compile(
    r'["\']([^"\']+\.(?:webp|png|jpg|jpeg|svg|json|mp4|webm|glb|gltf|woff2?|ttf|css|js))["\']'
)
JSON_ASSET_RE = re.compile(
    r"^[A-Za-z0-9_./\-]+\.(?:webp|png|jpg|jpeg|svg|json|mp4|webm|glb|gltf|woff2?|ttf)$"
)


def _norm(ref: str, base_rel: str) -> str | None:
    ref = ref.strip().split("#")[0].split("?")[0]
    if not ref or ref.startswith(("http", "mailto:", "tel:", "data:", "javascript:", "//", "${")):
        return None
    if "${" in ref or "%%" in ref:
        return None
    joined = posixpath.normpath(posixpath.join(posixpath.dirname(base_rel), ref))
    if joined.startswith("..") or joined.startswith("/") or joined.startswith("_recruiter_release"):
        return None
    return joined


def _text_refs(text: str, rel: str) -> list[str]:
    refs: list[str] = []
    for m in ATTR_RE.finditer(text):
        refs.append(m.group(1))
    for m in SRCSET_RE.finditer(text):
        for cand in m.group(1).split(","):
            part = cand.strip().split(" ")[0]
            if part:
                refs.append(part)
    for m in URL_RE.finditer(text):
        refs.append(m.group(1))
    if rel.endswith(".js"):
        for m in JS_ASSET_RE.finditer(text):
            refs.append(m.group(1))
    return refs


def _json_refs(text: str, rel: str) -> list[str]:
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        return []
    found: list[str] = []

    def walk(node: object) -> None:
        if isinstance(node, str):
            if JSON_ASSET_RE.match(node):
                found.append(node)
        elif isinstance(node, dict):
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(data)
    return found


def closure() -> tuple[set[str], set[str]]:
    seen: set[str] = set()
    todo = [ENTRY]
    files: set[str] = set()
    missing: set[str] = set()
    while todo:
        rel = todo.pop()
        if rel in seen or rel in EXCLUDED_ROUTES:
            continue
        seen.add(rel)
        path = ROOT / rel
        if not path.is_file():
            missing.add(rel)
            continue
        files.add(rel)
        if rel.lower().endswith((".html", ".css", ".js", ".json")):
            text = path.read_text(encoding="utf-8", errors="replace")
            for raw in _text_refs(text, rel):
                nxt = _norm(raw, rel)
                if nxt and nxt not in seen:
                    todo.append(nxt)
            if rel.endswith(".json"):
                for item in _json_refs(text, rel):
                    # Manifest paths may be repo-root relative, wix/ relative, or JSON relative.
                    options = []
                    for raw in (item, posixpath.join("wix", item.lstrip("/"))):
                        norm = posixpath.normpath(raw)
                        if not norm.startswith(("..", "/")):
                            options.append(norm)
                    rel_norm = _norm(item, rel)
                    if rel_norm:
                        options.append(rel_norm)
                    for cand in options:
                        if (ROOT / cand).is_file():
                            if cand not in seen:
                                todo.append(cand)
                            break
    return files, missing


def main() -> None:
    if OUT.exists():
        rmtree(OUT)
    OUT.mkdir(parents=True)
    files, missing = closure()
    total_bytes = 0
    for rel in sorted(files):
        source = ROOT / rel
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        if rel == "wix/constellation-brush.html":
            # Its old back link pointed to a route that the strict release retired.
            dest.write_text(
                source.read_text(encoding="utf-8").replace(
                    'href="melodia-living-worlds.html"', 'href="index.html"'
                ),
                encoding="utf-8",
            )
        else:
            copy2(source, dest)
        total_bytes += dest.stat().st_size
    (OUT / "index.html").write_text(
        """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="0;url=wix/index.html">
<link rel="canonical" href="https://www.fromageart.xyz/"><title>Brennan Shepherd — Portfolio</title></head>
<body><p><a href="wix/index.html">Enter the portfolio</a></p></body></html>""",
        encoding="utf-8",
    )
    (OUT / "404.html").write_text(
        """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Not published — Brennan Shepherd</title><style>body{background:#170f20;color:#fff4f3;font:24px/1.5 Georgia,serif;min-height:70vh;display:grid;place-items:center;padding:30px}main{max-width:620px;text-align:center}a{color:#edb9d0}</style></head>
<body><main><h1>This work is not in the public portfolio.</h1><p>Only the current selected edit is published.</p><a href="/my-site/wix/index.html">Return to the portfolio</a></main></body></html>""",
        encoding="utf-8",
    )
    (OUT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nSitemap: https://fromage3900.github.io/my-site/sitemap.xml\n",
        encoding="utf-8",
    )
    pages = sorted(rel for rel in files if rel.lower().endswith(".html"))
    sitemap_pages = [route for route in ROUTES.get("canonical", []) if ("wix/" + str(route)) in files]
    (OUT / "sitemap.xml").write_text(
        """<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
"""
        + "".join(
            f"<url><loc>https://fromage3900.github.io/my-site/wix/{route}</loc></url>\n"
            for route in sitemap_pages
        )
        + "</urlset>\n",
        encoding="utf-8",
    )
    (OUT / ".nojekyll").write_text("", encoding="utf-8")
    manifest = {
        "release_contract": "closure-allowlist/v2",
        "entry": ENTRY,
        "pages": pages,
        "files": len(files) + 6,
        "bytes": total_bytes,
    }
    (OUT / "published-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    expected = set(files) | {
        "index.html",
        "404.html",
        "robots.txt",
        "sitemap.xml",
        ".nojekyll",
        "published-manifest.json",
    }
    actual = {p.relative_to(OUT).as_posix() for p in OUT.rglob("*") if p.is_file()}
    if expected != actual:
        raise RuntimeError(f"Release not closed: unexpected={actual - expected}; missing={expected - actual}")
    leaked = sorted(rel for rel in actual if rel in EXCLUDED_ROUTES)
    if leaked:
        raise RuntimeError(f"Excluded internal/retired route leaked into release: {leaked}")
    home = OUT / "wix/index.html"
    if not home.is_file():
        raise RuntimeError("Homepage missing from release.")
    home_text = home.read_text(encoding="utf-8")
    if 'threejs-ta-showcase.html' not in home_text or 'contact-sheets.html' not in home_text:
        raise RuntimeError("2026 lookbook entry points missing from homepage.")
    print(
        f"[OK] Public release: {len(pages)} pages; {len(actual)} total files; "
        f"{total_bytes / 1e6:.1f} MB; {len(missing)} unresolved local refs skipped; no archives."
    )


if __name__ == "__main__":
    main()
