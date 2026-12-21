"""FIN 201 Final probe: the Atrium shows four campaigns with the midterms retitled; the final opens as its own course
with all sixteen chapters, three open fronts, the part-by-part marks panel, part drills, the official and textbook
question banks, a paper shaped 20% / 20% / 60%, the one-time carry-over of the Midterm 2 record, its own cloud row,
and no bleed into the midterm course. Usage: python tools/probe_fin201f.py [base]"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, calm, cleanup, test_name, cloud_profile, cloud_courses, wait_saved, is_v3

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8791/"
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots")
os.makedirs(SHOTS, exist_ok=True)
errors = []; results = []
def check(name, ok, detail=""):
    results.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail) if detail else ""))
def shot(pg, name):
    try: pg.screenshot(path=os.path.join(SHOTS, name + ".png"), full_page=False)
    except Exception as e: print("shot failed", name, e)

ORDER = [1, 5, 6, 7, 8, 9, 10, 11, 12, 13, 24, 25, 14, 16, 15, 26]
FINAL = {24, 25, 14, 16, 15, 26}; MID2 = {8, 9, 10, 11, 12, 13}; MID1 = {1, 5, 6, 7}

def answer_current(pg, right=True):
    """Answer the question on screen through the page, right or wrong. Returns its chapter, or None."""
    cur = pg.evaluate("""() => { const r = document.querySelector('.runner'); const c = r && r.getCurrent && r.getCurrent(); if (!c) return null; const q = c.question;
      return { id: q.id, type: q.type, ch: window.__app.conceptOf(q.concept).chapter.chapter, answer: q.answer, unit: q.unit || '', steps: (q.steps || []).map(s => s.value), source: q.source || '', ref: q.ref || '' }; }""")
    if not cur: return None
    if cur["type"] in ("numeric", "multistep"):
        if pg.locator(".num-step.now .num-in").count():
            for sv in cur["steps"]:
                if not pg.locator(".num-step.now .num-in").count(): break
                pg.fill(".num-step.now .num-in", str(sv if right else 0)); pg.keyboard.press("Enter"); pg.wait_for_timeout(140)
        elif pg.locator(".num-in").count():
            pg.fill(".num-in", str(cur["answer"] if right else 0)); pg.keyboard.press("Enter"); pg.wait_for_timeout(160)
    else:
        idx = pg.evaluate("""(right) => { const c = document.querySelector('.runner').getCurrent(); const q = c.question; const els = [...document.querySelectorAll('.qcard .option')];
          if (q.type === 'tf' || !q.options || !q.options.length) return right ? 0 : 1;
          const want = String(q.options[q.answer]).trim(); const i = els.findIndex(e => e.textContent.includes(want)); return right ? i : els.findIndex((e, k) => k !== i); }""", right)
        opts = pg.locator(".qcard .option, .qcard .tf button, .qcard button.option")
        if opts.count() == 0: return cur
        if cur["type"] == "tf":
            want = pg.evaluate("() => { const q = document.querySelector('.runner').getCurrent().question; return q.answer === true || q.answer === 0 || q.answer === 'true' ? 'True' : 'False'; }")
            btn = pg.locator(".qcard button", has_text=want if right else ("False" if want == "True" else "True"))
            (btn.first if btn.count() else opts.first).click()
        else:
            opts.nth(idx if idx is not None and idx >= 0 else 0).click()
        pg.wait_for_timeout(160)
    return cur

name = test_name("finf")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"]); ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errors.append(str(e)))
        gate_create(pg, BASE, name); pg.wait_for_timeout(900)
        V3 = is_v3(pg)
        # ---- the hall: four campaigns, the two midterms say so
        cards = pg.locator(".course-card, .a-vex, .a-plaque")
        ids = [cards.nth(i).get_attribute("data-course") for i in range(cards.count())]
        check("the hall shows four campaigns", sorted(ids) == ["fin201", "fin201f", "mark201", "mark201f"], ids)
        titles = pg.evaluate("import('./app/courses/index.js').then(m => Object.fromEntries(m.COURSES.map(c => [c.id, c.title])))")
        check("the midterm courses say Midterm, the finals say Final", titles == {"mark201": "MARK 201 Midterm", "mark201f": "MARK 201 Final", "fin201": "FIN 201 Midterm", "fin201f": "FIN 201 Final"}, titles)
        body = pg.inner_text("body")
        check("the retitled names are on the banners", all(t.lower() in body.lower().replace("\n", " ") for t in ("MARK 201 Midterm", "FIN 201 Midterm", "FIN 201 Final")), body[:200])
        shot(pg, "ff1_hall")
        # ---- a little Midterm 2 history first, so there is a record to carry
        seeded = pg.evaluate("""async () => { const a = window.__app; await a.setCourse('fin201'); a.state.settings.briefings = false; a.state.settings.sound = false;
          const ch = a.content.chapters.find(c => c.chapter === 8); const cs = ch.concepts.slice(0, 5); let n = 0;
          for (const c of cs) { const qs = ch.questions.filter(q => q.concept === c.id && q.type !== 'gen').slice(0, 3); for (const q of qs) { a.answer(q, true, { combo: 0 }); n++; } }
          a.store.flush && a.store.flush(); return { n, concepts: cs.map(c => c.id), xp: a.xp(), midXp: a.state.xp }; }""")
        check("seeded a Midterm 2 record in the midterm course", seeded["n"] >= 10, seeded["n"])
        # ---- open the final through its banner (or card)
        pg.goto(BASE + ("#/atrium" if V3 else "#/"), wait_until="load"); pg.wait_for_timeout(1500)
        if V3:
            pg.wait_for_selector(".a-vex[data-course=fin201f]"); pg.locator(".a-vex[data-course=fin201f] .a-vex-cloth").click(force=True)
        else:
            pg.locator(".course-card[data-course=fin201f] button.btn.ch").click()
        pg.wait_for_function("window.__app && window.__app.course === 'fin201f' && window.__app.content", timeout=30000); pg.wait_for_timeout(2500)
        calm(pg)
        check("FIN 201 Final opens as its own course", pg.evaluate("window.__app.course") == "fin201f", pg.evaluate("location.hash"))
        check("the navigation names the Final Exam Simulation", "final exam simulation" in pg.inner_text("body").lower() or "final" in pg.inner_text("nav").lower())
        stats = pg.evaluate("""() => { const c = window.__app.content; const all = c.chapters.flatMap(ch => ch.questions);
          return { chapters: window.__app.pack.order, q: c.stats.questions, k: c.stats.concepts, bad: all.filter(q => !q.id.startsWith('fin201f-') || !q.concept.startsWith('fin201f-')).length,
            official: all.filter(q => q.source === 'official').length, tb: all.filter(q => typeof q.ref === 'string' && /^TB\\b/.test(q.ref)).length, gens: all.filter(q => q.type === 'gen').length,
            perCh: Object.fromEntries(c.chapters.map(ch => [ch.chapter, [ch.concepts.length, ch.questions.length]])) }; }""")
        check("the pack holds all sixteen chapters in campaign order, only its own ids", stats["chapters"] == ORDER and stats["bad"] == 0, stats["chapters"])
        check("every chapter has concepts and at least ten questions per concept", all(v[0] >= 8 and v[1] >= v[0] * 10 for v in stats["perCh"].values()), stats["perCh"])
        check("official practice questions, textbook problems and generators are all in", stats["official"] >= 40 and stats["tb"] >= 300 and stats["gens"] >= 250, {k: stats[k] for k in ("official", "tb", "gens", "q", "k")})
        same = pg.evaluate("""async () => { const mid = (await import('./app/courses/fin201/data.js')).CONTENT; const fin = window.__app.content; let diff = 0, n = 0;
          for (const ch of mid.chapters) { const f = fin.chapters.find(c => c.chapter === ch.chapter); const fq = new Map(f.questions.map(q => [q.id.replace('fin201f-', ''), q]));
            for (const q of ch.questions) { if (q.type === 'gen') continue; n++; const o = fq.get(q.id.replace('fin201-', '')); if (!o || o.stem !== q.stem || JSON.stringify(o.options) !== JSON.stringify(q.options) || JSON.stringify(o.answer) !== JSON.stringify(q.answer)) diff++; } }
          return { n, diff }; }""")
        check("chapters 8 to 13 are the midterm course's questions word for word", same["n"] > 1000 and same["diff"] == 0, same)
        shot(pg, "ff2_camp")
        # ---- camp: where the marks are
        pg.goto(BASE + "#/home", wait_until="load"); pg.wait_for_selector(".parts-row"); pg.wait_for_timeout(500)
        rows = pg.evaluate("[...document.querySelectorAll('.parts-row')].map(r => [r.querySelector('.parts-share b').textContent, r.querySelector('.parts-title b').textContent, r.classList.contains('best')])")
        check("camp shows the three parts with their share of the marks", [r[0] for r in rows] == ["60%", "20%", "20%"], rows)
        check("the final part is named as the place with most marks to gain", rows[0][2] is True and not rows[1][2] and not rows[2][2], rows)
        na = pg.evaluate("import('./app/views/common.js').then(m => m.nextAction(window.__app))")
        check("a fresh player is sent to the final part first (Chapter 24)", na["href"] == "#/campaign/24", na)
        # ---- carry the Midterm 2 record over, once
        info = pg.evaluate("import('./app/carry.js').then(m => m.carryInfo(window.__app))")
        check("the Midterm 2 record is offered", info and info["concepts"] == 5 and not info["done"], info)
        before = pg.evaluate("() => ({ xp: window.__app.xp(), course: window.__app.state.xp, coins: window.__app.profile.coins || 0, answered: window.__app.state.stats.answered })")
        pg.locator(".parts-carry button").click(); pg.wait_for_timeout(900)
        after = pg.evaluate("""(ids) => { const a = window.__app; const mine = ids.map(i => a.state.concepts[i.replace('fin201-', 'fin201f-')]);
          return { xp: a.xp(), course: a.state.xp, coins: a.profile.coins || 0, answered: a.state.stats.answered, have: mine.filter(Boolean).length,
            rekeyed: mine.every(c => c && c.a.every(r => String(r[1]).startsWith('fin201f-'))), flag: a.state.settings.carried || null, panel: document.querySelectorAll('.parts-carry').length }; }""", seeded["concepts"])
        check("the record arrives under the final's own ids", after["have"] == 5 and after["rekeyed"], after)
        check("carrying moves no XP, denarii or answer counts", after["xp"] == before["xp"] and after["course"] == before["course"] and after["coins"] == before["coins"] and after["answered"] == before["answered"], [before, after])
        again = pg.evaluate("import('./app/carry.js').then(m => { const i = m.carryInfo(window.__app); const n = m.carryOver(window.__app); return { left: i.concepts, n, done: i.done }; })")
        check("carrying is one time: a second run moves nothing", again["left"] == 0 and again["n"] == 0 and again["done"] and after["panel"] == 0, again)
        # ---- the map: sixteen provinces, three fronts open
        pg.goto(BASE + "#/campaign", wait_until="load"); pg.wait_for_timeout(2600); shot(pg, "ff3_map")
        fronts = pg.evaluate("import('./app/map.js').then(m => Object.fromEntries(window.__app.content.chapters.map(ch => [ch.chapter, m.provinceState(window.__app, ch)])))")
        open_ = sorted(int(k) for k, v in fronts.items() if v == "open")
        check("sixteen provinces; one front open per part (1, 8, 24)", len(fronts) == 16 and open_ == [1, 8, 24], open_)
        check("the map draws without the error screen", "something went wrong" not in pg.inner_text("body").lower())
        for n in (24, 16, 15, 1):
            pg.goto(BASE + f"#/campaign/{n}", wait_until="load"); pg.wait_for_timeout(1300)
            check(f"chapter {n} page renders", pg.locator("h1").count() >= 1 and "something went wrong" not in pg.inner_text("body").lower())
        shot(pg, "ff4_chapter")
        # ---- learn: cards and the vault
        pg.goto(BASE + "#/learn/14", wait_until="load"); pg.wait_for_timeout(700)
        check("lessons are one card per concept", pg.locator(".slide.card-slide").count() == 1)
        pg.goto(BASE + "#/learn/vault", wait_until="load"); pg.wait_for_timeout(900); shot(pg, "ff5_vault")
        vb = pg.inner_text("body").lower()
        check("the Formula Vault covers the final's formulas", "wacc" in vb and ("black" in vb or "binomial" in vb) and "something went wrong" not in vb)
        # ---- drill one part: only its chapters are served
        pg.goto(BASE + "#/drill/part/final", wait_until="load"); pg.wait_for_selector(".qcard, .intro-note", timeout=20000)
        seen = []; kinds = set()
        for i in range(14):
            pg.wait_for_selector(".qcard, .intro-note", timeout=15000)
            if pg.locator("text=Got it, quiz me").count(): pg.locator("text=Got it, quiz me").first.click(); pg.wait_for_selector(".qcard", timeout=15000)
            cur = answer_current(pg, right=(i % 4 != 3))
            if not cur: break
            seen.append(cur["ch"]); kinds.add("typed" if cur["type"] in ("numeric", "multistep") else "mc")
            pg.wait_for_timeout(200); pg.keyboard.press("Enter"); pg.wait_for_timeout(260)
            if i == 3: shot(pg, "ff6_part_drill")
        check("the part drill serves only the final part's chapters", len(seen) >= 12 and all(c in FINAL for c in seen), seen)
        check("it grades through the engine (answers recorded, XP earned)", pg.evaluate("window.__app.state.stats.answered") >= 12 and pg.evaluate("window.__app.state.xp") > 0, pg.evaluate("window.__app.state.stats.answered"))
        # ---- the banks
        pg.goto(BASE + "#/drill/bank/official", wait_until="load"); pg.wait_for_timeout(700); shot(pg, "ff7_bank")
        bank = pg.evaluate("import('./app/views/parts.js').then(m => ({ official: m.bankQuestions(window.__app, 'official').length, textbook: m.bankQuestions(window.__app, 'textbook').length, final25: m.bankQuestions(window.__app, 'official', new Set([25])).length }))")
        check("the bank lists the official questions by chapter", pg.locator(".list .li").count() >= 12 and bank["official"] == stats["official"] and bank["final25"] >= 3, bank)
        pg.goto(BASE + "#/drill/bank/official/25", wait_until="load"); pg.wait_for_selector(".qcard", timeout=15000)
        cur = answer_current(pg, True)
        check("an official question opens from the bank and is marked official", cur and cur["source"] == "official" and cur["ch"] == 25, cur)
        pg.goto(BASE + "#/drill/bank/textbook/14", wait_until="load"); pg.wait_for_selector(".qcard", timeout=15000)
        cur = answer_current(pg, True)
        check("a textbook problem opens from the bank", cur and cur["ref"].startswith("TB") and cur["ch"] == 14, cur)
        # ---- the paper: 36 questions, 20 / 20 / 60, about eleven typed
        pg.goto(BASE + "#/exam", wait_until="load"); pg.wait_for_timeout(600); shot(pg, "ff8_exam_cfg")
        eb = pg.inner_text("body").lower()
        check("exam setup offers the real paper: 36 questions, 2 hours", "36 q" in eb and "final exam simulation" in eb and "2 hours" in eb)
        papers = pg.evaluate("""async () => { const { buildExam } = await import('./app/engine.js'); const a = window.__app; const out = [];
          for (let k = 0; k < 6; k++) { const qs = buildExam(a.content, { questions: {}, concepts: {} }, { n: 36, format: a.pack.exam.format }); const by = {}; let typed = 0;
            for (const q of qs) { const ch = a.conceptOf(q.concept).chapter.chapter; by[ch] = (by[ch] || 0) + 1; if (q.type === 'numeric' || q.type === 'multistep') typed++; if (q.type === 'gen') by.gen = (by.gen || 0) + 1; }
            out.push({ n: qs.length, uniq: new Set(qs.map(q => q.id)).size, by, typed }); } return out; }""")
        def part(by, chs): return sum(v for k, v in by.items() if k != "gen" and int(k) in chs)
        ok = all(p_["n"] == 36 and p_["uniq"] == 36 and 20 <= part(p_["by"], FINAL) <= 23 and 6 <= part(p_["by"], MID2) <= 9 and 5 <= part(p_["by"], MID1) <= 9 and p_["typed"] == 11 and p_["by"].get("gen", 0) <= 9 for p_ in papers)
        check("a 36-question paper is 60% final part, 20% each midterm, with eleven typed boxes (generator questions among the other 25 add a few more)", ok, [(part(p_["by"], MID1), part(p_["by"], MID2), part(p_["by"], FINAL), p_["typed"], p_["by"].get("gen", 0)) for p_ in papers])
        pg.click("text=Give battle"); pg.wait_for_selector(".qcard", timeout=15000); pg.wait_for_timeout(400); shot(pg, "ff9_exam")
        check("the simulation starts clean (no wager, no feedback)", pg.locator(".qcard").count() == 1 and pg.locator(".wager, .feedback").count() == 0)
        # ---- phone width: the camp panel and a typed question fit
        pg.set_viewport_size({"width": 390, "height": 844})
        pg.goto(BASE + "#/home", wait_until="load"); pg.wait_for_selector(".parts-row"); pg.wait_for_timeout(600); shot(pg, "ff10_phone_camp")
        ov = pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
        check("phone width: the camp has no sideways scroll", not ov)
        pg.set_viewport_size({"width": 1280, "height": 900})
        # ---- cloud: its own row, and the midterm course keeps exactly what it had
        pg.goto(BASE + "#/dash", wait_until="load"); pg.wait_for_timeout(600)
        try: pg.evaluate("window.__app.syncer.flushNow()"); wait_saved(pg, 20000)
        except Exception as e: print("sync wait:", e)
        prof = cloud_profile(name); crows = cloud_courses(prof["id"]) if prof else []
        check("cloud has a course_progress row for fin201f", "fin201f" in sorted(r["course_id"] for r in crows), sorted(r["course_id"] for r in crows))
        mid = pg.evaluate("(() => { const s = window.__app.store.courseState('fin201'); return { concepts: Object.keys(s.concepts || {}).length, answered: s.stats.answered, xp: s.xp }; })()")
        check("study in the final did not touch the midterm course", mid["concepts"] == 5 and mid["answered"] == seeded["n"] and mid["xp"] == seeded["midXp"], mid)
        b.close()
finally:
    print(cleanup(name))  # always, even when a step above raised
bad = [e for e in errors if "favicon" not in e.lower()]
check("no console errors", not bad, bad[:5])
print(f"{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
