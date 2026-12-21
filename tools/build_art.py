"""List the pictures in app/art/ for the game (V3 Phase 2).

The game never guesses at a file name (a missing picture would be a failed request and a console error). It reads
app/art/manifest.js, which this script writes: one entry per picture, keyed by its name without the extension.
tools/build.py runs it on every build, so adding art is: drop the file into app/art/, build, deploy.

  python tools/build_art.py"""
import io, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "app", "art")
PREFER = [".avif", ".webp", ".png", ".jpg", ".jpeg", ".svg"]     # when a name exists in several formats, the first wins

def build():
    os.makedirs(ART, exist_ok=True)
    try: placeholders = json.load(open(os.path.join(ART, "placeholders.json"), encoding="utf-8"))
    except Exception: placeholders = {}
    found = {}
    for f in sorted(os.listdir(ART)):
        stem, ext = os.path.splitext(f)
        if ext.lower() not in PREFER: continue
        if stem not in found or PREFER.index(ext.lower()) < PREFER.index(os.path.splitext(found[stem])[1].lower()): found[stem] = f
    out = {}
    for stem, f in sorted(found.items()):
        entry = {"file": f, "v": str(os.path.getsize(os.path.join(ART, f)))}     # v changes when the picture does, so a replaced file is fetched again
        try:
            from PIL import Image
            with Image.open(os.path.join(ART, f)) as im: entry["w"], entry["h"] = im.size
        except Exception: pass
        if f in placeholders: entry["placeholder"] = True
        out[stem] = entry
    text = "// Written by tools/build_art.py: the pictures that exist in app/art/. Do not edit by hand.\nexport const ART = " + json.dumps(out, indent=1) + ";\n"
    path = os.path.join(ART, "manifest.js")
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old != text: io.open(path, "w", encoding="utf-8", newline="\n").write(text)
    return out

if __name__ == "__main__":
    out = build()
    print(f"art manifest: {len(out)} picture(s), {sum(1 for e in out.values() if e.get('placeholder'))} still placeholders -> app/art/manifest.js")
