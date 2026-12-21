#!/usr/bin/env python3
"""Contrast audit (WCAG AA) over the real, rendered app.

How a ratio is measured: for every visible piece of text the page reports its computed colour (CSS `color`, or `fill`
for SVG text) and the boxes its lines occupy. The page is then screenshotted with all text made transparent, so the
pixels inside those boxes are exactly what the text sits on (gradients, textures, nested panels, images). The ratio is
the text colour against those pixels, taken at the 5th percentile, so a panel edge crossing a line box cannot hide a
failure and cannot cause one. Body text needs 4.5:1; large text (24 px, or 18.66 px bold) needs 3:1.

It also fails on anything cut off: text clipped by its box, or content inside the answer feedback that needs a
sideways scroll.

States covered, in both themes at 1440x900 and 390x844: every route, the answered state (right and wrong) with every
seal open for each kind of visual (table, step list, pill list, SVG diagram, matrix, none), the opened scroll, true or
false and fill-in questions, typed-answer feedback, lessons slide by slide, every bespoke diagram, cheat sheets,
flashcards, shop, leaderboard, public profile, simulation and result screens, and the FIN 201 and MARK 201 Final packs.

Usage: python tools/contrast_audit.py [base_url] [--only text] [--theme dark|light] [--viewport desktop|phone]
                                      [--quick] [--out dir] [--list]
  --only   run only states whose label contains this text (comma separated for several)
  --quick  a sample of the bespoke diagrams instead of all 46
Exit code 1 when anything fails."""
import json, os, sys, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, cleanup, test_name

def arg(name, default=None):
    if name in sys.argv:
        i = sys.argv.index(name); return sys.argv[i + 1] if i + 1 < len(sys.argv) else default
    return default
