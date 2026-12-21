"""MARK 201 Final probe: Forum -> MARK 201 Final -> map, card lessons, cheat sheet, drill, 70-question exam simulation,
cloud row for the new course, and no bleed into the midterm course. Usage: python tools/probe_mark201f.py [base]"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, calm, cleanup, test_name, cloud_profile, cloud_courses, wait_saved

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8791/"
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)
errors = []; results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail) if detail else ""))
def shot(pg, name):
    try: pg.screenshot(path=os.path.join(SHOTS, name + ".png"), full_page=False)
    except Exception as e: print("shot failed", name, e)

ANSWER_JS = """(right) => { const r = document.querySelector('.runner'); const c = r && r.getCurrent && r.getCurrent(); if (!c) return null;
  const q = c.question; return { id: q.id, answer: q.answer, n: q.options.length, type: q.type, concept: q.concept }; }"""

name = test_name("fin")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"]); ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errors.append(str(e)))
        gate_create(pg, BASE, name); pg.wait_for_timeout(800)
        shot(pg, "mf1_forum")
        cards = pg.locator(".course-card, .a-vex, .a-plaque")   # classic Forum cards, or the Atrium's banners and plaques
        titles = [cards.nth(i).get_attribute("data-course") for i in range(cards.count())]
        check("the hall shows four courses", cards.count() == 4 and "mark201f" in titles and "fin201f" in titles, titles)
        pg.evaluate("window.__app.openCourse('mark201f', '#/home')"); pg.wait_for_timeout(1800)
        check("MARK 201 Final opens as its own course", pg.evaluate("window.__app.course") == "mark201f", pg.evaluate("location.hash"))
        calm(pg)
        stats = pg.evaluate("(() => { const c = window.__app.content; return { chapters: c.chapters.map(x => x.chapter), q: c.stats.questions, k: c.stats.concepts, bad: c.chapters.flatMap(ch => ch.questions).filter(q => !q.id.startsWith('mark201f-')).length }; })()")
        check("pack has the final's eight blocks and only its own ids", stats["chapters"] == [2, 3, 4, 5, 13, 14, 15, 16] and stats["bad"] == 0, stats)
        shot(pg, "mf2_home")
        pg.goto(BASE + "#/campaign", wait_until="load"); pg.wait_for_timeout(2000); shot(pg, "mf3_campaign")
        check("map has one province per block", pg.locator(".province").count() == len(stats["chapters"]), pg.locator(".province").count())
        pg.goto(BASE + "#/campaign/2", wait_until="load"); pg.wait_for_timeout(1500); shot(pg, "mf4_chapter2")
        check("chapter 2 page renders its topics", pg.locator("h1").count() >= 1 and "something went wrong" not in pg.inner_text("body").lower())
        pg.goto(BASE + "#/campaign/16", wait_until="load"); pg.wait_for_timeout(1500); shot(pg, "mf4_ethics")
        check("Ethics & CSR block renders", "something went wrong" not in pg.inner_text("body").lower() and "ethic" in pg.inner_text("body").lower())
        pg.goto(BASE + "#/learn", wait_until="load"); pg.wait_for_timeout(400); shot(pg, "mf5_learn")
        check("Learn has no Formula Vault for marketing", pg.locator("text=Formula Vault").count() == 0)
        pg.goto(BASE + "#/learn/13", wait_until="load"); pg.wait_for_timeout(600); shot(pg, "mf6_cards")
        check("lesson is one card per concept", pg.locator(".slide.card-slide").count() == 1)
        pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(300)
        check("ArrowRight advances the lesson", "something went wrong" not in pg.inner_text("body").lower())
        # drill: answer 12 questions correctly through the keyboard
        pg.goto(BASE + "#/drill", wait_until="load"); pg.wait_for_timeout(400)
        pg.click("text=March out"); pg.wait_for_selector(".qcard, .intro-note", timeout=15000)
        answered = 0
        for i in range(12):
            pg.wait_for_selector(".qcard, .intro-note", timeout=15000)
            if pg.locator("text=Got it, quiz me").count(): pg.locator("text=Got it, quiz me").first.click(); pg.wait_for_timeout(150); pg.wait_for_selector(".qcard", timeout=15000)
            cur = pg.evaluate(ANSWER_JS, True)
            if not cur: break
            opts = pg.locator(".qcard .option")
            if opts.count() == 0: break
            # options are shuffled on screen: click the one flagged correct by the runner
            idx = pg.evaluate("(() => { const c = document.querySelector('.runner').getCurrent(); const want = String(c.question.options[c.question.answer]).trim(); const els = [...document.querySelectorAll('.qcard .option')]; return els.findIndex(e => e.textContent.includes(want)); })()")
            if idx is None or idx < 0: opts.first.click()
            else: opts.nth(idx).click()
            pg.wait_for_timeout(250); answered += 1
            if i == 2: shot(pg, "mf7_drill")
            pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
        check("drill serves and grades questions", answered >= 10, answered)
        # exam simulation: defaults to the real paper
        pg.goto(BASE + "#/exam", wait_until="load"); pg.wait_for_timeout(500); shot(pg, "mf8_exam_cfg")
        body = pg.inner_text("body")
        check("exam setup offers the real 70-question paper", "70 q" in body.lower() and "final exam simulation" in body.lower())
        n = pg.evaluate("(async () => { const { buildExam } = await import('./app/engine.js'); const a = window.__app; const qs = buildExam(a.content, a.state, { n: 70, format: a.pack.exam.format }); const by = {}; for (const q of qs) { const ch = a.index.question.get(q.id).chapter.chapter; by[ch] = (by[ch] || 0) + 1; } return { n: qs.length, by, uniq: new Set(qs.map(q => q.id)).size }; })()")
        check("70-question paper draws every block, Ch 13 double", n["n"] == 70 and n["uniq"] == 70 and len(n["by"]) == 8 and n["by"].get("13", n["by"].get(13, 0)) >= 12, n)
        pg.click("text=Give battle"); pg.wait_for_selector(".qcard", timeout=15000); pg.wait_for_timeout(400); shot(pg, "mf9_exam")
        check("exam simulation starts", pg.locator(".qcard").count() == 1)
        # cloud: the new course gets its own row, the midterm course is untouched
        pg.goto(BASE + "#/dash", wait_until="load"); pg.wait_for_timeout(600)
        try: pg.evaluate("window.__app.syncer.flushNow()"); wait_saved(pg, 20000)
        except Exception as e: print("sync wait:", e)
        prof = cloud_profile(name); rows = cloud_courses(prof["id"]) if prof else []
        ids = sorted(r["course_id"] for r in rows)
        check("cloud has a course_progress row for mark201f", "mark201f" in ids, ids)
        mid = pg.evaluate("(() => { const s = window.__app.store.courseState('mark201'); return s ? Object.keys(s.concepts || {}).length : 0; })()")
        check("answers in the final did not touch the midterm course", mid == 0, mid)
        shot(pg, "mf10_forum_after")
        b.close()
finally:
    print(cleanup(name))  # always, even when a step above raised
bad = [e for e in errors if "favicon" not in e.lower()]
check("no console errors", not bad, bad[:5])
print(f"{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
