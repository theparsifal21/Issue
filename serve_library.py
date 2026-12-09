#!/usr/bin/env python3
"""Read an existing series folder without renaming or uploading any comics."""
import argparse
import json
import re
import webbrowser
from collections import defaultdict
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

APP = Path(__file__).resolve().parent
EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
CATALOG = json.loads((APP / "series-catalog.json").read_text(encoding="utf-8"))

def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.casefold())

def natural(s):
    return [int(x) if x.isdigit() else x.casefold() for x in re.split(r"(\d+)", str(s))]

def issue_number(name):
    name = re.sub(r"\s*\((?:19|20)\d{2}\)\s*$", "", name.strip())
    if re.search(r"(?:\s|#)(?:1/2|½|0\.5)$", name):
        return 0.5
    match = re.search(r"(?:^|[\s#_-])(\d{1,3}(?:\.\d+)?)$", name)
    if not match:
        return None
    n = float(match.group(1))
    return int(n) if n.is_integer() else n

def index_library(root, overrides=None):
    overrides = overrides or {}
    by_id = {s["id"]: s for s in CATALOG}
    aliases = defaultdict(set)
    extra = {
        "usm": ["Ultimate Spider-Man v1"],
        "ucs": ["Ultimate Spider-Man v2", "Ultimate Spider-Man 2"],
        "ucsm-miles": ["Ultimate Spider-Man v3", "Ultimate Spider-Man 3", "Ultimate Comics Spider-Man", "Ultimate Comics All New Spider-Man"],
        "uav": ["Ultimate Avengers 1", "Ultimate Comics Avengers 1"],
        "ucult": ["Ultimate Comics Ultimates", "Ultimate Ultimates", "Ultimate The Ultimates"],
        "ucxm": ["Ultimate X-Men v2", "Ultimate X-Men 2"], "uxm": ["Ultimate X-Men v1"],
        "ucim": ["Ultimate Iron Man v3", "Ultimate Iron Man 3"], "uim": ["Ultimate Iron Man v1"],
        "miles": ["Ultimate Miles Morales"],
        "am-dc-vs-marvel": ["Marvel vs DC", "Marvel Comics vs DC", "DC versus Marvel", "Marvel versus DC", "DC vs Marvel Comics"],
        "am-all-access": ["All Access", "DC Marvel All Access", "DC and Marvel All Access"],
        "am-the-exciting-x-patrol": ["Exciting X-Patrol"],
        "am-the-magnetic-men-featuring-magneto": ["Magnetic Men featuring Magneto"],
        "am-legends-of-the-dark-claw": ["Dark Claw"],
    }
    for s in CATALOG:
        names = [s["name"], s["name"].removeprefix("The "), *extra.get(s["id"], [])]
        if s["name"].startswith("Ultimate Comics:"):
            short = re.sub(r"^Ultimate Comics:\s*", "Ultimate ", s["name"])
            names.extend([short, re.sub(r"^Ultimate The ", "Ultimate ", short)])
            if s["id"] == "ucsm-miles":
                names.append("Ultimate Spider-Man")
        for name in names:
            aliases[norm(name)].add(s["id"])

    def raw_candidates(name):
        yr = re.search(r"(?:\(|\s)(19\d{2}|20\d{2})\)?$", name.strip())
        base = name[:yr.start()].strip() if yr else name
        ids = aliases.get(norm(base), set())
        return [i for i in ids if not yr or by_id[i]["start"] == int(yr.group(1))]

    siblings = [p.name for p in root.iterdir() if p.is_dir() and not p.is_symlink()]
    def resolve(name):
        ids = raw_candidates(name)
        if len(ids) <= 1:
            return ids
        explicit = {a[0] for n in siblings if n != name for a in [raw_candidates(n)] if len(a) == 1}
        remain = [i for i in ids if i not in explicit]
        return remain if len(remain) == 1 and norm(by_id[remain[0]]["name"]) == norm(name) else ids

    index, skipped, conflicts = {}, [], set()
    for folder in sorted(root.iterdir(), key=lambda p: natural(p.name)):
        if not folder.is_dir() or folder.is_symlink() or folder.name.startswith("."):
            continue
        name = folder.name
        if name in overrides:
            candidates = [overrides[name]] if overrides[name] in by_id else []
        else:
            candidates = resolve(name)
        if len(candidates) != 1:
            skipped.append({"folder": name, "reason": "ambiguous or unknown series; keep year or volume in folder name", "candidates": candidates})
            continue
        sid = candidates[0]
        valid = by_id[sid]["issues"]
        folders = [p for p in folder.iterdir() if p.is_dir() and not p.is_symlink()]
        if not folders and len(valid) == 1:
            folders = [folder]
        for issue in sorted(folders, key=lambda p: natural(p.name)):
            n = valid[0] if issue == folder else issue_number(issue.name)
            if n is None and len(valid) == 1:
                n = valid[0]
            if n not in valid:
                skipped.append({"folder": str(issue.relative_to(root)), "reason": "issue number not in catalog"})
                continue
            pages = sorted((p for p in issue.iterdir() if p.is_file() and not p.is_symlink()
                            and p.suffix.lower() in EXT and not p.name.startswith(".")),
                           key=lambda p: natural(p.name))
            if not pages:
                skipped.append({"folder": str(issue.relative_to(root)), "reason": "no supported page images"})
                continue
            key = f"{sid}:{n}"
            if key in index or key in conflicts:
                index.pop(key, None)
                conflicts.add(key)
                skipped.append({"folder": str(issue.relative_to(root)), "reason": "duplicate issue " + key})
                continue
            index[key] = ["series/" + p.relative_to(root).as_posix() for p in pages]
    return index, skipped

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("series", nargs="?", type=Path, default=APP / "series")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--check", action="store_true", help="Index and report only; do not start server")
    args = parser.parse_args()
    root = args.series.expanduser().resolve()
    if not root.is_dir():
        parser.error("Series folder not found: " + str(root))
    mapping_path = APP / "series-map.json"
    overrides = json.loads(mapping_path.read_text(encoding="utf-8")) if mapping_path.exists() else {}
    index, skipped = index_library(root, overrides)
    report = {"indexed_issues": len(index), "indexed_pages": sum(map(len, index.values())),
              "missing_catalog_issues": sorted({f'{s["id"]}:{n}' for s in CATALOG for n in s["issues"]} - set(index)),
              "skipped": skipped}
    (APP / "series-report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Found {report['indexed_issues']} issues and {report['indexed_pages']} pages. Skipped: {len(skipped)}.")
    print("Details: " + str(APP / "series-report.json"))
    if args.check:
        return
    payload = json.dumps(index, ensure_ascii=False).encode("utf-8")

    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(APP), **kw)

        def list_directory(self, path):
            self.send_error(403)
            return None

        def translate_path(self, path):
            decoded = unquote(urlsplit(path).path)
            if decoded.startswith("/series/"):
                rel = decoded[len("/series/"):]
                candidate = (root / rel).resolve()
                if candidate.is_relative_to(root) and candidate.suffix.lower() in EXT:
                    return str(candidate)
                return str(APP / "__not_found__")
            # Only expose application assets, never private files, git, or reports.
            parts = decoded.strip("/").split("/")
            if decoded in ("", "/"):
                return str(APP / "index.html")
            if len(parts) == 1 and (parts[0] in {"index.html", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png"} or
                                    (parts[0].endswith((".js", ".css")) and not parts[0].startswith("."))):
                candidate = (APP / parts[0]).resolve()
                return str(candidate) if candidate.is_relative_to(APP) else str(APP / "__not_found__")
            if len(parts) == 2 and parts[0] == "covers":
                candidate = (APP / decoded.lstrip("/")).resolve()
                if candidate.is_relative_to(APP / "covers") and candidate.suffix.lower() in EXT:
                    return str(candidate)
            return str(APP / "__not_found__")

        def do_GET(self):
            if urlsplit(self.path).path == "/series-index.json":
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
            else:
                super().do_GET()

    url = f"http://127.0.0.1:{args.port}/"
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        print("ISSUE: " + url + " (local computer only). Ctrl+C to stop.")
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
