#!/usr/bin/env python3
"""Bundle src/ into one self-contained index.html (no server, no network needed).

Usage:  python3 build.py
The datasets are validated as JSON here; the game re-validates them at runtime.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"

def read(name):
    return (SRC / name).read_text(encoding="utf-8")

data = json.loads(read("datasets.json"))           # fails loudly on malformed JSON
data_text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
assert "</" not in data_text, "datasets must not contain '</'"

html = read("template.html")
for marker, content in {
    "/*@STYLES@*/": read("styles.css"),
    "@DATA@": data_text,
    "/*@ENGINE@*/": read("engine.js"),
    "/*@TABLE@*/": read("table.js"),
    "/*@APP@*/": read("app.js"),
}.items():
    assert html.count(marker) == 1, marker
    html = html.replace(marker, content)

(ROOT / "index.html").write_text(html, encoding="utf-8")
print(f"index.html written ({len(html.encode('utf-8')) // 1024} KB, {len(data["categories"])} categories, {len(data["datasets"])} datasets, {sum(len(d["items"]) for d in data["datasets"])} entries)")
