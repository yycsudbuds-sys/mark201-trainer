"""V3 Phase 2 checks (the art-direction slice): the look switch, the Atrium, the HUD, a question and its result in the
new look, and that the classic look is untouched while the flag is off. Needs the local server on 8791.
  python tools/v3_phase2_test.py"""
import io, os, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, cleanup, test_name

BASE = "http://127.0.0.1:8791/"
NAME = test_name("p2"); results = []; errors = []
def check(label, ok, extra=""):
    results.append(bool(ok)); print(("  ok   " if ok else "  FAIL ") + label + (f"  [{extra}]" if extra and not ok else ""), flush=True)
V3_ON = "localStorage.setItem('imperium.flags.v1', JSON.stringify({ v3look: true }))"
QUIET = "() => { const a = window.__app; if (a.state) { a.state.settings.sound = false; a.state.settings.briefings = false; } }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"])
        pg = b.new_page(viewport={"width": 1440, "height": 900}); pg.set_default_timeout(15000)
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errors.append(str(e)))

        # ---- flag off: the classic look, exactly as shipped
        gate_create(pg, BASE, NAME); pg.wait_for_timeout(600)
        check("flag off: the page says data-look=classic", pg.evaluate("document.documentElement.dataset.look") == "classic")
        check("flag off: the Forum is the hall", pg.locator(".dash-hero").count() == 1 and pg.locator(".a-hall").count() == 0)
        pg.evaluate("location.hash = '#/atrium'"); pg.wait_for_timeout(500)
        check("flag off: #/atrium leads back to the Forum", pg.evaluate("location.hash") == "#/dash" and pg.locator(".dash-hero").count() == 1)
        pg.evaluate("window.__app.openCourse('mark201', '#/home')"); pg.wait_for_selector(".castra, .hq"); pg.evaluate(QUIET)
        check("flag off: classic top bar, no HUD", pg.locator(".topbar .xpbar").count() == 1 and pg.locator(".v-hud").count() == 0)
        check("flag off: the rail still has Courses", pg.locator(".nav-link[data-route=dash]").count() == 1)
        pg.evaluate("location.hash = '#/drill'"); pg.wait_for_timeout(400); pg.click("text=March out"); pg.wait_for_selector(".qcard")
        check("flag off: a question has no V3 sheet", pg.locator(".v-sheet").count() == 0 and pg.locator(".qcard .option").count() >= 2)
        layers = pg.evaluate("""() => { const names = []; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.constructor.name === 'CSSLayerStatementRule') names.push(...r.nameList); } catch { } } return names; }""")
        check("stylesheets are layered: audit, legacy, then v3", layers[:2] == ["audit", "legacy"] and any(n.startswith("v3") for n in layers), str(layers))
        fonts = pg.evaluate("performance.getEntriesByType('resource').map(r => r.name).filter(n => /\\.woff2|fonts\\./.test(n))")
        check("fonts are self-hosted", len(fonts) > 0 and all("127.0.0.1" in f for f in fonts), str([f for f in fonts if "127.0.0.1" not in f][:3]))

        # ---- the preview switch
        pg.goto(BASE + "?look=v3#/dash", wait_until="load"); pg.wait_for_selector(".a-hall", timeout=30000); pg.wait_for_timeout(900)
        check("?look=v3 turns the look on for this device and leaves the address clean", pg.evaluate("document.documentElement.dataset.look") == "v3" and "look=" not in pg.evaluate("location.href"))
        check("flag on: #/dash leads to the Atrium", pg.evaluate("location.hash") == "#/atrium")

        # ---- the Atrium
        pg.wait_for_selector(".a-vex[data-status]", timeout=20000); pg.wait_for_timeout(1200)
        check("Atrium: no rail, no top bar, no dock of course tabs", pg.evaluate("() => ['.nav', '.topbar', '.bottom-nav'].every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none' || !e.getClientRects().length; })"))
        n_active = pg.evaluate("() => document.querySelectorAll('.a-vex').length"); n_shelf = pg.evaluate("() => document.querySelectorAll('.a-plaque').length")
        check("Atrium: every course is a banner or a plaque", n_active + n_shelf == 3 and n_active >= 1, f"{n_active}+{n_shelf}")
        check("Atrium: account shows name, rank, XP, denarii, streak", pg.evaluate("n => { const t = document.querySelector('.a-account').textContent.toLowerCase(); return t.includes(n) && t.includes('rank 1') && t.includes('xp') && t.includes('denarii') && t.includes('streak'); }", NAME.lower()))
        check("Atrium: the dock has the four places", pg.evaluate("() => [...document.querySelectorAll('.a-dock .a-dock-text b')].map(b => b.textContent).join(',')") == "Empire,Duels,Shop,Rankings")
        check("Atrium: banner art is a real file from the manifest", pg.evaluate("() => { const u = getComputedStyle(document.querySelector('.a-vex-art')).backgroundImage; return /app\\/art\\/banner-mark201\\.[a-z]+\\?v=/.test(u); }"))
        check("Atrium: a name with no file gives null, not a request", pg.evaluate("async () => (await import('./app/art.js')).art('no-such-picture') === null"))
        check("Atrium: the painted scene is behind it", pg.locator(".scene-stage .v-scene.on").count() == 1)
        check("Atrium: nothing wider than the window", pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        # archive and back, through the banner's tools (the status setting is the Phase 1 one)
        pg.locator(".a-vex[data-course=fin201] .a-vex-tools").click(force=True); pg.wait_for_selector(".modal"); pg.locator(".modal button", has_text="Archive").click(); pg.wait_for_timeout(500)
        check("Atrium: archiving moves a course to the trophy shelf", pg.locator(".a-plaque[data-course=fin201]").count() == 1 and pg.locator(".a-vex[data-course=fin201]").count() == 0)
        pg.locator(".a-plaque[data-course=fin201] button", has_text="Reopen").click(); pg.wait_for_timeout(500)
        check("Atrium: reopening hangs the banner again", pg.locator(".a-vex[data-course=fin201]").count() == 1)
        pg.keyboard.press("Tab")
        check("Atrium: banners are reachable by keyboard", pg.evaluate("() => { for (let i = 0; i < 12; i++) { if (document.activeElement && document.activeElement.classList.contains('a-vex-cloth')) return true; const f = [...document.querySelectorAll('a[href], button')].filter(e => e.getClientRects().length); const k = f.indexOf(document.activeElement); (f[k + 1] || f[0]).focus(); } return false; }"))

        # ---- into a course
        pg.locator(".a-vex[data-course=mark201] .a-vex-cloth").click(force=True); pg.wait_for_selector(".castra, .hq", timeout=20000); pg.evaluate(QUIET); pg.wait_for_timeout(500)
        check("course: the HUD replaces the classic top bar", pg.locator(".topbar.v-hud .v-hud-me").count() == 1 and pg.locator(".topbar .xpbar").count() == 0)
        check("course: the HUD counts denarii and streak", pg.locator(".v-hud [data-vden] b").count() == 1 and "streak" in pg.locator(".v-hud-right").inner_text().lower())
        check("course: the rail has no Courses tab, and a way back to the Atrium", pg.locator(".nav-link[data-route=dash]").count() == 0 and pg.locator(".nav a.brand[href='#/atrium']").count() == 1 and pg.locator(".v-gate[href='#/atrium']").count() == 1)

        # ---- a question, answered through app.answer() once
        pg.evaluate("location.hash = '#/drill'"); pg.wait_for_timeout(400); pg.click("text=March out"); pg.wait_for_selector(".qcard"); pg.wait_for_timeout(500)
        check("question: the reading part is one parchment sheet", pg.locator(".qcard > .v-sheet.v-charta .stem").count() == 1)
        check("question: the answers are still the card's own", pg.locator(".qcard .options .option").count() >= 2 and pg.locator(".v-sheet .option").count() == 0)
        before = pg.evaluate("() => { const a = window.__app; const c = document.querySelector('.runner').getCurrent(); const cs = a.state.concepts[c.question.concept]; return { n: cs && cs.a ? cs.a.length : 0, answered: a.state.stats.answered, cid: c.question.concept }; }")
        pg.keyboard.press("1"); pg.wait_for_selector(".feedback"); pg.wait_for_timeout(400)
        after = pg.evaluate("cid => { const a = window.__app; const cs = a.state.concepts[cid]; return { n: cs.a.length, answered: a.state.stats.answered }; }", before["cid"])
        check("question: one keypress records exactly one answer for the real concept", after["n"] == before["n"] + 1 and after["answered"] == before["answered"] + 1, f"{before} -> {after}")
        check("answered: verdict ribbon, explanation and the way on", pg.locator(".feedback .verdict").count() == 1 and pg.locator(".feedback .explanation").count() == 1 and pg.locator(".runner-foot .btn.primary").count() == 1)
        box = pg.evaluate("() => { const o = document.querySelector('.options').getBoundingClientRect(); return [o.left, o.right, innerWidth]; }")
        check("answered: nothing is pushed off the side", box[0] >= 0 and box[1] <= box[2])
        pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
        check("the battle goes on by keyboard", pg.locator(".qcard").count() == 1 and pg.locator(".feedback").count() == 0)
        pg.locator(".runner-head button", has_text="End").click(); pg.wait_for_selector(".v-result"); pg.wait_for_timeout(600)
        t = pg.locator(".v-result").inner_text().lower()
        check("result: score, spoils, the Legatus and the ways on", pg.locator(".v-result .score-big").count() == 1 and "correct" in t and "xp" in t and "the legatus" in t and pg.locator(".v-result .btn.primary").count() == 1)
        check("result: nothing wider than the window", pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))

        # ---- motion off and phone
        pg.evaluate("() => { const a = window.__app; a.state.settings.motion = false; a.applySettings(); location.hash = '#/atrium'; }"); pg.wait_for_selector(".a-vex"); pg.wait_for_timeout(500)
        check("Motion off: no banner sways or animates", pg.evaluate("() => [...document.querySelectorAll('.a-vex, .a-account, .a-dock')].every(e => getComputedStyle(e).animationName === 'none')"))
        pg.evaluate("() => { const a = window.__app; a.state.settings.motion = true; a.applySettings(); }")
        pg.set_viewport_size({"width": 390, "height": 844}); pg.reload(wait_until="load"); pg.wait_for_selector(".a-vex[data-status]"); pg.wait_for_timeout(1200)
        check("phone: the Atrium does not scroll sideways", pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"))
        check("phone: the first banner and its Continue fit above the dock", pg.evaluate("() => { const g = document.querySelector('.a-vex .a-vex-go').getBoundingClientRect(); const d = document.querySelector('.a-dock').getBoundingClientRect(); return g.bottom <= d.top + 1 && g.top > 0; }"))
        pg.locator(".a-vex[data-course=mark201] .a-vex-cloth").click(force=True); pg.wait_for_selector(".castra, .hq", timeout=20000); pg.evaluate(QUIET)
        pg.evaluate("location.hash = '#/drill'"); pg.wait_for_timeout(400); pg.click("text=March out"); pg.wait_for_selector(".qcard"); pg.wait_for_timeout(500)
        check("phone: the dock is hidden during a battle", pg.evaluate("getComputedStyle(document.querySelector('.bottom-nav')).display") == "none")
        check("phone: answers are at least 44 px tall and inside the screen", pg.evaluate("() => [...document.querySelectorAll('.option')].every(o => { const r = o.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth + 1; })"))

        # ---- back to classic: the switch leaves nothing behind
        pg.goto(BASE + "?look=classic#/dash", wait_until="load"); pg.wait_for_selector(".dash-hero", timeout=30000)
        check("?look=classic returns the classic look", pg.evaluate("document.documentElement.dataset.look") == "classic" and pg.evaluate("localStorage.getItem('imperium.flags.v1')") in (None, "{}"))
        check("no console or page errors", not errors, "; ".join(errors[:3]))
        b.close()
finally:
    print("cleanup:", cleanup(NAME))
print(f"{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