ARGS = [a for a in sys.argv[1:]]
BASE = next((a for a in ARGS if a.startswith("http")), "http://127.0.0.1:8791/")
OUT = arg("--out", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots", "contrast"))
ONLY = [s for s in (arg("--only", "") or "").split(",") if s]
THEMES = [arg("--theme")] if arg("--theme") else ["dark", "light"]
VIEWPORTS = {"desktop": {"width": 1440, "height": 900}, "phone": {"width": 390, "height": 844}}
if arg("--viewport"): VIEWPORTS = {arg("--viewport"): VIEWPORTS[arg("--viewport")]}
QUICK = "--quick" in sys.argv
LIST = "--list" in sys.argv
SHOTS = "--shots" in sys.argv   # look only: one or two screenshots of each state, no measuring
LOOK = arg("--look", "v3")   # v3 (the shipped look) or classic (the fallback behind ?look=classic); set on the test device before the first load
os.makedirs(OUT, exist_ok=True)

JS_LIVE_SIG = "[...document.querySelectorAll('.chip.sync')].map(e => e.className + ':' + e.textContent).join('|')"
NOTEXT_CSS = """@layer audit {
html.audit-notext *, html.audit-notext *::before, html.audit-notext *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; text-decoration-color: transparent !important; }
html.audit-notext ::placeholder { color: transparent !important; }
html.audit-notext svg text, html.audit-notext svg tspan { fill: transparent !important; stroke: transparent !important; }
html.audit .toast:not(.audit-toast) { visibility: hidden !important; }
html.audit * { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important; scroll-behavior: auto !important; }
}
"""

JS_COLLECT = r"""() => {
  const out = []; const cuts = [];
  const vw = innerWidth, vh = innerHeight;
  const modalOpen = !!document.querySelector('.modal-overlay');
  const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const pathOf = el => { const path = []; let p = el; for (let i = 0; i < 5 && p && p !== document.body; i++) { const cn = (p.getAttribute && p.getAttribute('class')) || ''; path.unshift(p.tagName.toLowerCase() + (cn ? '.' + cn.trim().split(/\s+/).slice(0, 3).join('.') : '')); p = p.parentElement; } return path.join(' > '); };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const raw = n.textContent || ''; const t = raw.trim(); if (!t) continue;
    const el = n.parentElement; if (!el) continue;
    if (el.closest('script, style, noscript, canvas, [aria-hidden="true"], .audit-skip')) continue;
    if (modalOpen && !el.closest('.modal-overlay')) continue;   // behind an open dialog: not meant to be read
    if (window.__auditScope && !el.closest(window.__auditScope)) continue;   // a state that measures one thing only (the toasts)
    if (el.closest('.toast:not(.audit-toast)')) continue;         // a passing toast is mid-fade; toasts are measured settled, in their own state
    const svgText = !!el.closest('svg');
    if (svgText && !el.closest('text')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    // effective opacity, fixed positioning and clipping come from the ancestors
    let facing = 1, backface = false; let op = 1, fixed = false, clipL = 0, clipR = vw, clipT = 0, clipB = vh, hidden = false, cutBy = null;
    const r = document.createRange(); r.selectNodeContents(n);
    const rects = [...r.getClientRects()].filter(q => q.width >= 2 && q.height >= 4);
    if (!rects.length) continue;
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const s = a === el ? cs : getComputedStyle(a);
      op *= parseFloat(s.opacity || '1');
      if (s.transform && s.transform.startsWith('matrix3d')) { const mm = s.transform.slice(9, -1).split(',').map(Number); if (mm[10] < 0) facing = -facing; }
      if (s.backfaceVisibility === 'hidden') backface = true;
      if (s.position === 'fixed' || s.position === 'sticky') fixed = true;
      if (s.display === 'none' || s.visibility === 'hidden') hidden = true;
      if (a.tagName && a.namespaceURI === 'http://www.w3.org/2000/svg' && a.tagName.toLowerCase() !== 'svg') continue;
      const ox = s.overflowX, oy = s.overflowY;
      if (ox !== 'visible' || oy !== 'visible') {
        const b = a.getBoundingClientRect();
        // sideways: a scroller only hides what can be scrolled back, so it narrows the visible box; a hidden/clip box that the
        // (already narrowed) text still sticks out of has cut it off
        if (ox !== 'visible') { if ((ox === 'hidden' || ox === 'clip') && cs.textOverflow !== 'ellipsis' && s.textOverflow !== 'ellipsis') { for (const q of rects) { const l = Math.max(q.left, clipL), r2 = Math.min(q.right, clipR); if (r2 - l >= 2 && (r2 > b.right + 1.5 || l < b.left - 1.5)) cutBy = cutBy || a; } } clipL = Math.max(clipL, b.left); clipR = Math.min(clipR, b.right); }
        if (oy !== 'visible') { clipT = Math.max(clipT, b.top); clipB = Math.min(clipB, b.bottom); }
      }
    }
    if (hidden || op < 0.05 || (backface && facing < 0)) continue;
    const col = parse(svgText ? cs.fill : cs.color); if (!col || col[3] * op < 0.05) continue;
    const vis = rects.map(q => ({ x: Math.max(q.left, clipL), y: Math.max(q.top, clipT), r: Math.min(q.right, clipR), b: Math.min(q.bottom, clipB), top: q.top, bottom: q.bottom })).filter(q => q.r - q.x >= 2 && q.b - q.y >= 4);
    if (cutBy) cuts.push({ text: t.slice(0, 60), path: pathOf(el), by: pathOf(cutBy).split(' > ').pop() });
    if (!vis.length) continue;
    // covered by something else (a ribbon over a thumbnail map, a sticky bar): not on screen, so not measured
    if (cs.pointerEvents !== 'none' && !el.closest('.toasts')) {
      const mySvg = el.closest('svg'); let seen = false;
      for (const q of vis) { if (q.y < 0 || q.b > vh || q.x < 0 || q.r > vw) { seen = true; break; } const top = document.elementFromPoint((q.x + q.r) / 2, (q.y + q.b) / 2); if (!top || top === el || el.contains(top) || top.contains(el) || (mySvg && top.closest && top.closest('svg') === mySvg)) { seen = true; break; } }
      if (!seen) continue;
    }
    // a line that sits (even partly) under a fixed or sticky bar, or under a toast, is scrolled out of sight there: that
    // line is not measured in this state (the player scrolls it clear). Anything else on top of text still counts.
    {
      const underBar = (x, y) => { if (x < 0 || y < 0 || x >= vw || y >= vh) return false; const top = document.elementFromPoint(x, y); if (!top || top === el || el.contains(top) || top.contains(el)) return false;
        for (let a = top; a && a !== document.body; a = a.parentElement) { const ps = getComputedStyle(a).position; if ((ps === 'fixed' || ps === 'sticky') && !a.contains(el)) return true; } return false; };
      const clear = vis.filter(q => { const mx = (q.x + q.r) / 2, my = (q.y + q.b) / 2; return ![[mx, my], [mx, q.y + 1], [mx, q.b - 1], [q.x + 1, my], [q.r - 1, my]].some(([x, y]) => underBar(x, y)); });
      if (!clear.length) continue;
      vis.length = 0; vis.push(...clear);
    }
    const size = parseFloat(cs.fontSize); const weight = parseInt(cs.fontWeight, 10) || 400;
    const disabled = !!el.closest('button:disabled:not(.option), input:disabled, select:disabled, [aria-disabled="true"]');
    // the nearest ancestor that paints its own background: the surface this text sits on
    let surf = 'page';
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); const bc = parse(s.backgroundColor); if (s.backgroundImage !== 'none' || (bc && bc[3] >= 0.5)) { const cn = (a.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 4).join('.'); surf = a.tagName.toLowerCase() + (cn ? '.' + cn : ''); break; } }
    out.push({ text: t.slice(0, 70), path: pathOf(el), color: col, op, size, weight, fixed, disabled, svg: svgText, surf,
      rects: vis.filter(q => q.y >= 0 && q.b <= vh && q.x >= 0 && q.r <= vw).map(q => [q.x, q.y, q.r, q.b]), absY: Math.round(rects[0].top) });
  }
  // form values and placeholders are text too
  for (const inp of document.querySelectorAll('input[type=text], input[type=number], input[type=datetime-local], input:not([type]), select, textarea')) {
    if (inp.closest('[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(inp); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const b = inp.getBoundingClientRect(); if (b.width < 8 || b.height < 8 || b.top < 0 || b.bottom > vh || b.left < 0 || b.right > vw) continue;
    let op = 1; for (let a = inp; a && a !== document.documentElement; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity || '1');
    // a field lying (even partly) under a fixed or sticky bar is scrolled out of sight at this step, like a text line above
    { const mx = (b.left + b.right) / 2; const under = (x, y) => { const top = document.elementFromPoint(x, y); if (!top || top === inp || inp.contains(top) || top.contains(inp)) return false; for (let a = top; a && a !== document.body; a = a.parentElement) { const ps = getComputedStyle(a).position; if ((ps === 'fixed' || ps === 'sticky') && !a.contains(inp)) return true; } return false; };
      if ([[mx, (b.top + b.bottom) / 2], [mx, b.top + 2], [mx, b.bottom - 2]].some(([x, y]) => under(x, y))) continue; }
    const pad = 4; const rect = [b.left + pad, b.top + pad, b.right - pad, b.bottom - pad];
    const add = (c, label) => { const col = parse(c); if (col && col[3] * op >= 0.05) out.push({ text: label, path: pathOf(inp), color: col, op, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10) || 400, fixed: false, disabled: inp.disabled, svg: false, rects: [rect], absY: Math.round(b.top) }); };
    if (inp.value || inp.tagName === 'SELECT') add(cs.color, '[value] ' + String(inp.value).slice(0, 40));
    else if (inp.placeholder) add(getComputedStyle(inp, '::placeholder').color, '[placeholder] ' + inp.placeholder.slice(0, 40));
  }
  // anything in the answer feedback that needs a sideways scroll counts as cut off
  for (const box of document.querySelectorAll('.feedback, .feedback *')) {
    const s = getComputedStyle(box); if (s.display === 'none' || box.clientWidth < 20) continue;
    if (box.scrollWidth > box.clientWidth + 2 && s.overflowX !== 'visible') cuts.push({ text: `needs a sideways scroll (${box.scrollWidth}px of content in ${box.clientWidth}px)`, path: pathOf(box), by: 'feedback' });
  }
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 2) cuts.push({ text: `page is wider than the screen (${doc.scrollWidth}px in ${doc.clientWidth}px)`, path: 'html', by: 'page' });
  return { items: out, cuts };
}"""

JS_SCROLLER = """() => { const m = document.querySelector('.main'); const pick = (m && getComputedStyle(m).overflowY !== 'visible' && m.scrollHeight > m.clientHeight + 4) ? m : document.scrollingElement; window.__auditScroller = pick; return { h: pick.scrollHeight, c: pick === document.scrollingElement ? innerHeight : pick.clientHeight }; }"""

def lum_arr(rgb):
    c = rgb / 255.0
    lin = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]

