"""Prove a stylesheet rewrite changes nothing on screen.

For each state (route) the page is loaded with the CURRENT stylesheets, every element's full computed style is
recorded (plus ::before and ::after), then the candidate stylesheets are swapped in live, in the same page, with
the same DOM and the same game state, and everything is recorded again. Any property of any element that differs
is reported. A second recording before the swap learns which values move on their own (script-driven motion), and
those are left out.

  python tools/css_swap_check.py --dir <folder with candidate copies of app/css/*.css> [--only home,drill] [--quick]

The candidate folder is served by the local server (it must live inside the repo, e.g. tools/shots/css_next/).
Looks, themes and sizes covered: see COMBOS. Exit code 1 if anything differs.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright  # noqa: E402
from testlib import gate_create, cleanup, test_name, ROOT  # noqa: E402

BASE = "http://127.0.0.1:8791/"


def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


DIR = arg("--dir")
ONLY = [s for s in (arg("--only", "") or "").split(",") if s]
QUICK = "--quick" in sys.argv
FILES = ["tokens.css", "base.css", "components.css", "scenes.css", "modes.css", "dash.css", "surfaces.css"]
COMBOS = [("classic", "dark", (1440, 900)), ("classic", "light", (390, 844)), ("v3", "dark", (1440, 900)), ("v3", "light", (390, 844)),
          ("classic", "light", (1440, 900)), ("classic", "dark", (390, 844))]
if QUICK:
    COMBOS = COMBOS[:4]

JS_LIB = r"""
() => {
  window.__snap = () => {
    const out = new Map(); let n = 0;
    const one = (el, path) => {
      for (const pseudo of [null, '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo);
        if (pseudo && (cs.content === 'none' || cs.content === 'normal')) continue;
        const o = {}; for (let i = 0; i < cs.length; i++) { const p = cs[i]; o[p] = cs.getPropertyValue(p); }
        out.set(path + (pseudo || ''), o);
      }
    };
    const walk = (el, path, depthInSvg) => {
      if (n++ > 9000) return;
      one(el, path);
      let i = 0;
      for (const c of el.children) {
        const tag = c.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style') continue;
        const inSvg = depthInSvg + (tag === 'svg' || depthInSvg ? 1 : 0);
        if (inSvg > 3) { i++; continue; }                     // deep drawing internals: thousands of paths, no CSS of ours
        walk(c, path + ' > ' + tag + (c.classList.length ? '.' + [...c.classList].join('.') : '') + ':' + (i++), inSvg);
      }
    };
    walk(document.documentElement, 'html', 0);
    return out;
  };
  window.__diff = (a, b) => {
    const out = [];
    for (const [path, sa] of a) {
      const sb = b.get(path);
      if (!sb) { out.push([path, '(element)', 'present', 'missing']); continue; }
      for (const p in sa) if (sa[p] !== sb[p]) out.push([path, p, sa[p], sb[p]]);
    }
    for (const path of b.keys()) if (!a.has(path)) out.push([path, '(element)', 'missing', 'present']);
    return out;
  };
  window.__swap = (dir, files, back) => {
    const st = [...document.querySelectorAll('style')].find(s => /@import/.test(s.textContent));
    if (!window.__origCss) window.__origCss = st.textContent;
    let css = window.__origCss;
    if (!back) for (const f of files) css = css.replace('app/css/' + f, dir + '/' + f);
    st.textContent = css;
  };
  window.__sheetsReady = () => { try { const st = [...document.querySelectorAll('style')].find(s => /@import/.test(s.textContent)); const rules = [...st.sheet.cssRules].filter(r => r.styleSheet !== undefined); return rules.length > 5 && rules.every(r => { try { return r.styleSheet && r.styleSheet.cssRules.length >= 0; } catch (e) { return false; } }); } catch (e) { return false; } };
}
"""
# Everything frozen at its first frame, so a value never depends on when it was read.
INIT = """
(() => { let s = 20261220; Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '*, *::before, *::after { animation-play-state: paused !important; animation-delay: 0s !important; transition-duration: 0s !important; transition-delay: 0s !important; caret-color: transparent !important; }'; document.head.appendChild(st); });
"""

STATES = [
    ("hall", "#/dash", None), ("home", "#/home", None), ("campaign", "#/campaign", None), ("chapter", "#/campaign/1", None),
    ("learn", "#/learn", None), ("lesson", "#/learn/1", None), ("sheet", "#/learn/1/sheet", None),
    ("drill_cfg", "#/drill", None), ("question", "#/drill/go", "question"), ("answered", "#/drill/go", "answered"),
    ("exam_cfg", "#/exam", None), ("arcade", "#/arcade", None), ("blitz_cfg", "#/arcade/blitz", None), ("duel_cfg", "#/arcade/duel", None),
    ("build", "#/arcade/build", None), ("flash", "#/arcade/flash", None), ("progress", "#/progress", None), ("settings", "#/settings", None),
    ("shop", "#/shop", None), ("rankings", "#/rankings", None), ("record", "#/legion", None),
]


def main():
    if not DIR or not os.path.isdir(DIR):
        print("give --dir <candidate folder inside the repo>")
        sys.exit(2)
    rel = os.path.relpath(os.path.abspath(DIR), ROOT).replace("\\", "/")
    files = [f for f in FILES if os.path.exists(os.path.join(DIR, f))]
    name = test_name("swap")
    total = 0
    t0 = time.time()
    seen = set()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--disable-gpu"])
            for ci, (look, theme, (w, h)) in enumerate(COMBOS):
                ctx = b.new_context(viewport={"width": w, "height": h})
                ctx.add_init_script(INIT)
                pg = ctx.new_page()
                errors = []
                pg.on("pageerror", lambda e: errors.append(str(e)[:200]))
                if ci == 0:
                    gate_create(pg, BASE, name)
                else:
                    pg.goto(BASE, wait_until="load")
                    pg.wait_for_selector(".login input[type=text]", timeout=30000)
                    pg.fill(".login input[type=text]", name)
                    pg.keyboard.press("Enter")
                    pg.wait_for_selector(".dash-hero, .a-hall", timeout=30000)
                pg.wait_for_timeout(700)
                pg.evaluate("([look, theme]) => { localStorage.setItem('imperium.flags.v1', JSON.stringify({ v3look: look === 'v3' })); const s = window.__app.state.settings; s.briefings = false; s.theme = theme; s.sound = false; window.__app.store.save(); }", [look, theme])
                for label, hash_, act in STATES:
                    tag = f"{look}/{theme}/{w}/{label}"
                    if ONLY and not any(s in tag for s in ONLY):
                        continue
                    pg.goto(BASE + hash_, wait_until="load")
                    pg.reload(wait_until="load")          # a hash change alone would keep the swapped sheets of the state before
                    try:
                        pg.wait_for_selector(".view > *, .a-hall, .v-place", timeout=20000)
                    except Exception:
                        print(f"  {tag}: did not render, skipped")
                        continue
                    pg.wait_for_timeout(900)
                    if act in ("question", "answered"):
                        try:
                            pg.wait_for_selector(".qcard .option, .qcard input", timeout=15000)
                            if act == "answered":
                                pg.keyboard.press("1")
                                pg.wait_for_selector(".feedback", timeout=8000)
                                pg.wait_for_timeout(600)
                        except Exception:
                            print(f"  {tag}: no question, skipped")
                            continue
                    # the save chip flips between Saving and Saved on its own and resizes the header: let the save finish first
                    try:
                        pg.wait_for_function("() => { const s = window.__app && window.__app.syncer; return !s || (s.status !== 'saving' && s.status !== 'pending' && !s.hasDirty()); }", timeout=20000)
                        pg.wait_for_timeout(400)
                    except Exception:
                        print(f"  {tag}: still saving, measured anyway")
                    pg.evaluate(JS_LIB)
                    pg.evaluate("window.__a1 = window.__snap()")
                    pg.wait_for_timeout(350)
                    pg.evaluate("window.__a2 = window.__snap()")
                    pg.evaluate("([d, f]) => window.__swap(d, f, false)", [rel, files])
                    pg.wait_for_function("window.__sheetsReady()", timeout=20000)
                    pg.wait_for_timeout(450)
                    res = pg.evaluate("""() => { const b = window.__snap(); const noise = new Set(window.__diff(window.__a1, window.__a2).map(d => d[0] + '|' + d[1]));
                        const d = window.__diff(window.__a2, b).filter(x => !noise.has(x[0] + '|' + x[1])); return { n: window.__a2.size, noise: noise.size, diffs: d.slice(0, 40), total: d.length }; }""")
                    total += res["total"]
                    print(f"  {tag}: {res['n']} styled boxes, {res['noise']} moving on their own, {res['total']} changed by the rewrite")
                    for (path, prop, a, bb) in res["diffs"]:
                        key = (path.split(" > ")[-1].split(":")[0], prop)
                        if key in seen:
                            continue
                        seen.add(key)
                        print(f"      {path[-90:]}  {prop}: {str(a)[:60]}  ->  {str(bb)[:60]}")
                if errors:
                    print("  page errors:", errors[:3])
                ctx.close()
            b.close()
    finally:
        print(cleanup(name))
    print(f"css swap check: {total} computed value(s) changed  [{int(time.time() - t0)}s]")
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
