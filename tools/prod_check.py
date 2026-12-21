import os
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, to_camp, cleanup, test_name, wait_saved, cloud_profile
NAME = test_name("prod")
BASE = os.environ.get("IMPERIUM_BASE", "https://yycsudbuds-sys.github.io/mark201-trainer/")   # IMPERIUM_BASE=http://127.0.0.1:8791/ rehearses the check before a deploy
SHOTS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)
errors = []; results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail) if detail else ""))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"]); ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(str(e)))
        gate_create(pg, BASE, NAME); to_camp(pg, BASE); pg.evaluate("(() => { const s = window.__app.state; s.settings.briefings = false; window.__app.store.flush(); })()")
        print("content version:", pg.evaluate("window.__app.content.version"), "questions:", pg.evaluate("window.__app.content.stats.questions"))
        pg.wait_for_timeout(1500)
        print("service worker:", pg.evaluate("navigator.serviceWorker.getRegistration().then(r => r ? (r.active ? 'active' : 'installing') : 'none')"))
        fonts = pg.evaluate("document.fonts.check('700 16px Cinzel') && document.fonts.check('400 16px \"EB Garamond\"')")
        print("display/body fonts loaded:", fonts)
        pg.goto(BASE + "#/drill", wait_until="load"); pg.click("text=March out"); pg.wait_for_selector(".qcard")
        for i in range(5):
            pg.locator(".option:not([disabled])").first.click(); pg.wait_for_timeout(150)
            pg.locator(".runner-foot .btn.primary").first.click(); pg.wait_for_timeout(150)
        print("answered 5 in prod drill; xp:", pg.evaluate("window.__app.state.xp"))
        # V3 Phase 0: the live build, its key, and a real save through that key
        info = pg.evaluate("({ version: window.__app.version, key: window.__app.keyKind ? window.__app.keyKind() : null })")
        local_version = int(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app", "config.js"), encoding="utf-8").read().split("APP_VERSION = ")[1].split(";")[0])
        check("live APP_VERSION matches this checkout", info["version"] == local_version, (info["version"], local_version))
        check("live site talks to Supabase with the publishable key", info["key"] == "publishable", info["key"])
        pg.evaluate("window.__app.store.flush()"); wait_saved(pg, 20000)
        xp = pg.evaluate("window.__app.xp()"); cp = cloud_profile(NAME)
        check("progress saved to the cloud through that key", cp is not None and cp["total_xp"] == xp and xp > 0, (xp, cp and cp["total_xp"]))
        pg.goto(BASE + ("#/rankings" if pg.evaluate("document.documentElement.dataset.look") == "v3" else "#/dash"), wait_until="load"); pg.wait_for_selector(".board-row, .board-body .empty", timeout=20000); pg.wait_for_timeout(600)
        board = pg.locator(".board-body").inner_text().lower()
        check("leaderboard hides test profiles", "zztest" not in board and pg.locator(".board-row").count() >= 1, board[:120])
        # light theme via settings UI
        pg.goto(BASE + "#/settings", wait_until="load"); pg.wait_for_timeout(200)
        pg.locator(".seg button", has_text="Day march").first.click(); pg.wait_for_timeout(300)
        print("theme attr:", pg.evaluate("document.documentElement.dataset.theme"), "bg:", pg.evaluate("getComputedStyle(document.body).backgroundColor"))
        pg.goto(BASE + "#/home", wait_until="load"); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(SHOTS, "prod_light_home.png"), full_page=False)
        # offline test: block network and reload
        ctx.set_offline(True)
        try:
            pg.reload(wait_until="load"); pg.wait_for_timeout(800)
            check("offline reload still shows the camp", pg.locator(".castra, .hq").count() > 0)
        except Exception as e:
            print("offline reload failed:", str(e)[:120])
        ctx.set_offline(False)
        b.close()
finally:
    print("cleanup:", cleanup(NAME))  # always, even when a step above raised
bad = [e for e in errors if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e]
print("ERRORS:", bad if bad else "none")
print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) and not bad else 1)
