"""V3 Phase 1 checks, in a real browser against the local server:
  1. diagrams   all 46 bespoke keys resolve to their diagram for MARK 201 (ids carry the course prefix); glyphs are icons
  2. maths      "24/7", "WHERE" and "B2B" stay plain text on marketing cards; FIN 201 still typesets its formulas
  3. drill      the concept-card switch is off by default in every mode, is remembered per course, and a miss offers
                "Open the scroll" (button and S key)
  4. feedback   a table visual sits full width under the explanation and nothing needs a sideways scroll
  5. courses    past exam -> "Campaign complete" and no countdown; a new date brings it back; archive and reopen
  6. favicon    Roman favicon and matching theme-color, old palette gone
Usage: python tools/v3_phase1_test.py [base]"""
import os, re, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import is_v3, gate_create, cleanup, test_name

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8791/"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
results = []; errors = []
def check(name, ok, detail=""):
    results.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail)[:230] if detail != "" else ""))

QUIET = "() => { const a = window.__app; a.state.settings.briefings = false; a.state.settings.motion = false; a.store.flush(); a.applySettings(); }"
def go(pg, route, wait=450): pg.evaluate("r => { if (location.hash === r) window.__app.navigate(r); else location.hash = r; }", route); pg.wait_for_timeout(wait)
def open_course(pg, cid):
    pg.evaluate("c => window.__app.openCourse(c, '#/home')", cid); pg.wait_for_function("c => window.__app.course === c && !!document.querySelector('.castra, .hq')", arg=cid, timeout=20000); pg.wait_for_timeout(300); pg.evaluate(QUIET)
JS_ANSWER = r"""(right) => { const r = document.querySelector('.runner.battle, .runner.arena'); const q = r.getCurrent().question; const btns = [...document.querySelectorAll('.options .option')]; const norm = s => String(s).replace(/\s+/g, ' ').trim(); let i = btns.findIndex(b => norm((b.querySelector('.opt-text') || b).textContent) === norm(q.options[q.answer])); if (i < 0) i = 0; btns[right ? i : (i + 1) % btns.length].click(); return q.concept; }"""

