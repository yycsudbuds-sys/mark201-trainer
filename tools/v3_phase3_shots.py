"""Screenshots for the Phase 3 report: the Reform, the ladder, the purse, the Mercatus and the skins in the world,
at 1440x900 (night) and 390x844 (day). A zztest profile plays as an old-ladder player first, then meets the new client.
Usage: python tools/v3_phase3_shots.py [--out dir] [--viewport desktop|phone]"""
import io, os, sys, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, cleanup, test_name

BASE = os.environ.get("IMPERIUM_BASE", "http://127.0.0.1:8791/")
def opt(name, default=None): return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
OUT = opt("--out", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots", "v3-phase-3-report")); VP = opt("--viewport")
os.makedirs(OUT, exist_ok=True)
SIZES = {"desktop": {"width": 1440, "height": 900}, "phone": {"width": 390, "height": 844}}
COMBOS = [("desktop", "dark"), ("phone", "light")]
OFF = json.dumps({"ranks30": False, "wallet": False, "mercatus": False}); ON = json.dumps({"ranks30": True, "wallet": True, "mercatus": True})
WEAR = {"map": "chart", "table": "marble", "army": "cavalry", "capital": "temple", "field": "snow", "seal": "signet", "horn": "drums", "triumph": "roses"}

JS_OLD = r"""async () => {
  const app = window.__app; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  await app.openCourse('mark201', '#/home'); app.state.settings.sound = false; app.state.settings.briefings = false; app.state.settings.table3d = false;
  const qs = []; for (const ch of app.content.chapters) for (const q of ch.questions) qs.push(q);
  for (let i = 0; i < 160; i++) { const q = qs[Math.floor(rnd() * Math.min(qs.length, 120))]; app.answer(q, rnd() < 0.9, { combo: i % 5 }); }
  app.state.xp = 21400; app.profile.coins = 640; app.store.save(); app.store.flush(); await app.syncer.flushNow(); return app.xp();
}"""

names = []; errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"])
        for vp, theme in COMBOS:
            if VP and vp != VP: continue
            NAME = test_name("p3"); names.append(NAME); tag = f"{vp}_{theme}"
            def shot(pg, name, full=False): pg.screenshot(path=os.path.join(OUT, f"{name}_{tag}.png"), full_page=full); print("  shot", name, tag, flush=True)
            ctx = b.new_context(viewport=SIZES[vp], device_scale_factor=1, has_touch=(vp == "phone")); pg = ctx.new_page(); pg.set_default_timeout(20000)
            pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errors.append("PAGE " + str(e)))
            # the player as they were before the phase: old ladder, coins in the profile row
            pg.goto(BASE + "favicon.svg"); pg.evaluate("v => localStorage.setItem('imperium.flags.v1', v)", OFF); gate_create(pg, BASE, NAME); pg.wait_for_timeout(800)
            pg.evaluate(JS_OLD); pg.evaluate("t => { const a = window.__app; a.state.settings.theme = t; a.store.save(); a.store.flush(); }", theme); pg.wait_for_timeout(800)
            # the new client meets them
            pg.evaluate("v => localStorage.setItem('imperium.flags.v1', v)", ON)
            pg.goto(BASE + "#/atrium", wait_until="load"); pg.reload(wait_until="load"); pg.wait_for_selector(".a-vex[data-status]")
            pg.wait_for_selector(".v-cer .v-rf", timeout=20000); pg.wait_for_timeout(2800); shot(pg, "01_reform")
            pg.keyboard.press("Enter"); pg.wait_for_timeout(2200); shot(pg, "02_atrium")
            # a promotion
            pg.evaluate("async () => { const a = window.__app; await a.openCourse('mark201', '#/home'); }"); pg.wait_for_selector(".v-camp, .hq", timeout=20000); pg.wait_for_timeout(1500); shot(pg, "03_camp")
            pg.evaluate("async () => { const a = window.__app; const eng = await import('./app/engine.js'); a.state.settings.briefings = true; const lv = eng.levelForXp(a.xp()); a.state.xp += Math.max(0, lv.next.xp - a.xp() - 5); a.store.save(); a.answer(a.content.chapters[0].questions[0], true, { mode: 'drill', combo: 0 }); }")
            try: pg.wait_for_selector(".v-cer .v-cer-banner", timeout=8000); pg.wait_for_timeout(2600); shot(pg, "04_promotion"); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
            except Exception as e: print("  no promotion:", str(e)[:120])
            pg.evaluate("() => { const a = window.__app; a.state.settings.briefings = false; a.store.save(); }")
            try: pass
            except Exception as e: print("  no promotion:", str(e)[:120])
            pg.evaluate("location.hash = '#/progress'"); pg.wait_for_selector(".v-ladder", timeout=15000); pg.wait_for_timeout(1200)
            pg.evaluate("() => document.querySelector('.v-ladder').scrollIntoView({ block: 'center' })"); pg.wait_for_timeout(500); shot(pg, "05_ladder")
            # the Mercatus
            pg.evaluate("location.hash = '#/shop'"); pg.wait_for_selector(".v-place[data-place=shop] .mx", timeout=15000); pg.wait_for_timeout(1800); shot(pg, "06_mercatus"); shot(pg, "07_mercatus_full", True)
            pg.locator(".mx-chips [data-slot='helmet']").click(); pg.wait_for_timeout(300)
            pg.evaluate("() => { const b = document.querySelector('.mx-grid .mx-item[data-state=\"sale\"][data-rarity=\"rare\"]') || document.querySelector('.mx-grid .mx-item[data-state=\"sale\"]'); b.click(); }"); pg.wait_for_timeout(700)
            pg.evaluate("() => { const d = document.querySelector('.mx-detail'); if (d) d.scrollIntoView({ block: 'center' }); }"); pg.wait_for_timeout(400); shot(pg, "08_on_the_stand")
            pg.locator(".mx-detail [data-act='buy']").click(); pg.wait_for_selector(".mx-veil", timeout=15000); pg.wait_for_timeout(1600); shot(pg, "09_purchase")
            pg.locator(".mx-veil .v-btn.primary").click(); pg.wait_for_timeout(600)
            pg.locator(".mx-chips [data-slot='title']").click(); pg.wait_for_timeout(300)
            pg.evaluate("() => { const b = document.querySelector('.mx-grid .mx-item[data-state=\"locked\"]'); if (b) b.click(); }"); pg.wait_for_timeout(600)
            pg.evaluate("() => { const d = document.querySelector('.mx-detail'); if (d) d.scrollIntoView({ block: 'center' }); }"); pg.wait_for_timeout(400); shot(pg, "10_earned_only")
            # skins in the world
            pg.evaluate("""async wear => { const a = window.__app; const cat = await import('./app/catalogue.js'); const cos = await import('./app/cosmetic.js'); const w = await import('./app/world.js');
              const c = cos.getCosmetic(); const eq = Object.assign({}, c.equipped || {}), owned = new Set(c.owned || []);
              for (const [slot, key] of Object.entries(wear)) { const it = cat.item(slot + ':' + key) || cat.itemsOf(slot).find(i => !i.base); eq[slot] = it.key; owned.add(it.id); }
              cos.setCosmetic({ owned: [...owned], equipped: eq }); w.dressWorld(cat.loadout(cos.getCosmetic())); await a.openCourse('mark201', '#/campaign'); }""", WEAR)
            pg.wait_for_selector(".worldmap", timeout=20000); pg.wait_for_timeout(2500); shot(pg, "11_map_skin")
            pg.evaluate("location.hash = '#/drill'"); pg.wait_for_timeout(1500)
            try:
                pg.click("text=March out"); pg.wait_for_selector(".qcard .option", timeout=10000); pg.wait_for_timeout(900)
                for i in range(6):
                    pg.locator(".qcard .option").first.click(); pg.wait_for_timeout(1100)
                    if pg.locator(".feedback .verdict.ok").count(): break
                    pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
                pg.evaluate("() => { const v = document.querySelector('.feedback .verdict'); if (v) v.scrollIntoView({ block: 'center' }); }"); pg.wait_for_timeout(500); shot(pg, "12_answer_pay")
            except Exception as e: print("  battle:", str(e)[:160])
            print(tag, "balances", pg.evaluate("window.__app.wallet ? window.__app.wallet.wallet.balances() : null"), flush=True)
            ctx.close()
        b.close()
finally:
    for n in names: print("cleanup", cleanup(n))
print("ERRORS", errors[:10] if errors else "none")
