"""V3 Phase 2 checks: the shipped look (V3) and the switch back to classic, the Atrium, the places of the whole profile
(Shop, Rankings, Duels, Empire, a public record) with no course loaded, the course rail and HUD, a question and its
result, lazy loading, transitions, the rank-up ceremony and sound samples. Needs the local server on 8791.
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

        # ---- the shipped look is V3; classic is one switch away, on this device only
        gate_create(pg, BASE, NAME); pg.wait_for_timeout(600)
        check("shipped look: data-look=v3, nothing stored on the device", pg.evaluate("document.documentElement.dataset.look") == "v3" and pg.evaluate("localStorage.getItem('imperium.flags.v1')") is None)
        check("shipped look: the gate leads to the Atrium", pg.evaluate("location.hash") in ("#/atrium", "#/dash", "") and pg.locator(".a-hall").count() == 1 and pg.locator(".dash-hero").count() == 0, pg.evaluate("location.hash"))
        pg.goto(BASE + "?look=classic#/atrium", wait_until="load"); pg.wait_for_selector(".dash-hero", timeout=30000); pg.wait_for_timeout(500)
        check("?look=classic: the classic look on this device, address clean", pg.evaluate("document.documentElement.dataset.look") == "classic" and "look=" not in pg.evaluate("location.href") and pg.evaluate("JSON.parse(localStorage.getItem('imperium.flags.v1') || '{}').v3look") is False)
        check("classic: the Forum is the hall and #/atrium leads back to it", pg.evaluate("location.hash") == "#/dash" and pg.locator(".dash-hero").count() == 1 and pg.locator(".a-hall").count() == 0)
        homes = {}
        for key in ("shop", "rankings", "duels", "empire"):
            pg.evaluate("k => { location.hash = '#/' + k; }", key); pg.wait_for_timeout(500); homes[key] = pg.evaluate("location.hash")
        check("classic: the new places lead to their classic homes", homes == {"shop": "#/settings", "rankings": "#/dash", "duels": "#/dash", "empire": "#/dash"}, str(homes))
        pg.evaluate("location.hash = '#/home'"); pg.wait_for_selector(".castra, .hq", timeout=20000); pg.evaluate(QUIET); pg.wait_for_timeout(400)
        check("classic: classic top bar, no HUD", pg.locator(".topbar .xpbar").count() == 1 and pg.locator(".v-hud").count() == 0)
        check("classic: the rail still has Courses and no global places", pg.locator(".nav-link[data-route=dash]").count() == 1 and pg.locator(".nav-link.global").count() == 0)
        pg.evaluate("location.hash = '#/drill'"); pg.wait_for_timeout(400); pg.click("text=March out"); pg.wait_for_selector(".qcard"); pg.wait_for_timeout(400)
        check("classic: a question has no V3 sheet", pg.locator(".v-sheet").count() == 0 and pg.locator(".qcard .option").count() >= 2)
        layers = pg.evaluate("""() => { const names = []; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.constructor.name === 'CSSLayerStatementRule') names.push(...r.nameList); } catch { } } return names; }""")
        check("stylesheets are layered: audit, legacy, then v3", layers[:2] == ["audit", "legacy"] and any(n.startswith("v3") for n in layers), str(layers))
        fonts = pg.evaluate("performance.getEntriesByType('resource').map(r => r.name).filter(n => /\\.woff2|fonts\\./.test(n))")
        check("fonts are self-hosted", len(fonts) > 0 and all("127.0.0.1" in f for f in fonts), str([f for f in fonts if "127.0.0.1" not in f][:3]))

        # ---- back to the shipped look: the override is removed, not flipped
        pg.goto(BASE + "?look=v3#/dash", wait_until="load"); pg.wait_for_selector(".a-hall", timeout=30000); pg.wait_for_timeout(900)
        check("?look=v3 returns to the shipped look and leaves nothing stored", pg.evaluate("document.documentElement.dataset.look") == "v3" and "look=" not in pg.evaluate("location.href") and pg.evaluate("localStorage.getItem('imperium.flags.v1')") is None)
        check("every old hash still works: #/dash leads to the Atrium", pg.evaluate("location.hash") == "#/atrium")

        # ---- the Atrium
        pg.wait_for_selector(".a-vex[data-status]", timeout=20000); pg.wait_for_timeout(1200)
        check("Atrium: no rail, no top bar, no dock of course tabs", pg.evaluate("() => ['.nav', '.topbar', '.bottom-nav'].every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none' || !e.getClientRects().length; })"))
        n_active = pg.evaluate("() => document.querySelectorAll('.a-vex').length"); n_shelf = pg.evaluate("() => document.querySelectorAll('.a-plaque').length")
        check("Atrium: every course is a banner or a plaque", n_active + n_shelf == 4 and n_active >= 1, f"{n_active}+{n_shelf}")
        check("Atrium: account shows name, rank, XP, denarii, streak", pg.evaluate("n => { const t = document.querySelector('.a-account').textContent.toLowerCase(); return t.includes(n) && t.includes('rank 1') && t.includes('xp') && t.includes('denarii') && t.includes('streak'); }", NAME.lower()))
        check("Atrium: the dock has the four places", pg.evaluate("() => [...document.querySelectorAll('.a-dock .a-dock-text b')].map(b => b.textContent).join(',')") == "Empire,Duels,Shop,Rankings")
        check("Atrium: banner art is a real file from the manifest", pg.evaluate("() => { const u = getComputedStyle(document.querySelector('.a-vex-art')).backgroundImage; return /app\\/art\\/banner-(mark201|mark201f|fin201|fin201f)\\.[a-z]+\\?v=/.test(u); }"))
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
        LAYOUT = "() => { const q = document.querySelector('.qcard'); const r = n => { const b = n.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)].join(','); }; return [...q.querySelectorAll(':scope > .v-sheet, :scope > .wager, :scope > .options')].map(r).join(' | ') + ' @' + ((document.querySelector('.main') || {}).scrollTop || 0) + '/' + document.scrollingElement.scrollTop; }"
        pg.wait_for_timeout(700); lay0 = pg.evaluate(LAYOUT)
        pg.keyboard.press("1"); pg.wait_for_selector(".feedback"); pg.wait_for_timeout(700); lay1 = pg.evaluate(LAYOUT)
        check("question: answering shifts nothing you were reading (sheet, wager and answers keep their place)", lay0 == lay1 and lay0.count("|") >= 1, f"{lay0}  ->  {lay1}")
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


        # ---- the places of the whole profile render with no course loaded, and download no course data
        pg.evaluate("location.hash = '#/home'"); pg.wait_for_selector(".castra", timeout=20000); pg.wait_for_timeout(300)
        try: pg.evaluate("window.__app.syncer.flushNow()"); pg.wait_for_function("() => window.__app.syncer.status === 'saved' && !window.__app.syncer.hasDirty()", timeout=20000)
        except Exception as e: print("  (sync wait:", str(e)[:80], ")")
        pg.goto(BASE + "#/atrium", wait_until="load"); pg.reload(wait_until="load"); pg.wait_for_selector(".a-vex[data-status]", timeout=20000); pg.wait_for_timeout(1500)
        heavy = "() => performance.getEntriesByType('resource').map(r => r.name).filter(n => /courses\\/[a-z0-9]+\\/(data|generators)\\.js|katex\\.min\\.js/.test(n)).map(n => n.split('/app/')[1])"
        check("Atrium after a reload: no course pack in memory, banners filled from the saved summary", pg.evaluate("!window.__app.pack && !window.__app.content") and pg.evaluate("() => [...document.querySelectorAll('.a-vex .a-stat.ring b')].every(b => /%$/.test(b.textContent))"))
        check("Atrium after a reload: no course data and no formula library downloaded", pg.evaluate(heavy) == [], str(pg.evaluate(heavy)))
        for key, title, host in (("shop", "The Shop", "quartermaster"), ("rankings", "Rankings", "censor"), ("duels", "Duels", "lanista"), ("empire", "The Empire", "censor")):
            pg.evaluate("k => { location.hash = '#/' + k; }", key); pg.wait_for_selector(f".v-place[data-place={key}]", timeout=15000); pg.wait_for_timeout(500)
            ok = pg.evaluate("""() => ({ noPack: !window.__app.pack, bare: !!document.querySelector('.shell.bare'), cast: (document.querySelector('.v-place .v-cast[data-cast]') || { dataset: {} }).dataset.cast, line: ((document.querySelector('.v-place .v-cast p') || {}).textContent || '').length > 20,
                h1: document.querySelector('.v-place h1').textContent, dock: [...document.querySelectorAll('.v-place .a-dock .v-dock-item')].map(a => a.getAttribute('href')).join(','), here: (document.querySelector('.v-dock-item.here') || document.body).getAttribute('href'),
                gate: !!document.querySelector('.v-place .v-gate[href="#/atrium"]'), fits: document.documentElement.scrollWidth <= innerWidth + 1 })""")
            check(f"{title}: renders with no course loaded, its host speaks, the dock marks it", ok["noPack"] and ok["bare"] and ok["cast"] == host and ok["line"] and ok["h1"] == title and ok["here"] == "#/" + key and ok["dock"] == "#/atrium,#/empire,#/duels,#/shop,#/rankings" and ok["gate"] and ok["fits"], str(ok))
        check("the profile's places downloaded no course data and no formula library", pg.evaluate(heavy) == [], str(pg.evaluate(heavy)))
        check("Duels and the Empire say plainly that they open later", all(pg.evaluate("k => { location.hash = '#/' + k; return new Promise(r => setTimeout(() => r(/later update/i.test(document.querySelector('.v-place').textContent) && !document.querySelector('.v-place input, .v-place .shop-item')), 500)); }", k) for k in ("duels", "empire")))
        # the Shop: buying spends denarii once, equips the item and moves the purse
        if pg.evaluate("import('./app/flags.js').then(m => m.flag('mercatus'))"):   # Phase 3: the Mercatus stands here; buying and wearing are checked in tools/v3_phase3_test.py
            pg.evaluate("location.hash = '#/shop'"); pg.wait_for_selector(".v-place[data-place=shop] .mx-item", timeout=15000); pg.wait_for_timeout(400)
            check("Shop: the Mercatus stands in the Shop place with the Quartermaster and the purse", "quartermaster" in pg.locator(".v-place .v-cast").inner_text().lower() and pg.locator(".v-place [data-vden]").count() >= 1 and pg.locator(".mx-chips [data-slot]").count() == 20)
        else:
            pg.evaluate("location.hash = '#/shop'"); pg.wait_for_selector(".v-place[data-place=shop] .shop-item", timeout=15000)
            pg.evaluate("async () => { const c = await import('./app/cosmetic.js'); c.addDenarii(200 - c.getDenarii(), 'test'); }"); pg.evaluate("location.hash = '#/rankings'"); pg.wait_for_timeout(300); pg.evaluate("location.hash = '#/shop'"); pg.wait_for_selector(".v-place[data-place=shop] .shop-item", timeout=15000); pg.wait_for_timeout(400)
            item = pg.locator(".shop-item:not(.owned)").first; price = int("".join(ch for ch in item.locator(".shop-price").inner_text() if ch.isdigit())); item.click(); pg.wait_for_timeout(600)
            after = pg.evaluate("async () => { const c = await import('./app/cosmetic.js'); return { den: c.getDenarii(), owned: (c.getCosmetic().owned || []).length, purse: document.querySelector('.v-place-top [data-vden] b').textContent.replace(/\\D/g, ''), on: document.querySelectorAll('.shop-item.on').length }; }")
            check("Shop: a purchase spends the price once, equips the item and the purse follows", after["den"] == 200 - price and after["owned"] == 1 and after["purse"] == str(200 - price), f"price {price}: {after}")
            check("Shop: the Quartermaster answers the purchase", "quartermaster" in pg.locator(".v-place .v-cast").inner_text().lower() and pg.evaluate("document.querySelector('.v-place .v-cast').dataset.said") == "bought")
        # Rankings: the rolls, a public record, and the way back
        pg.evaluate("location.hash = '#/rankings'"); pg.wait_for_selector(".v-place[data-place=rankings] .board-row, .v-place[data-place=rankings] .board-body .empty", timeout=20000); pg.wait_for_timeout(500)
        check("Rankings: the rolls list players and hide test profiles", pg.locator(".board-row").count() >= 1 and "zztest" not in pg.locator(".board-body").inner_text().lower())
        pg.locator(".board-row a, .board-row").first.click(); pg.wait_for_timeout(1500)
        check("Rankings: a name opens that player's public record, with the way back to the rolls", pg.evaluate("location.hash").startswith("#/legion") and pg.locator(".v-place[data-place=record], .v-place").count() >= 1 and pg.locator("a[href='#/rankings']").count() >= 1, pg.evaluate("location.hash"))

        # ---- inside a course: the rail's places, Settings without the shop, lazy views
        pg.evaluate("window.__app.openCourse('mark201', '#/home')"); pg.wait_for_selector(".castra", timeout=20000); pg.evaluate(QUIET); pg.wait_for_timeout(900)
        rail = pg.evaluate("() => [...document.querySelectorAll('.nav .nav-link')].map(a => a.dataset.route)")
        check("course rail: the seven course places, then the four global ones, then Settings", rail == ["home", "campaign", "drill", "exam", "arcade", "learn", "progress", "empire", "duels", "shop", "rankings", "settings"], str(rail))
        check("course rail: plain English first, Latin as the subtitle", pg.evaluate("() => [...document.querySelectorAll('.nav .nav-link')].every(a => a.querySelector('.nav-main').textContent.trim() && a.querySelector('.nav-sub').textContent.trim())") and pg.locator(".nav-link[data-route=home] .nav-main").inner_text().strip().lower() == "camp")
        check("Camp: the Legatus gives the briefing and one button leads on", pg.locator(".v-camp .v-cast[data-cast=legatus] p").count() == 1 and pg.locator(".v-camp .castra-cta").count() == 1 and pg.locator(".castra-you").count() == 0)
        pg.evaluate("location.hash = '#/settings'"); pg.wait_for_timeout(700)
        check("Settings: the shop has moved out, with a link to it", pg.locator(".view .shop-item").count() == 0 and pg.locator(".view a[href='#/shop']").count() == 1 and pg.locator(".view a[href='#/atrium']").count() >= 1)
        lazy = pg.evaluate("() => { const got = performance.getEntriesByType('resource').map(r => r.name.split('/app/')[1] || ''); return { exam: got.some(n => /views\\/exam\\.js/.test(n)), arcade: got.some(n => /views\\/arcade\\.js/.test(n)), katex: got.some(n => /katex\\.min\\.js/.test(n)) }; }")
        check("views load by route: the exam and the arena are not fetched until visited; the formula library came with the course", not lazy["exam"] and not lazy["arcade"] and lazy["katex"], str(lazy))
        pg.evaluate("location.hash = '#/exam'"); pg.wait_for_selector(".view .page-head h1", timeout=15000); pg.wait_for_timeout(500)
        check("views load by route: visiting the exam fetches it", pg.evaluate("() => performance.getEntriesByType('resource').some(r => /views\\/exam\\.js/.test(r.name))") and pg.locator(".view .btn.primary", has_text="Give battle").count() == 1)
        for old, want in (("#/dash", "#/atrium"), ("#/home", "#/home"), ("#/campaign", "#/campaign"), ("#/drill", "#/drill"), ("#/arcade", "#/arcade"), ("#/learn", "#/learn"), ("#/progress", "#/progress"), ("#/settings", "#/settings"), ("#/nonsense", "#/atrium")):
            pg.evaluate("h => { location.hash = h; }", old); pg.wait_for_timeout(450)
            if pg.evaluate("location.hash") != want or pg.evaluate("document.querySelector('.view').children.length") == 0: check(f"old hash {old} leads to {want}", False, pg.evaluate("location.hash")); break
        else: check("every old hash still leads somewhere that renders", True)

        # ---- motion: route changes animate, the entry transition is short and skippable, Motion off removes both
        vt = pg.evaluate("typeof document.startViewTransition === 'function'")
        pg.evaluate("location.hash = '#/atrium'"); pg.wait_for_selector(".a-vex[data-status]"); pg.wait_for_timeout(700)
        pg.evaluate("() => { window.__vt = 0; if (document.startViewTransition) { const orig = document.startViewTransition.bind(document); document.startViewTransition = cb => { window.__vt++; return orig(cb); }; } }")
        pg.evaluate("location.hash = '#/shop'"); pg.wait_for_selector(".v-place[data-place=shop]"); pg.wait_for_timeout(700)
        check("route change: a view transition runs (plain swap where the browser has none)", (pg.evaluate("window.__vt") >= 1) if vt else True, f"supported={vt}, ran={pg.evaluate('window.__vt')}")
        pg.evaluate("location.hash = '#/atrium'"); pg.wait_for_selector(".a-vex[data-status]"); pg.wait_for_timeout(700)
        t0 = pg.evaluate("performance.now()"); pg.locator(".a-vex[data-course=mark201] .a-vex-cloth").click(force=True); pg.wait_for_selector(".v-entry", timeout=3000)
        check("entering a course: the banner's cloth opens over the screen with the course name", pg.locator(".v-entry .v-entry-name").inner_text().strip().lower() == "mark 201 midterm")
        pg.wait_for_selector(".castra", timeout=20000); pg.wait_for_function("!document.querySelector('.v-entry')", timeout=5000); took = pg.evaluate("performance.now()") - t0
        check("entering a course: over in about a second, and the camp is there", took < 2500 and pg.evaluate("location.hash") == "#/home" and pg.locator(".topbar.v-hud .v-hud-me").count() == 1, f"{round(took)} ms")
        pg.evaluate("location.hash = '#/atrium'"); pg.wait_for_selector(".a-vex[data-status]"); pg.wait_for_timeout(700)
        pg.locator(".a-vex[data-course=mark201] .a-vex-cloth").click(force=True); pg.wait_for_selector(".v-entry", timeout=3000); pg.keyboard.press("Escape"); t1 = pg.evaluate("performance.now()")
        pg.wait_for_function("!document.querySelector('.v-entry') && !!document.querySelector('.castra')", timeout=8000)
        check("entering a course: any key skips the transition", pg.evaluate("performance.now()") - t1 < 1500, f"{round(pg.evaluate('performance.now()') - t1)} ms")
        pg.evaluate("() => { const a = window.__app; a.state.settings.motion = false; a.applySettings(); window.__vt = 0; location.hash = '#/atrium'; }"); pg.wait_for_selector(".a-vex[data-status]"); pg.wait_for_timeout(500)
        pg.locator(".a-vex[data-course=mark201] .a-vex-cloth").click(force=True); pg.wait_for_selector(".castra", timeout=20000)
        check("Motion off: no view transition, no entry veil", pg.evaluate("window.__vt") == 0 and pg.evaluate("() => { const v = document.querySelector('.v-entry'); return !v || getComputedStyle(v).display === 'none'; }"))
        pg.evaluate("() => { const a = window.__app; a.state.settings.motion = true; a.applySettings(); }")

        # ---- an earned moment: the rank-up ceremony, with sound requested and any key to move on
        pg.evaluate("() => { const a = window.__app; window.__snd = []; const s = a.sound.bind(a); a.sound = (n, o) => { window.__snd.push(n); return s(n, o); }; import('./app/ceremony.js').then(m => { window.__cerP = m.rankUp(a, { title: 'Miles' }).then(() => { window.__cerDone = true; }); }); }")
        pg.wait_for_selector(".v-cer.show", timeout=5000); pg.wait_for_timeout(900)
        cer = pg.evaluate("() => ({ dialog: document.querySelector('.v-cer').getAttribute('role') === 'dialog', title: document.querySelector('.v-cer-title').textContent, censor: !!document.querySelector('.v-cer .v-cast[data-cast=censor]'), focus: document.activeElement && document.activeElement.classList.contains('v-cer-go'), full: document.querySelector('.v-cer').getBoundingClientRect().width >= innerWidth - 1, snd: window.__snd })")
        check("rank up: a full-screen ceremony names the rank, the Censor speaks, the button has focus, sound is asked for", cer["dialog"] and cer["title"] == "Miles" and cer["censor"] and cer["focus"] and cer["full"] and "promotion" in cer["snd"], str(cer))
        pg.keyboard.press("Enter"); pg.wait_for_timeout(600)
        check("rank up: one key dismisses it", pg.evaluate("!!window.__cerDone && !document.querySelector('.v-cer')"))
        smp = pg.evaluate("async () => { const A = await import('./app/audio.js'); const res = await Promise.all(['coin', 'coins', 'rustle', 'seal', 'gate', 'pila', 'knock', 'tick'].map(k => fetch('app/audio/' + k + '.mp3').then(r => r.ok && /audio|mpeg|octet/.test(r.headers.get('content-type') || '') ? r.arrayBuffer().then(b => b.byteLength) : 0))); return { sizes: res, fn: typeof A.preloadSamples }; }")
        check("sound: the eight recorded samples are served, each small, with the synth as fallback", all(1000 < n < 40000 for n in smp["sizes"]) and smp["fn"] == "function", str(smp))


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

        check("no console or page errors", not errors, "; ".join(errors[:3]))
        b.close()
finally:
    print("cleanup:", cleanup(NAME))
print(f"{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
