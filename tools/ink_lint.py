"""Ink lint: text never carries its own colour (V3, Phase 1).

Every `color:` declaration in app/css must read a surface ink token (--ink, --ink-soft, --ink-faint, --accent-ink,
--ink-good, --ink-bad, --ink-warn, --ink-gold, --ink-link), a palette token (--on-dark*, --on-light*, for a label that
sits on a fixed fill), or inherit / currentColor / transparent. The same holds for `fill:` on SVG text classes and for
inline `color:` styles in the scripts. The ink tokens themselves may only be set in app/css/surfaces.css and app/css/v3/materials.css.
Exit code 1 on any finding.  Usage: python tools/ink_lint.py"""
import glob, io, os, re, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INK = r"--(?:ink(?:-soft|-faint|-good|-bad|-warn|-gold|-link)?|accent-ink|on-(?:dark|light)(?:-soft|-faint|-accent|-good|-bad|-warn|-gold|-link)?|t-ink(?:-soft|-faint|-good|-bad|-warn|-gold|-link)?|t-accent-ink)"
OK_VALUE = re.compile(rf"^(?:var\({INK}(?:\s*,\s*(?:var\({INK}\)|#[0-9a-fA-F]{{3,8}}))?\)|inherit|currentColor|transparent)(?:\s*!important)?$", re.I)
# SVG classes that are text (everything else with a fill is artwork)
TEXT_FILL = re.compile(r"\.(?:vt|prov-name|prov-num|prov-sub|map-title|map-subtitle|map-legend|sea-label|node-n|node-label|node-sub|pbadge-t|isl-name|isl-sub|ml-name|ml-num)\b")
findings = []

def rules(text):
    nc = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)
    stack = []; start = 0
    for i, c in enumerate(nc):
        if c == "{": stack.append((nc[start:i].strip(), i + 1)); start = i + 1
        elif c == "}":
            sel, b0 = stack.pop()
            if "{" not in nc[b0:i]: yield sel, b0, nc[b0:i]
            start = i + 1
        elif c == ";" and not stack: start = i + 1

# The classic sheets and the V3 ones (app/css/v3). Ink tokens are set in two places only: surfaces.css for the classic
# components and v3/materials.css for the V3 materials.
INK_HOMES = {"surfaces.css", "v3/materials.css"}
for path in sorted(glob.glob(os.path.join(ROOT, "app", "css", "*.css")) + glob.glob(os.path.join(ROOT, "app", "css", "v3", "*.css"))):
    name = os.path.relpath(path, os.path.join(ROOT, "app", "css")).replace(os.sep, "/"); text = open(path, encoding="utf-8").read()
    for sel, b0, body in rules(text):
        line = text.count("\n", 0, b0) + 1; short = re.sub(r"\s+", " ", sel)[:70]
        for m in re.finditer(r"(?<![-a-zA-Z])color:\s*([^;}]+)", body):
            if not OK_VALUE.match(m.group(1).strip()): findings.append(f"{name}:{line}  {short}  color: {m.group(1).strip()[:50]}")
        if TEXT_FILL.search(sel):
            for m in re.finditer(r"(?<![-a-zA-Z])fill:\s*([^;}]+)", body):
                if not OK_VALUE.match(m.group(1).strip()): findings.append(f"{name}:{line}  {short}  fill: {m.group(1).strip()[:50]}")
        if name not in INK_HOMES:
            for m in re.finditer(r"(--(?:ink(?:-[a-z]+)?|accent-ink))\s*:", body): findings.append(f"{name}:{line}  {short}  sets {m.group(1)} (only surfaces.css and v3/materials.css may)")

INLINE = re.compile(r"""(?<![A-Za-z])color:\s*((?:[^,}'"`]|'[^']*'|"[^"]*"|`[^`]*`)+)""")
for path in sorted(glob.glob(os.path.join(ROOT, "app", "*.js")) + glob.glob(os.path.join(ROOT, "app", "views", "*.js"))):
    name = os.path.relpath(path, ROOT).replace("\\", "/")
    if name in ("app/data.js", "app/battle.js", "app/scenes.js", "app/sprites.js", "app/cutscene.js", "app/commanders.js", "app/icons.js"): continue   # artwork and content, no text styles
    for n, line in enumerate(open(path, encoding="utf-8").read().splitlines(), 1):
        if "style" not in line: continue
        for m in INLINE.finditer(line):
            vals = re.findall(r"'([^']*)'|\"([^\"]*)\"", m.group(1))
            vals = [a or b for a, b in vals]
            bad = [v for v in vals if v and not OK_VALUE.match(v)]
            ctx = line[max(0, m.start() - 60):m.start()]
            if bad and not re.search(r"\b(bar|ring|readinessRing|progressRing)\([^)]*$", ctx):   # a bar or ring colour is a fill, not text
                findings.append(f"{name}:{n}  inline color: {', '.join(bad)[:60]}")

for f in findings: print("FAIL", f)
print(f"ink lint: {len(findings)} hard-coded or non-ink text colour(s)")
sys.exit(1 if findings else 0)
