"""Screenshots for the Phase 2 report: the shipped look on every kind of screen, at 1440x900 and 390x844.
A fresh zztest profile is given some study history first so the screens are not empty.
Usage: python tools/v3_phase2_shots.py [--out dir] [--viewport desktop|phone] [--theme dark|light] [--only name,name]"""
import io, os, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, cleanup, test_name

BASE = "http://127.0.0.1:8791/"
def opt(name, default=None): return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
OUT = opt("--out", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots", "v3-phase-2-report"))
ONLY = [s for s in (opt("--only", "") or "").split(",") if s]; THEME = opt("--theme"); VP = opt("--viewport")
os.makedirs(OUT, exist_ok=True)
SIZES = {"desktop": {"width": 1440, "height": 900}, "phone": {"width": 390, "height": 844}}
COMBOS = [("desktop", "dark"), ("phone", "light"), ("desktop", "light"), ("phone", "dark")]

JS_SEED = r"""async () => {
  const app = window.__app; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plan = { mark201: [150, 0.86], mark201f: [70, 0.74], fin201: [40, 0.7] };
  for (const [cid, [n, p]] of Object.entries(plan)) {
    await app.setCourse(cid); app.state.settings.sound = false; app.state.settings.briefings = false;
    const qs = []; for (const ch of app.content.chapters) for (const q of ch.questions) qs.push(q);
    for (let i = 0; i < n; i++) { const q = qs[Math.floor(rnd() * Math.min(qs.length, 260))]; app.answer(q, rnd() < p, { combo: i % 5 }); }
  }
  const soon = new Date(Date.now() + 12 * 86400000); soon.setHours(9, 0, 0, 0);
  const iso = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  app.store.updateCourseSettings('mark201', { examDate: iso, status: 'active' });
  const cos = await import('./app/cosmetic.js'); cos.addDenarii(1840, 'seed');
  await app.setCourse('mark201'); app.store.flush();
  return app.xp();
}"""

def want(name): return not ONLY or name in ONLY
def go(pg, hash_, sel, wait=900):
    pg.evaluate("h => { location.hash = h; }", hash_); pg.wait_for_selector(sel, timeout=20000); pg.wait_for_timeout(wait)

names = []; errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"])
        for vp, theme in COMBOS:
            if (VP and vp != VP) or (THEME and theme != THEME): continue
            NAME = test_name("shots"); names.append(NAME)
            ctx = b.new_context(viewport=SIZES[vp], device_scale_factor=1, has_touch=(vp == "phone")); pg = ctx.new_page(); pg.set_default_timeout(15000)
            pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errors.append(str(e)))
            def shot(label):
                pg.wait_for_timeout(500); path = os.path.join(OUT, f"{label}_{vp}_{theme}.png"); pg.screenshot(path=path); print(path)
            pg.goto(BASE, wait_until="load"); pg.wait_for_selector(".login input[type=text]", timeout=20000); pg.wait_for_timeout(1200)
            if want("gate"): shot("01_gate")
            gate_create(pg, BASE, NAME); pg.wait_for_timeout(1200)
            print(vp, theme, "seeded XP:", pg.evaluate(JS_SEED))
            pg.evaluate("t => { const a = window.__app; a.state.settings.theme = t; a.state.settings.briefings = false; a.state.settings.sound = false; a.store.save(); a.applySettings(); }", theme)
            pg.goto(BASE + "#/atrium", wait_until="load"); pg.reload(wait_until="load"); pg.wait_for_selector(".a-vex[data-status]", timeout=20000); pg.wait_for_timeout(1600)
            if want("atrium"): shot("02_atrium")
            if want("entry"):
                pg.evaluate("() => { const s = document.createElement('style'); s.id = 'slow'; s.textContent = '.v-entry { animation-play-state: paused !important; }'; document.head.appendChild(s); }")
                pg.locator(".a-vex[data-course=mark201] .a-vex-cloth").click(force=True); pg.wait_for_selector(".v-entry", timeout=4000); pg.wait_for_timeout(260); shot("03_entering_course")
                pg.wait_for_selector(".castra", timeout=20000); pg.wait_for_timeout(1500)
            else:
                pg.evaluate("window.__app.openCourse('mark201', '#/home')"); pg.wait_for_selector(".castra", timeout=20000); pg.wait_for_timeout(1500)
            pg.evaluate("() => { const a = window.__app; a.state.settings.briefings = false; a.state.settings.sound = false; }")
            if want("camp"): go(pg, "#/home", ".castra"); shot("04_camp")
            if want("campaign"): go(pg, "#/campaign", ".map-frame, .world-page", 1400); shot("05_campaign")
            if want("chapter"): go(pg, "#/campaign/1", ".road-strip, .island-page", 1200); shot("06_chapter")
            if want("learn"): go(pg, "#/learn/1", ".lesson, .learn-layout", 1200); shot("07_lesson")
            if want("arena"): go(pg, "#/arcade", ".mode-tile"); shot("08_arena")
            if want("progress"): go(pg, "#/progress", ".view .page-head"); shot("09_progress")
            if want("question") or want("answered") or want("result"):
                go(pg, "#/drill", ".view .page-head"); pg.click("text=March out", timeout=8000); pg.wait_for_selector(".qcard", timeout=15000); pg.wait_for_timeout(900)
                if want("question"): shot("10_question")
                pg.evaluate("""() => { const norm = s => String(s).replace(/\\s+/g, ' ').trim(); const c = document.querySelector('.runner').getCurrent(); const opts = [...document.querySelectorAll('.options .option')]; if (!opts.length) return; const want = c.question.options ? norm(c.question.options[c.question.answer]) : null; const wrong = opts.find(o => want && !norm(o.textContent).includes(want)) || opts[0]; wrong.click(); }""")
                try: pg.wait_for_selector(".feedback", timeout=8000); pg.wait_for_timeout(600)
                except Exception: pass
                if want("answered"): shot("11_answered")
                if want("result"):
                    for i in range(8):
                        if pg.locator(".feedback").count(): pg.keyboard.press("Enter"); pg.wait_for_timeout(350)
                        if pg.locator(".options .option").count() and not pg.locator(".feedback").count(): pg.keyboard.press("1"); pg.wait_for_timeout(450)
                    end = pg.locator(".runner-head button", has_text="End")
                    if end.count(): end.first.click()
                    try: pg.wait_for_selector(".result, .v-result", timeout=8000); pg.wait_for_timeout(900); shot("12_result")
                    except Exception as e: print("no result screen:", str(e)[:80])
            if want("shop"): go(pg, "#/shop", ".v-place[data-place=shop]"); shot("13_shop")
            if want("rankings"): go(pg, "#/rankings", ".v-place[data-place=rankings] .board-row, .v-place[data-place=rankings] .board-body .empty", 900); shot("14_rankings")
            if want("duels"): go(pg, "#/duels", ".v-place[data-place=duels]"); shot("15_duels")
            if want("rankup"):
                go(pg, "#/atrium", ".a-vex[data-status]", 600)
                pg.evaluate("() => { import('./app/ceremony.js').then(m => m.rankUp(window.__app, { title: 'Centurio' })); }"); pg.wait_for_selector(".v-cer.show", timeout=5000); pg.wait_for_timeout(2400); shot("16_rank_up"); pg.keyboard.press("Enter"); pg.wait_for_timeout(500)
            ctx.close()
        b.close()
finally:
    for n in names: print("cleanup:", cleanup(n))
print("console errors:", errors[:5] if errors else "none")