NAME = test_name("p1")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"])
        ctx = b.new_context(viewport={"width": 1440, "height": 900}); pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        gate_create(pg, BASE, NAME)

        # ---- 5a. courses: every pack's exam is in the past today, so the hall says so and nothing counts down
        V3 = is_v3(pg)
        if V3:   # the Atrium: a banner per course, with the day it was sat instead of a countdown
            pg.wait_for_selector(".a-vex[data-status]", timeout=20000); pg.wait_for_timeout(1200)
            st = pg.evaluate("[...document.querySelectorAll('.a-vex')].map(c => [c.dataset.course, c.dataset.status, (([...c.querySelectorAll('.a-stat b')].pop() || {}).textContent || '').trim() === 'Sat' && !/days? to exam/i.test(c.textContent), /\\bpast\\b/i.test(c.textContent)])")
        else:
            pg.wait_for_selector(".course-card[data-status]", timeout=20000); pg.wait_for_timeout(1200)
            st = pg.evaluate("[...document.querySelectorAll('.course-card')].map(c => [c.dataset.course, c.dataset.status, c.textContent.includes('Campaign complete'), /\\bpast\\b/i.test(c.textContent)])")
        sat = [s for s in st if s[0] != "fin201f"]   # the three courses whose exams are over (the FIN 201 Final is dated separately)
        check("past exam: every course says its campaign is complete, none says 'past'", len(st) == 4 and len(sat) == 3 and all(s[1] == "complete" and s[2] and not s[3] for s in sat) and not any(s[3] for s in st), st)
        open_course(pg, "mark201")
        check("past exam: no countdown chip in the header, no 'Exam day'", pg.locator(".clepsydra, .v-hud [data-exam]").count() == 0 and "exam day" not in pg.locator("header, .topbar, .hud, body").first.inner_text().lower()[:4000], pg.locator(".clepsydra, .v-hud [data-exam]").count())

        # ---- 1. diagrams
        r = pg.evaluate(r"""async () => {
          const V = await import('./app/visuals.js'); const app = window.__app; const bad = []; let svg = 0;
          for (const k of V.BESPOKE_KEYS) { const e = app.conceptOf('mark201-' + k); if (!e) { bad.push(k + ': no concept'); continue; }
            let el = null; try { el = V.visualFor(e.concept, e.chapter); } catch (err) { bad.push(k + ': threw ' + err.message); continue; }
            if (!el || el.dataset.visual !== k) bad.push(k + ': got ' + (el ? el.dataset.visual : 'null')); else if (el.querySelector('svg')) svg++; }
          const generic = {}; for (const ch of app.content.chapters) for (const c of ch.concepts) { if (V.bespokeKey(c)) continue; const el = V.visualFor(c, ch); const kind = el ? el.dataset.visual : 'none'; generic[kind] = (generic[kind] || 0) + 1; }
          return { n: V.BESPOKE_KEYS.length, bad, svg, generic, legacyId: V.bespokeKey({ id: 'c08-plc' }), otherCourse: V.bespokeKey({ id: 'mark201f-c08-plc' }), glyph: V.glyphName({ term: 'Price elasticity' }), glyphDefault: V.glyphName({ term: 'zzz' }) };
        }""")
        check("all 46 bespoke keys resolve to their own diagram for MARK 201", r["n"] == 46 and not r["bad"], r["bad"] or f"46 resolved, {r['svg']} drawn as SVG; other concepts: {r['generic']}")
        check("an unprefixed (old) id still resolves, another course never does", r["legacyId"] == "c08-plc" and r["otherCourse"] is None, (r["legacyId"], r["otherCourse"]))
        go(pg, "#/learn/8/mark201-c08-plc", 700)
        for _ in range(3): pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(220)
        check("the PLC lesson shows its SVG diagram again", pg.locator(".slide [data-visual='c08-plc'] svg.viz").count() == 1, pg.locator(".slide [data-visual]").count())
        go(pg, "#/learn/8/mark201-c08-plc", 500)
        g = pg.evaluate("(() => { const g = document.querySelector('.slide-head .glyph'); return g ? { ico: !!g.querySelector('.ico svg'), text: g.textContent.trim() } : null; })()")
        check("concept glyphs are icons, not emoji", g and g["ico"] and g["text"] == "" and r["glyph"] == "coin" and r["glyphDefault"] == "scroll", (g, r["glyph"]))
        src = open(os.path.join(ROOT, "app", "visuals.js"), encoding="utf-8").read()
        check("no emoji left in app/visuals.js", not re.search("[\U0001F300-\U0001FAFF☀-➿®]️?", src))

        # ---- 2. maths
        m = pg.evaluate(r"""async () => { const M = await import('./app/math.js'); const app = window.__app; const { conceptCard } = await import('./app/views/concept.js');
          const out = { typeset: M.mathTypesetting(), cards: [] };
          for (const id of ['mark201-c01-utility', 'mark201-c10-business-channels', 'mark201-c11-online-six-cs']) { const el = conceptCard(app, id, {}); document.body.appendChild(el); out.cards.push([id, el.querySelectorAll('.math, .katex').length, /24\/7/.test(el.textContent), /WHERE/.test(el.textContent), /B2B/.test(el.textContent)]); el.remove(); }
          const f = M.mathText('Open 24/7; place = WHERE; B2B buyers; the 80/20 rule; yes/no'); const d = document.createElement('div'); d.appendChild(f); out.plain = [d.querySelectorAll('.math').length, d.textContent];
          return out; }""")
        check("MARK 201 does not typeset maths", m["typeset"] is False)
        check('"24/7", "WHERE" and "B2B" stay plain text on marketing cards', all(c[1] == 0 for c in m["cards"]) and m["cards"][0][2] and m["cards"][0][3] and m["cards"][1][4] and m["plain"] == [0, "Open 24/7; place = WHERE; B2B buyers; the 80/20 rule; yes/no"], (m["cards"], m["plain"]))
        go(pg, "#/learn/1/mark201-c01-utility", 600); n_math = 0
        for _ in range(6):
            n_math += pg.locator(".slide .math, .slide .katex").count(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(200)
        check("the Utility lesson renders no fraction or italic maths on any slide", n_math == 0, n_math)

        # ---- 3. drill switch
        go(pg, "#/drill", 500)
        sw = pg.locator(".intro-toggle .switch")
        check("the switch exists and is off by default", sw.count() == 1 and sw.get_attribute("aria-checked") == "false" and "show the concept card before new concepts" in pg.locator(".intro-toggle").inner_text().lower(), sw.count())
        firsts = []
        for mode_label in ["Unknown", "All", "Weak"]:   # Weak is empty for a fresh profile, so it comes after the first miss
            go(pg, "#/drill", 350); pg.locator(".seg button", has_text=mode_label).first.click(); pg.click("text=March out", timeout=8000)
            pg.wait_for_selector(".qcard, .intro-note", timeout=15000); firsts.append((mode_label, "card" if pg.locator(".intro-note").count() else "question"))
            if mode_label == "Unknown" and firsts[-1][1] == "question": pg.evaluate(JS_ANSWER, False); pg.wait_for_selector(".feedback", timeout=8000); pg.evaluate("window.__app.store.flush()")
        check("off: Unknown, All and Weak go straight to a question", all(f[1] == "question" for f in firsts), firsts)
        cid = pg.evaluate(JS_ANSWER, False); pg.wait_for_selector(".feedback", timeout=8000); pg.wait_for_timeout(300)
        check("after a miss the feedback offers 'Open the scroll'", pg.locator(".feedback .open-scroll").count() == 1 and "open the scroll" in pg.locator(".open-scroll").inner_text().lower(), pg.locator(".open-scroll").count())
        pg.keyboard.press("s"); pg.wait_for_timeout(300)
        opened = pg.locator(".feedback-scroll .concept").count()
        term = pg.evaluate("c => window.__app.conceptOf(c).concept.term", cid)
        check("S opens the concept card for the missed concept", opened == 1 and term in pg.locator(".feedback-scroll .concept").inner_text() and pg.locator(".open-scroll").get_attribute("aria-expanded") == "true", (opened, term))
        pg.keyboard.press("s"); pg.wait_for_timeout(200)
        check("S again closes it; Enter still advances", pg.locator(".feedback-scroll .concept").count() == 0)
        pg.keyboard.press("Enter"); pg.wait_for_selector(".qcard:not(:has(.feedback))", timeout=8000)
        pg.evaluate(JS_ANSWER, True); pg.wait_for_selector(".feedback", timeout=8000)
        check("a right answer shows no scroll offer", pg.locator(".feedback .open-scroll").count() == 0)
        go(pg, "#/drill", 400); pg.locator(".intro-toggle .switch").click(); pg.wait_for_timeout(300)
        check("switching it on saves it with this course", pg.evaluate("window.__app.state.settings.introCard") is True and pg.locator(".intro-toggle .switch").get_attribute("aria-checked") == "true")
        pg.locator(".seg button", has_text="Unknown").first.click(); pg.click("text=March out"); pg.wait_for_selector(".qcard, .intro-note", timeout=15000)
        check("on: a never-answered concept shows its card first", pg.locator(".intro-note").count() == 1 and pg.locator(".concept").count() >= 1)
        pg.locator("text=Got it, quiz me").first.click(); pg.wait_for_selector(".qcard", timeout=8000)
        pg.evaluate(JS_ANSWER, True); pg.wait_for_selector(".feedback", timeout=8000); pg.evaluate("window.__app.store.flush()")
        pg.reload(wait_until="load"); pg.wait_for_function("window.__app && window.__app.state && window.__app.course === 'mark201'", timeout=20000); pg.evaluate(QUIET)
        check("the switch survives a reload", pg.evaluate("window.__app.state.settings.introCard") is True)
        open_course(pg, "fin201")
        check("it is remembered per course: FIN 201 is still off", pg.evaluate("window.__app.state.settings.introCard") is not True and pg.evaluate("window.__app.store.courseState('mark201').settings.introCard") is True)
        fm = pg.evaluate(r"""async () => { const M = await import('./app/math.js'); const d = document.createElement('div'); d.appendChild(M.mathText('P0 = D1/(R − g)')); return [M.mathTypesetting(), d.querySelectorAll('.math').length]; }""")
        check("FIN 201 still typesets its formulas", fm[0] is True and fm[1] >= 1, fm)
        open_course(pg, "mark201"); pg.evaluate("() => { const a = window.__app; a.state.settings.introCard = false; a.store.flush(); }")

        # ---- 4. feedback layout
        tcid = pg.evaluate(r"""async () => { const V = await import('./app/visuals.js'); for (const ch of window.__app.content.chapters) for (const c of ch.concepts) { if (V.bespokeKey(c)) continue; if (c.figure && c.figure.type === 'table' && c.figure.head.length >= 3) return c.id; } return null; }""")
        for vp in ({"width": 1440, "height": 900}, {"width": 390, "height": 844}):
            pg.set_viewport_size(vp); go(pg, "#/home", 200); go(pg, "#/drill/concepts/" + tcid, 300); pg.wait_for_selector(".qcard", timeout=15000)
            pg.evaluate(JS_ANSWER, False); pg.wait_for_selector(".feedback", timeout=8000); pg.wait_for_timeout(500)
            lay = pg.evaluate(r"""() => { const f = document.querySelector('.feedback'); const g = f.querySelector('.feedback-grid'); const t = f.querySelector('.feedback-vis table'); const main = f.querySelector('.feedback-main'); const fr = f.getBoundingClientRect(), tr = t.getBoundingClientRect(), mr = main.getBoundingClientRect();
              const over = [...f.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible').length;
              const lastCell = [...t.querySelectorAll('tr')].map(r => r.lastElementChild.getBoundingClientRect().right);
              return { below: g.classList.contains('vis-below'), under: tr.top >= mr.top + 20 && Math.abs(tr.left - mr.left) < 60, tableW: Math.round(tr.width), boxW: Math.round(fr.width), over, lastInside: lastCell.every(x => x <= fr.right + 1), page: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; }""")
            check(f"{vp['width']}px: the table is full width under the explanation, last column inside, no sideways scroll", lay["below"] and lay["under"] and lay["lastInside"] and lay["over"] == 0 and not lay["page"] and lay["tableW"] > 0.8 * lay["boxW"], lay)
        pg.set_viewport_size({"width": 1440, "height": 900})

        # ---- 5b. courses: a new date brings the campaign back; archive and reopen
        future = pg.evaluate("(() => { const d = new Date(Date.now() + 9.5 * 86400000); const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T09:00`; })()")
        if V3:   # the Atrium: the gear on a banner opens its tools (exam date, archive); an archived course is a shelf plaque
            HALLSEL = ".a-vex[data-course=mark201][data-status], .a-plaque[data-course=mark201]"
            go(pg, "#/atrium", 700); pg.wait_for_selector(HALLSEL, timeout=15000); pg.wait_for_timeout(600)
            pg.locator(".a-vex[data-course=mark201] .a-vex-tools").click(force=True); pg.locator(".modal .btn", has_text="Exam date").click(); pg.wait_for_selector(".modal input[type=datetime-local]", timeout=8000)
            pg.fill(".modal input[type=datetime-local]", future); pg.locator(".modal .btn.primary", has_text="Save").click(); pg.wait_for_timeout(700)
            card = pg.locator(".a-vex[data-course=mark201]"); txt = card.inner_text().lower()
            check("a new exam date makes the course active with a day count", card.get_attribute("data-status") == "active" and re.search(r"\b(9|10)\b\s*days to exam", txt.replace("\n", " ")) is not None, txt.replace("\n", " ")[:160])
            check("the date is stored in that course's own settings", pg.evaluate("window.__app.store.courseState('mark201').settings.examDate") == future)
            open_course(pg, "mark201")
            check("the countdown chip is back in the header", pg.locator(".clepsydra, .v-hud [data-exam]").count() >= 1 and re.search(r"\d+\s*d", pg.locator(".clepsydra, .v-hud [data-exam]").first.inner_text(), re.I) is not None, pg.locator(".clepsydra, .v-hud [data-exam]").count())
            go(pg, "#/atrium", 700); pg.wait_for_selector(HALLSEL, timeout=15000); pg.wait_for_timeout(500)
            pg.locator(".a-vex[data-course=mark201] .a-vex-tools").click(force=True); pg.locator(".modal .btn", has_text="Archive").click(); pg.wait_for_timeout(500)
            plaque = pg.locator(".a-plaque[data-course=mark201]")
            check("archive moves it to the shelf and keeps it playable", plaque.count() == 1 and pg.locator(".a-vex[data-course=mark201]").count() == 0 and plaque.locator(".v-btn", has_text="Open").count() == 1 and pg.evaluate("window.__app.store.courseState('mark201').settings.status") == "archived")
            open_course(pg, "mark201")
            check("an archived course shows no countdown", pg.locator(".clepsydra, .v-hud [data-exam]").count() == 0)
            go(pg, "#/atrium", 700); pg.wait_for_selector(HALLSEL, timeout=15000); pg.wait_for_timeout(500)
            pg.locator(".a-plaque[data-course=mark201] .v-link", has_text="Reopen").click(); pg.wait_for_timeout(500)
            check("reopen makes it active again", pg.locator(".a-vex[data-course=mark201]").get_attribute("data-status") == "active")
        else:
            go(pg, "#/dash", 700); pg.wait_for_selector(".course-card[data-course=mark201][data-status]", timeout=15000); pg.wait_for_timeout(600)
            card = pg.locator(".course-card[data-course=mark201]")
            card.locator("[data-act=exam-date]").click(); pg.wait_for_selector(".modal input[type=datetime-local]", timeout=5000)
            pg.fill(".modal input[type=datetime-local]", future); pg.locator(".modal .btn.primary", has_text="Save").click(); pg.wait_for_timeout(600)
            txt = card.inner_text().lower()
            check("a new exam date makes the course active with a day count", card.get_attribute("data-status") == "active" and "campaign complete" not in txt and re.search(r"\b(9|10)\b\s*days to exam", txt.replace("\n", " ")) is not None, txt.replace("\n", " ")[:160])
            check("the date is stored in that course's own settings", pg.evaluate("window.__app.store.courseState('mark201').settings.examDate") == future)
            open_course(pg, "mark201")
            check("the countdown chip is back in the header", pg.locator(".clepsydra, .v-hud [data-exam]").count() >= 1 and re.search(r"\d+\s*d", pg.locator(".clepsydra, .v-hud [data-exam]").first.inner_text(), re.I) is not None, pg.locator(".clepsydra, .v-hud [data-exam]").count())
            go(pg, "#/dash", 700); pg.wait_for_selector(".course-card[data-course=mark201][data-status]", timeout=15000); pg.wait_for_timeout(500)
            card = pg.locator(".course-card[data-course=mark201]"); card.locator("[data-act=archive]").click(); pg.wait_for_timeout(400)
            check("archive moves it to the shelf and keeps it playable", card.get_attribute("data-status") == "archived" and "archived" in card.inner_text().lower() and card.locator(".course-shelf").count() == 1 and card.locator("button.btn:not(.ghost)", has_text="Open").count() == 1 and pg.evaluate("window.__app.store.courseState('mark201').settings.status") == "archived")
            open_course(pg, "mark201")
            check("an archived course shows no countdown", pg.locator(".clepsydra, .v-hud [data-exam]").count() == 0)
            go(pg, "#/dash", 700); pg.wait_for_selector(".course-card[data-course=mark201][data-status]", timeout=15000); pg.wait_for_timeout(500)
            card = pg.locator(".course-card[data-course=mark201]"); card.locator("[data-act=reopen]").click(); pg.wait_for_timeout(400)
            check("reopen makes it active again", card.get_attribute("data-status") == "active")
        other = pg.evaluate("['mark201f', 'fin201'].map(c => { const s = window.__app.store.courseState(c); return s ? [s.settings.status || null, s.settings.examDate || null] : null; })")
        check("the other courses were not touched", all(o is None or o[0] is None for o in other), other)

        # ---- 6. favicon and theme colour
        icon_href = pg.evaluate("document.querySelector('link[rel=icon]').getAttribute('href')")
        svg = pg.evaluate("fetch('favicon.svg').then(r => r.ok ? r.text() : '')")
        check("Roman favicon: scutum in Pompeian red and gold on basalt", icon_href == "favicon.svg" and all(c in svg for c in ("#8B1E1E", "#C9A227", "#1C1612")), icon_href)
        pg.evaluate("() => { const a = window.__app; a.state.settings.theme = 'dark'; a.applySettings(); }")
        dark = pg.evaluate("document.querySelector('meta[name=theme-color]').content")
        pg.evaluate("() => { const a = window.__app; a.state.settings.theme = 'light'; a.applySettings(); }")
        light = pg.evaluate("document.querySelector('meta[name=theme-color]').content")
        pg.evaluate("() => { const a = window.__app; a.state.settings.theme = 'dark'; a.applySettings(); a.store.flush(); }")
        html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(); mainjs = open(os.path.join(ROOT, "app", "main.js"), encoding="utf-8").read()
        old = [c for c in ("121726", "FF6B6B", "38BDF8", "A3E635", "EEF1F7") if c in html or c in mainjs]
        check("theme-color matches (basalt by night, parchment by day); old palette gone from index.html and main.js", dark == "#1C1612" and light == "#E3D1A6" and not old, (dark, light, old))
        check("no console or page errors", not errors, errors[:4])
        b.close()
finally:
    print("cleanup:", cleanup(NAME))
print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