def ratio_for(color, op, px):
    """Contrast of a text colour (with alpha) over background pixels px (N x 3), 5th percentile."""
    a = max(0.0, min(1.0, color[3] * op))
    fg = np.array(color[:3], dtype=np.float64)
    comp = fg * a + px * (1 - a)                    # what the eye gets where the glyph is solid
    l1 = lum_arr(comp); l2 = lum_arr(px)
    hi = np.maximum(l1, l2); lo = np.minimum(l1, l2)
    r = (hi + 0.05) / (lo + 0.05)
    return float(np.percentile(r, 5)), tuple(int(v) for v in np.median(px, axis=0))

class Audit:
    def __init__(self): self.results = []; self.cuts = []; self.states = []; self.errors = []
    def wanted(self, label): return not ONLY or any(s in label for s in ONLY)
    def page(self, pg, label):
        """Audit whatever is on screen now, scrolling through the whole view."""
        if not self.wanted(label): return
        self.states.append(label)
        if LIST: return
        t_drive = time.time() - getattr(self, 't_last', time.time()); pg.wait_for_timeout(250); t_state = time.time()
        info = pg.evaluate(JS_SCROLLER); steps = max(1, min(getattr(self, 'max_steps', 14), int((info["h"] - 1) // max(200, int(info["c"] * 0.85))) + 1))
        if SHOTS:
            pg.screenshot(path=os.path.join(OUT, label + ".png"))
            if steps > 1: pg.evaluate("y => { window.__auditScroller.scrollTop = y; }", int(info["c"] * 0.85)); pg.wait_for_timeout(120); pg.screenshot(path=os.path.join(OUT, label + "__2.png")); pg.evaluate("window.__auditScroller.scrollTop = 0")
            return
        seen = {}
        for step in range(steps):
            pg.evaluate("y => { window.__auditScroller.scrollTop = y; }", step * int(info["c"] * 0.85)); pg.wait_for_timeout(90)
            if step == 0: pg.screenshot(path=os.path.join(OUT, label + ".png"))
            # The header's save chip flips between "Saving…" and "Saved" on its own and shifts its neighbours. Measure and
            # shoot back to back, and do the step again if the header changed in between.
            for _try in range(4):
                sig = pg.evaluate(JS_LIVE_SIG)
                data = pg.evaluate(JS_COLLECT)
                top = pg.evaluate("window.__auditScroller.scrollTop")
                pg.evaluate("document.documentElement.classList.add('audit-notext')")
                raw = pg.screenshot(); pg.evaluate("document.documentElement.classList.remove('audit-notext')")
                if pg.evaluate(JS_LIVE_SIG) == sig: break
                pg.wait_for_timeout(400)
            tmp = os.path.join(OUT, "_bg.png"); open(tmp, "wb").write(raw)
            im = np.asarray(Image.open(tmp).convert("RGB"), dtype=np.float64); H, W = im.shape[:2]
            for c in data["cuts"]:
                key = (c["path"], c["text"])
                if key not in {(x["path"], x["text"]) for x in self.cuts if x["page"] == label}: self.cuts.append({"page": label, **c})
            for it in data["items"]:
                if not it["rects"]: continue
                key = (it["path"], it["text"], "fixed" if it["fixed"] else it["absY"] + int(top), round(it["rects"][0][0]))
                parts = []
                for x0, y0, x1, y1 in it["rects"]:
                    xa, ya, xb, yb = max(0, int(round(x0))), max(0, int(round(y0))), min(W, int(round(x1))), min(H, int(round(y1)))
                    if xb - xa < 2 or yb - ya < 3: continue
                    parts.append(im[ya:yb, xa:xb].reshape(-1, 3))
                if not parts: continue
                px = np.concatenate(parts)
                r, bg = ratio_for(it["color"], it["op"], px)
                large = it["size"] >= 24 or (it["size"] >= 18.66 and it["weight"] >= 700)
                need = 3.0 if large else 4.5
                rec = {"page": label, "ratio": round(r, 2), "need": need, "ok": r >= need or it["disabled"], "exempt": it["disabled"], "text": it["text"], "path": it["path"],
                       "color": "rgb(%d,%d,%d)" % tuple(int(v) for v in it["color"][:3]) + ("" if it["color"][3] * it["op"] > 0.99 else " @%.2f" % (it["color"][3] * it["op"])), "bg": "rgb(%d,%d,%d)" % bg, "size": it["size"], "svg": it["svg"], "surf": it.get("surf", "")}
                if key not in seen or rec["ratio"] < seen[key]["ratio"]: seen[key] = rec
        pg.evaluate("window.__auditScroller.scrollTop = 0")
        self.results.extend(seen.values())
        if os.environ.get("AUDIT_TIMING"): print(f"     {label}: {steps} step(s), {len(seen)} texts, audit {time.time() - t_state:.1f}s, driving before it {t_drive:.1f}s", flush=True)
        self.t_last = time.time()

# ---------- driving the app ----------
QUIET = "() => { const a = window.__app; a.state.settings.briefings = false; a.state.settings.motion = false; a.store.flush(); a.applySettings(); }"
def set_theme(pg, theme): pg.evaluate("t => { const a = window.__app; a.state.settings.theme = t; a.state.settings.briefings = false; a.state.settings.motion = false; a.store.flush(); a.applySettings(); }", theme)
def goto(pg, route, wait=450):
    pg.evaluate("r => { if (location.hash === r) window.__app.navigate(r); else location.hash = r; }", route); pg.wait_for_timeout(wait)
def open_course(pg, cid):
    pg.evaluate("c => window.__app.openCourse(c, '#/home')", cid); pg.wait_for_function("c => window.__app.course === c && !!document.querySelector('.castra, .hq')", arg=cid, timeout=20000); pg.wait_for_timeout(400); pg.evaluate(QUIET)
def start_concept_drill(pg, cid):
    goto(pg, "#/home", 150); goto(pg, "#/drill/concepts/" + cid, 200)
    pg.wait_for_selector(".qcard, .intro-note", timeout=15000); pg.wait_for_timeout(250)
    if pg.locator("text=Got it, quiz me").count(): pg.locator("text=Got it, quiz me").first.click(); pg.wait_for_selector(".qcard", timeout=8000)
JS_ANSWER = r"""(right) => {
  const r = document.querySelector('.runner.battle, .runner.arena'); const pick = r && r.getCurrent && r.getCurrent(); if (!pick) return 'no runner';
  const q = pick.question;
  const num = document.querySelector('.num-in');
  if (num) return 'numeric';
  const btns = [...document.querySelectorAll('.options .option')]; if (!btns.length) return 'no options';
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const want = norm(q.options[q.answer]);
  let i = btns.findIndex(b => norm((b.querySelector('.opt-text') || b).textContent) === want);
  if (i < 0) i = 0;
  const j = right ? i : (i + 1) % btns.length;
  btns[j].click(); return q.type + ':' + q.angle;
}"""
def answer(pg, right):
    kind = pg.evaluate(JS_ANSWER, right)
    if kind == "numeric":
        val = pg.evaluate("() => { const q = document.querySelector('.runner.battle, .runner.arena').getCurrent().question; return q.type === 'multistep' ? null : q.answer; }")
        if val is None: return "multistep"
        pg.fill(".num-in", str(val if right else (val + 1234.5))); pg.keyboard.press("Enter")
    pg.wait_for_selector(".feedback", timeout=8000); pg.wait_for_timeout(350)
    return kind
def open_seals(pg):
    for s in pg.locator(".seal:not(.broken)").all():
        try: s.click(timeout=600); pg.wait_for_timeout(60)
        except Exception: pass
    pg.wait_for_timeout(150)
JS_PICK_CONCEPTS = r"""async () => {
  const V = await import('./app/visuals.js'); const app = window.__app; const out = {};
  const host = document.createElement('div');
  for (const ch of app.content.chapters) for (const c of ch.concepts) {
    let kind = 'none'; try { const el = V.visualFor(c, ch); if (el) { kind = V.bespokeKey(c) ? (el.querySelector('svg.viz') ? 'svg' : el.querySelector('.m22') ? 'matrix' : 'bespoke-html') : el.dataset.visual; } } catch (e) { kind = 'error'; }
    const hasQ = ch.questions.some(q => q.concept === c.id && q.type !== 'gen');
    if (hasQ && !out[kind]) out[kind] = c.id;
    for (const t of ['tf', 'fill']) if (!out[t]) { const q = ch.questions.find(q => q.concept === c.id && q.type === t); if (q) out[t] = c.id; }
  }
  return out;
}"""
JS_BESPOKE = r"""async () => { const V = await import('./app/visuals.js'); const app = window.__app; return V.BESPOKE_KEYS.map(k => { const id = app.course + '-' + k; const e = app.conceptOf(id); return e ? [k, id, e.chapter.chapter] : [k, null, null]; }); }"""

def run_states(A, pg, vp, theme, shared):
    L = lambda name: f"{vp}_{theme}_{name}"
    any_wanted = lambda *names: any(A.wanted(L(n)) for n in names)
    # ----- MARK 201 -----
    if pg.evaluate("window.__app.course") != "mark201": open_course(pg, "mark201")
    set_theme(pg, theme)
    if LOOK == "v3":
        for name in ("atrium", "atrium_tools"):
            if not A.wanted(L(name)): continue
            goto(pg, "#/atrium", 900); pg.wait_for_selector(".a-vex[data-status]", timeout=20000); pg.wait_for_timeout(900)
            if name == "atrium_tools": pg.locator(".a-vex-tools").first.click(force=True); pg.wait_for_selector(".modal", timeout=5000); pg.wait_for_timeout(300)
            A.page(pg, L(name))
            if name == "atrium_tools": pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
        for name in ("shop", "rankings", "duels", "empire"):      # the places of the whole profile
            if not A.wanted(L(name)): continue
            goto(pg, "#/" + name, 900); pg.wait_for_selector(f".v-place[data-place={name}]", timeout=15000)
            if name == "rankings": pg.wait_for_selector(".board-row, .board-body .empty", timeout=20000)
            pg.wait_for_timeout(600); A.page(pg, L(name))
        if A.wanted(L("rankup")):                                  # an earned moment: the rank-up ceremony
            goto(pg, "#/home", 600)
            pg.evaluate("() => { import('./app/ceremony.js').then(m => m.rankUp(window.__app, { title: 'Centurio' })); }"); pg.wait_for_selector(".v-cer.show", timeout=5000); pg.wait_for_timeout(2300)
            A.page(pg, L("rankup")); pg.keyboard.press("Enter"); pg.wait_for_timeout(600)
        # V3 Phase 3: the Mercatus with a good on the stand, the title shelf, the ladder's ceremonies
        for name, sel in (("shop_item", ".mx-grid .mx-item[data-state='sale']"), ("shop_titles", None), ("shop_legendary", ".mx-grid .mx-item[data-rarity='legendary']")):
            if not A.wanted(L(name)) or not pg.evaluate("import('./app/flags.js').then(m => m.flag('mercatus'))"): continue
            goto(pg, "#/shop", 900); pg.wait_for_selector(".v-place[data-place=shop] .mx", timeout=15000); pg.wait_for_timeout(400)
            if name == "shop_titles": pg.locator(".mx-chips [data-slot='title']").click(); pg.wait_for_timeout(300); pg.locator(".mx-grid .mx-item[data-state='locked']").first.click()
            else: pg.locator(sel).first.click()
            pg.wait_for_timeout(500); A.page(pg, L(name))
        if A.wanted(L("rankup30")) and pg.evaluate("import('./app/flags.js').then(m => m.flag('ranks30'))"):
            goto(pg, "#/home", 600)
            pg.evaluate("() => { Promise.all([import('./app/ranks.js'), import('./app/ceremony.js')]).then(([r, m]) => m.rankUp(window.__app, r.rankForXp(13500))); }"); pg.wait_for_selector(".v-cer.show", timeout=5000); pg.wait_for_timeout(2300)
            A.page(pg, L("rankup30")); pg.keyboard.press("Enter"); pg.wait_for_timeout(600)
        if A.wanted(L("reform")) and pg.evaluate("import('./app/flags.js').then(m => m.flag('ranks30'))"):
            goto(pg, "#/atrium", 900); pg.wait_for_selector(".a-vex[data-status]", timeout=20000)
            pg.evaluate("() => { Promise.all([import('./app/ranks.js'), import('./app/reform.js')]).then(([r, m]) => m.reformCeremony(window.__app, { xp: 50445, old: r.oldLevelForXp(50445), now: r.rankForXp(50445), steps: new Array(17).fill(0), denarii: 4250, tierLaurels: 15, honours: { count: 29, denarii: 580 }, proofLaurels: { mastered: 15, chapter: 3, simulation: 5 }, laurels: 38, oldTop: true })); }")
            pg.wait_for_selector(".v-cer.show .v-rf", timeout=5000); pg.wait_for_timeout(2300)
            A.page(pg, L("reform")); pg.keyboard.press("Enter"); pg.wait_for_timeout(600)
        if A.wanted(L("drill_result")):
            goto(pg, "#/drill", 500); pg.click("text=March out"); pg.wait_for_selector(".qcard, .intro-note", timeout=15000); pg.wait_for_timeout(300)
            for right in (True, False, False):
                answer(pg, right); pg.keyboard.press("Enter"); pg.wait_for_timeout(350)
            pg.locator(".runner-head button", has_text="End").first.click(); pg.wait_for_selector(".result", timeout=8000); pg.wait_for_timeout(700)
            A.page(pg, L("drill_result"))
    for route, name in [("#/dash", "forum"), ("#/home", "home"), ("#/campaign", "campaign"), ("#/learn", "learn"), ("#/progress", "progress"), ("#/settings", "settings_shop"), ("#/arcade", "arcade"), ("#/exam", "exam"), ("#/drill", "drill_config")]:
        if not A.wanted(L(name)) or (LOOK == "v3" and name == "forum"): continue
        goto(pg, route, 700)
        if name == "forum": pg.wait_for_selector(".board-row, .board-body .empty", timeout=20000); pg.wait_for_timeout(500)
        A.page(pg, L(name))
    if A.wanted(L("toasts")):
        goto(pg, "#/home", 500)
        pg.evaluate("""() => { let host = document.querySelector('.toasts'); if (!host) { host = document.createElement('div'); host.className = 'toasts'; document.body.appendChild(host); } for (const [k, m] of [['info', 'Saved on this device'], ['good', 'Solid: Marketing mix'], ['bad', 'The line broke: 3 denarii lost'], ['xp', 'Promotion! You are now II Legionarius']]) { const t = document.createElement('div'); t.className = 'toast toast-' + k + ' show audit-toast'; t.style.pointerEvents = 'auto'; t.textContent = m; host.appendChild(t); } }""")
        pg.wait_for_timeout(200); pg.evaluate("window.__auditScope = '.toasts'")   # the page behind them is the home state; a toast's shadow on it is not a contrast fault
        A.page(pg, L("toasts")); pg.evaluate("window.__auditScope = null; document.querySelectorAll('.audit-toast').forEach(t => t.remove())")
    if A.wanted(L("forum_exam_modal")) and LOOK != "v3":
        goto(pg, "#/dash", 600); pg.locator("[data-act=exam-date]").first.click(); pg.wait_for_selector(".modal", timeout=5000); pg.wait_for_timeout(300)
        A.page(pg, L("forum_exam_modal")); pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    if A.wanted(L("public_profile")):
        goto(pg, "#/legion/" + pg.evaluate("window.__app.profile.id"), 1200); A.page(pg, L("public_profile"))
    first_ch = pg.evaluate("window.__app.content.chapters[0].chapter")
    for route, name in [(f"#/campaign/{first_ch}", "campaign_chapter"), (f"#/learn/{first_ch}", "learn_chapter"), (f"#/learn/{first_ch}/sheet", "cheat_sheet"), ("#/arcade/blitz", "arcade_blitz_cfg"), ("#/arcade/duel", "arcade_duel_cfg"), ("#/arcade/build", "arcade_build_list"), ("#/arcade/flash", "arcade_flash_cfg")]:
        if not A.wanted(L(name)): continue
        goto(pg, route, 700); A.page(pg, L(name))
    if any_wanted("flashcard_front", "flashcard_back"):
        goto(pg, "#/arcade/flash/go", 800)
        if pg.locator(".flash-face").count():
            A.page(pg, L("flashcard_front")); pg.locator(".flash-face.front, .flash-face").first.click(); pg.wait_for_timeout(500); A.page(pg, L("flashcard_back"))
    if A.wanted(L("build_activity")):
        aid = pg.evaluate("window.__app.content.chapters[0].activities[0]?.id")
        if aid: goto(pg, "#/arcade/build/" + aid, 800); A.page(pg, L("build_activity"))
    # the answered state for each kind of visual
    kinds = shared.setdefault("kinds", pg.evaluate(JS_PICK_CONCEPTS))
    for kind in ["table", "steps", "pills", "svg", "matrix", "bespoke-html", "none"]:
        cid = kinds.get(kind)
        if not cid or not any_wanted(f"question_{kind}", f"right_{kind}", f"wrong_{kind}", f"wrong_{kind}_scroll"): continue
        start_concept_drill(pg, cid)
        A.page(pg, L(f"question_{kind}"))
        answer(pg, True); open_seals(pg); A.page(pg, L(f"right_{kind}"))
        start_concept_drill(pg, cid)
        answer(pg, False); open_seals(pg); A.page(pg, L(f"wrong_{kind}"))
        if pg.locator(".open-scroll").count():
            pg.locator(".open-scroll").first.click(); pg.wait_for_timeout(300); A.page(pg, L(f"wrong_{kind}_scroll"))
    for qt in ["tf", "fill"]:
        cid = kinds.get(qt)
        if not cid or not any_wanted(f"{qt}_question", f"{qt}_right", f"{qt}_wrong"): continue
        for want_right in (True, False):
            start_concept_drill(pg, cid)
            for _ in range(8):  # walk to a question of this type for the concept
                t = pg.evaluate("document.querySelector('.runner.battle, .runner.arena').getCurrent().question.type")
                if t == qt: break
                answer(pg, True); pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
                if not pg.locator(".qcard").count(): break
            if not pg.locator(".qcard").count(): continue
            if want_right: A.page(pg, L(f"{qt}_question"))
            answer(pg, want_right); open_seals(pg); A.page(pg, L(f"{qt}_{'right' if want_right else 'wrong'}"))
    if A.wanted(L("feedback_gallery")):
        goto(pg, "#/home", 400)
        n = pg.evaluate(r"""async (quick) => { const V = await import('./app/visuals.js'); const app = window.__app; const view = document.querySelector('.view');
          const host = document.createElement('div'); host.className = 'runner battle audit-gallery'; let n = 0;
          V.BESPOKE_KEYS.forEach((k, i) => { if (quick && i % 3) return; const e = app.conceptOf('mark201-' + k); if (!e) return; const el = V.visualFor(e.concept, e.chapter); if (!el) return;
            const card = document.createElement('div'); card.className = 'qcard panel parchment'; card.style.marginBottom = '12px';
            const fb = document.createElement('div'); fb.className = 'feedback ok'; const grid = document.createElement('div'); grid.className = 'feedback-grid with-vis vis-below'; const vis = document.createElement('div'); vis.className = 'feedback-vis';
            vis.appendChild(el); grid.appendChild(vis); fb.appendChild(grid); card.appendChild(fb); host.appendChild(card); n++; });
          view.replaceChildren(host); return n; }""", QUICK)
        pg.wait_for_timeout(600); A.max_steps = 60; A.page(pg, L("feedback_gallery")); A.max_steps = 14
    # lessons: one lesson walked slide by slide, then every bespoke diagram on its lesson slide
    if any(A.wanted(L(f"lesson_slide{i}")) for i in range(7)):
        cid = kinds.get("table") or kinds.get("svg")
        ch = pg.evaluate("c => window.__app.conceptOf(c).chapter.chapter", cid)
        goto(pg, f"#/learn/{ch}/{cid}", 800)
        for i in range(7):
            A.page(pg, L(f"lesson_slide{i}"))
            if pg.locator(".slide .option:not([disabled])").count(): pg.locator(".slide .option:not([disabled])").first.click(); pg.wait_for_timeout(300); A.page(pg, L(f"lesson_slide{i}_answered"))
            pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(280)
    bes = shared.setdefault("bespoke", pg.evaluate(JS_BESPOKE))
    sample = bes if not QUICK else [b for i, b in enumerate(bes) if i % 6 == 0]
    for key, cid, ch in sample:
        if not cid or not A.wanted(L(f"diagram_{key}")): continue
        goto(pg, f"#/learn/{ch}/{cid}", 500)
        for _ in range(3): pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(180)
        pg.wait_for_timeout(250)
        for b in pg.locator(".slide .vizwrap button:not([disabled])").all()[:1]:   # reveal / reposition once so both states of a diagram are seen
            try: b.click(timeout=600); pg.wait_for_timeout(200)
            except Exception: pass
        A.page(pg, L(f"diagram_{key}"))
    # a short simulation and its result
    if any_wanted("exam_question", "exam_result"):
        goto(pg, "#/exam", 500)
        pg.evaluate("() => { sessionStorage.setItem('examcfg.' + window.__app.course, JSON.stringify({ n: 5, per: 0, chapters: null })); }")
        seg = pg.locator(".seg button", has_text="20")
        if seg.count(): seg.first.click()
        pg.locator(".btn.primary", has_text="Begin").or_(pg.locator(".btn.primary.big")).first.click(); pg.wait_for_selector(".qcard", timeout=15000); pg.wait_for_timeout(300)
        A.page(pg, L("exam_question"))
        if A.wanted(L("exam_result")):
            for _ in range(80):
                if not pg.locator(".qcard").count(): break
                if pg.locator(".num-in").count(): pg.fill(".num-in", "1"); pg.keyboard.press("Enter")
                else: pg.keyboard.press("1")
                pg.wait_for_timeout(260)
            pg.wait_for_timeout(900); A.page(pg, L("exam_result"))
    # ----- FIN 201: typed answers -----
    if any_wanted("fin_home", "fin_vault", "fin_card", "fin_numeric", "fin_numeric_right", "fin_numeric_wrong", "fin_numeric_wrong_scroll", "fin_drill_config"):
        open_course(pg, "fin201"); set_theme(pg, theme)
        for route, name in [("#/home", "fin_home"), ("#/learn/vault", "fin_vault"), ("#/drill", "fin_drill_config")]:
            if A.wanted(L(name)): goto(pg, route, 700); A.page(pg, L(name))
        fch = pg.evaluate("window.__app.content.chapters[0].chapter")
        if A.wanted(L("fin_card")): goto(pg, f"#/learn/{fch}", 700); A.page(pg, L("fin_card"))
        ncid = pg.evaluate("() => { for (const ch of window.__app.content.chapters) { const q = ch.questions.find(q => q.type === 'numeric'); if (q) return q.concept; } return null; }")
        if ncid:
            for want_right in (True, False):
                start_concept_drill(pg, ncid)
                for _ in range(10):
                    if pg.locator(".num-in").count(): break
                    answer(pg, True); pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
                if not pg.locator(".num-in").count(): continue
                if want_right: A.page(pg, L("fin_numeric"))
                if answer(pg, want_right) == "multistep": continue
                open_seals(pg); A.page(pg, L("fin_numeric_right" if want_right else "fin_numeric_wrong"))
                if not want_right and pg.locator(".open-scroll").count():
                    pg.locator(".open-scroll").first.click(); pg.wait_for_timeout(300); A.page(pg, L("fin_numeric_wrong_scroll"))
    # ----- MARK 201 Final -----
    if any_wanted("final_home", "final_wrong"):
        open_course(pg, "mark201f"); set_theme(pg, theme)
        if A.wanted(L("final_home")): goto(pg, "#/home", 700); A.page(pg, L("final_home"))
        if A.wanted(L("final_wrong")):
            fc = pg.evaluate("window.__app.content.chapters[0].concepts[0].id")
            start_concept_drill(pg, fc); answer(pg, False); open_seals(pg); A.page(pg, L("final_wrong"))
    if not LIST: open_course(pg, "mark201") if pg.evaluate("window.__app.course") != "mark201" else None

def main():
    A = Audit(); NAME = test_name("audit"); t0 = time.time()
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--disable-gpu"])
            for vp, size in VIEWPORTS.items():
                ctx = b.new_context(viewport=size, device_scale_factor=1, has_touch=(vp == "phone"))
                ctx.add_init_script("try { localStorage.setItem('imperium.flags.v1', JSON.stringify({ v3look: " + ('true' if LOOK == 'v3' else 'false') + " })); } catch (e) {}")   # the look under audit, from the very first load (the gate included)
                pg = ctx.new_page(); pg.set_default_timeout(12000)
                # the audit stylesheet is installed on every document load, so it survives the reload after login
                pg.add_init_script("(() => { const css = " + json.dumps(NOTEXT_CSS) + "; const go = () => { if (document.getElementById('audit-css')) return; const s = document.createElement('style'); s.id = 'audit-css'; s.textContent = css; document.head.appendChild(s); document.documentElement.classList.add('audit'); }; if (document.head) go(); else document.addEventListener('DOMContentLoaded', go); })()")
                pg.on("pageerror", lambda e: A.errors.append(str(e)))
                pg.goto(BASE, wait_until="load"); pg.wait_for_selector(".login input[type=text]", timeout=20000)
                A.page(pg, f"{vp}_dark_gate")
                if vp == list(VIEWPORTS)[0]: gate_create(pg, BASE, NAME)
                else:
                    pg.fill(".login input[type=text]", NAME); pg.keyboard.press("Enter"); pg.wait_for_selector(".dash-hero, .a-hall", timeout=30000)
                pg.wait_for_timeout(400)
                assert pg.evaluate("!!document.getElementById('audit-css') && document.documentElement.classList.contains('audit')"), "audit stylesheet missing"
                assert pg.evaluate("document.documentElement.dataset.look") == LOOK, "the page is not wearing the look under audit"
                open_course(pg, "mark201")
                shared = {}
                for theme in THEMES:
                    run_states(A, pg, vp, theme, shared)
                    print(f"  .. {vp} {theme} done at {time.time() - t0:.0f}s ({len(A.states)} states)", flush=True)
                ctx.close()
            b.close()
    finally:
        print("cleanup:", cleanup(NAME))
    if LIST:
        print("\n".join(A.states)); print(len(A.states), "states"); return 0
    fails = [r for r in A.results if not r["ok"]]
    json.dump({"results": A.results, "cuts": A.cuts, "states": A.states}, open(os.path.join(OUT, "report.json"), "w", encoding="utf-8"), indent=1)
    exempt = sum(1 for r in A.results if r.get("exempt"))
    by = {}
    for f in fails: by.setdefault(f["page"], []).append(f)
    for page, fs in by.items():
        print(f"\n== {page}: {len(fs)} below AA")
        for f in sorted(fs, key=lambda x: x["ratio"])[:14]:
            print(f"  {f['ratio']:5.2f} (need {f['need']}) {f['color']:>20} on {f['bg']:<16} {f['size']:>5}px  {f['path'][-64:]}  '{f['text'][:34]}'")
    cb = {}
    for c in A.cuts: cb.setdefault(c["page"], []).append(c)
    for page, cs in cb.items():
        print(f"\n== {page}: {len(cs)} cut off")
        for c in cs[:8]: print(f"  {c['path'][-70:]}  '{c['text'][:60]}' (clipped by {c['by']})")
    if A.errors: print("\nPAGE ERRORS:", A.errors[:5])
    print(f"\n{len(A.results)} text elements checked in {len(A.states)} states ({exempt} on disabled controls, exempt): {len(fails)} below AA, {len(A.cuts)} cut off  [{time.time() - t0:.0f}s]")
    return 0 if not fails and not A.cuts and not A.errors else 1

if __name__ == "__main__":
    sys.exit(main())
