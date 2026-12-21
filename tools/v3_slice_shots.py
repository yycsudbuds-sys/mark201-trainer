"""Screenshots of the V3 look (Phase 2 art-direction slice): the Atrium, a question before and after answering, and a
result screen, at 1440x900 and 390x844. A fresh zztest profile is given some study history first so the screens are
not empty. Usage: python tools/v3_slice_shots.py [--out dir] [--viewport desktop|phone] [--only atrium|question|result] [--theme dark|light]"""
import io, os, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, cleanup, test_name

BASE = "http://127.0.0.1:8791/"
def opt(name, default=None): return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
OUT = opt("--out", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots", "v3-phase-2"))
ONLY = opt("--only"); THEME = opt("--theme"); VP = opt("--viewport")
os.makedirs(OUT, exist_ok=True)
SIZES = {"desktop": {"width": 1440, "height": 900}, "phone": {"width": 390, "height": 844}}

# Study history for the pictures: answers through the real app.answer(), a future exam for one course, some coin.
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

def set_theme(pg, theme):
    pg.evaluate("t => { const a = window.__app; for (const id of ['mark201','mark201f','fin201']) a.store.updateCourseSettings(id, {}); a.state.settings.theme = t; a.state.settings.briefings = false; a.state.settings.sound = false; a.profile.settings.theme = t; a.store.save(); a.store.flush(); a.applySettings(); }", theme)

def shot(pg, vp, theme, label, full=False, clip_el=None):
    pg.wait_for_timeout(900); path = os.path.join(OUT, f"{label}_{vp}_{theme}.png")
    if clip_el: pg.locator(clip_el).first.screenshot(path=path)
    else: pg.screenshot(path=path, full_page=full)
    print(path)

names = []; errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"])
        for vp in ([VP] if VP else ["desktop", "phone"]):
            for theme in ([THEME] if THEME else ["dark", "light"]):
                NAME = test_name("slice"); names.append(NAME)
                ctx = b.new_context(viewport=SIZES[vp], device_scale_factor=1, has_touch=(vp == "phone")); pg = ctx.new_page(); pg.set_default_timeout(15000)
                pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errors.append(str(e)))
                gate_create(pg, BASE, NAME); pg.wait_for_timeout(1200)
                print(vp, theme, "seeded XP:", pg.evaluate(JS_SEED)); set_theme(pg, theme)
                pg.evaluate("localStorage.setItem('imperium.flags.v1', JSON.stringify({ v3look: true }))")
                pg.goto(BASE + "#/atrium", wait_until="load"); pg.reload(wait_until="load"); pg.wait_for_selector(".a-hall", timeout=20000); pg.wait_for_timeout(1600)
                if not ONLY or ONLY == "atrium":
                    shot(pg, vp, theme, "atrium")
                if not ONLY or ONLY in ("question", "result"):
                    pg.locator(".a-vex-cloth").first.click(force=True); pg.wait_for_timeout(1500)
                    pg.evaluate("location.hash = '#/drill'"); pg.wait_for_timeout(700)
                    pg.click("text=March out", timeout=8000); pg.wait_for_selector(".qcard", timeout=15000); pg.wait_for_timeout(900)
                    if not ONLY or ONLY == "question":
                        shot(pg, vp, theme, "question")
                        # answer wrong once (so the answered state shows a miss and the correct tablet), open every seal
                        pg.evaluate("""() => { const norm = s => String(s).replace(/\\s+/g, ' ').trim(); const c = document.querySelector('.runner').getCurrent(); const want = norm(c.question.options[c.question.answer]); const opts = [...document.querySelectorAll('.option')]; (opts.find(o => norm(o.querySelector('.opt-text').textContent) !== want) || opts[0]).click(); }""")
                        pg.wait_for_selector(".feedback", timeout=8000); pg.wait_for_timeout(500)
                        for s in pg.locator(".seal").all():
                            try: s.click(timeout=600)
                            except Exception: pass
                        # bring the answers to the top of whatever scrolls (the battle view scrolls inside .main)
                        pg.evaluate("""() => { const o = document.querySelector('.options'); const m = document.querySelector('.main'); const inner = m && getComputedStyle(m).overflowY === 'auto' && m.scrollHeight > m.clientHeight; const top = o.getBoundingClientRect().top; if (inner) m.scrollTop += top - m.getBoundingClientRect().top - 12; else window.scrollBy(0, top - 70); }""")
                        shot(pg, vp, theme, "answered")
                    if not ONLY or ONLY == "result":
                        for i in range(60):
                            if pg.locator(".result, .v-result").count(): break
                            if pg.locator(".feedback").count() == 0:
                                o = pg.locator(".option");
                                if o.count(): o.nth(i % max(1, o.count())).click(); pg.wait_for_timeout(250)
                            pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
                            end = pg.locator("button:has-text('End')")
                            if i == 8 and end.count(): end.first.click(); pg.wait_for_timeout(600)
                        pg.wait_for_selector(".result, .v-result", timeout=15000)
                        shot(pg, vp, theme, "result")
                ctx.close()
        b.close()
finally:
    for n in names: print(cleanup(n))
    print("console errors:", errors[:6] if errors else "none")
