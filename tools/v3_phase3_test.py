"""V3 Phase 3 checks: the ladder of thirty and its insignia, the Reform of the Ranks (once, idempotent), the wallet
(ledger, mirror, offline, a stale old client), the Mercatus (browse, buy, wear, refusals) and a promotion that pays.
One throwaway profile, three devices. Needs the local server (8791, or IMPERIUM_BASE).
  python tools/v3_phase3_test.py"""
import io, json, os, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import gate_create, gate_enter, cleanup, test_name, rest, cloud_profile

BASE = os.environ.get("IMPERIUM_BASE", "http://127.0.0.1:8791/")
NAME = test_name("p3"); results = []; errors = []
def check(label, ok, extra=""):
    results.append(bool(ok)); print(("  ok   " if ok else "  FAIL ") + label + (f"  [{extra}]" if extra and not ok else ""), flush=True)
FLAGS = lambda on: "localStorage.setItem('imperium.flags.v1', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('imperium.flags.v1') || '{}'), { ranks30: %s, wallet: %s, mercatus: %s })))" % ((("true",) if on else ("false",)) * 3)
BAL = "() => window.__app.wallet ? window.__app.wallet.wallet.balances() : null"
SETTLE = "async () => { const w = window.__app.wallet; await w.wallet.flush(); await w.sync(); await window.__app.syncer.flushNow(); return w.wallet.balances(); }"
OLD_WRITE = "async v => { const a = window.__app; a.profile.coins = v; a.profile.updatedAt = Date.now(); a.store.save(); a.store.flush(); for (let i = 0; i < 40; i++) { await a.syncer.flushNow(); if (!a.syncer.inflight && !a.store.dirty().profile) break; await new Promise(r => setTimeout(r, 150)); } }"
QUIET = "() => { const a = window.__app; if (a.state) { a.state.settings.sound = false; a.state.settings.briefings = false; a.store.save(); } }"
def noise(t): return "ERR_INTERNET_DISCONNECTED" in t or "Failed to load resource" in t or "Failed to fetch" in t
def page(ctx):
    pg = ctx.new_page(); pg.set_default_timeout(20000)
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" and not noise(m.text) else None); pg.on("pageerror", lambda e: errors.append("PAGE " + str(e)))
    return pg
def ledger(pid): return rest(f"/ledger?profile_id=eq.{pid}&select=currency,delta,reason,ref,idem_key&order=id")[1] or []
def total(rows, cur): return sum(r["delta"] for r in rows if r["currency"] == cur)

pid = None
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu"])
        A = b.new_context(viewport={"width": 1440, "height": 900}); pg = page(A)

        # ---- an old client (flags off) plays: old ladder, coins written straight to the profile row
        pg.goto(BASE + "favicon.svg"); pg.evaluate(FLAGS(False)); gate_create(pg, BASE, NAME); pg.wait_for_timeout(600)
        pg.evaluate("async () => { const a = window.__app; await a.openCourse('mark201', '#/home'); a.state.settings.sound = false; a.state.settings.briefings = false; a.state.xp = 4900; a.profile.coins = 99; a.store.save(); a.store.flush(); await a.syncer.flushNow(); }")
        row = cloud_profile(NAME); pid = row["id"]
        check("old client: old ladder in the row (level 6 of 11), coins written by the client", row["level"] == 6 and row["coins"] == 99 and row["total_xp"] == 4900, f"{row['level']} {row['coins']} {row['total_xp']}")
        check("old client: no wallet object, no ceremony", pg.evaluate("!window.__app.wallet") and pg.locator(".v-cer").count() == 0)

        # ---- the same device reloads into Phase 3: the Reform of the Ranks
        pg.evaluate(FLAGS(True)); pg.goto(BASE + "#/atrium", wait_until="load"); pg.reload(wait_until="load")
        pg.wait_for_selector(".v-cer .v-rf", timeout=20000); pg.wait_for_timeout(700)
        t = pg.locator(".v-cer").inner_text().lower()
        check("Reform: names the old rank and the new one", "centurio" in t and "6 of 11" in t and "optio" in t and "rank 8 of 30" in t, t[:200])
        check("Reform: says the XP is untouched and what the passed ranks pay", "4,900" in t and "untouched" in t and "875 denarii" in t and "5 laurels" in t, t[:300])
        check("Reform: the new rank is drawn as an insignia", pg.locator(".v-rf .v-rf-badge svg").count() == 1)
        check("Reform: the button has focus", pg.evaluate("document.activeElement && document.activeElement.classList.contains('v-cer-go')"))
        pg.mouse.click(8, 8); pg.wait_for_timeout(400)
        check("Reform: a stray click does not dismiss it", pg.locator(".v-cer .v-rf").count() == 1)
        pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
        check("Reform: Enter moves on", pg.locator(".v-cer").count() == 0)
        bal = pg.evaluate(SETTLE)
        check("Reform: the purse holds the old coins plus every passed rank (99 + 875), and 5 laurels", bal == {"denarii": 974, "laurels": 5}, str(bal))
        rows = ledger(pid)
        check("ledger: opening balance, seven ranks, one tier, nothing else", sorted(r["reason"] for r in rows) == ["opening balance"] + ["rank"] * 7 + ["tier"], str([r["reason"] for r in rows]))
        row = cloud_profile(NAME)
        check("server: profiles.coins mirrors the ledger; level is 8 of 30; XP unchanged", row["coins"] == 974 and row["level"] == 8 and row["total_xp"] == 4900, f"{row['coins']} {row['level']} {row['total_xp']}")
        check("the Reform is marked on the profile", pg.evaluate("!!(window.__app.profile.cosmetics.reform && window.__app.profile.cosmetics.reform.xp === 4900)"))

        # ---- idempotent: a reload shows nothing and pays nothing
        pg.reload(wait_until="load"); pg.wait_for_selector(".a-vex[data-status]"); pg.wait_for_timeout(3500)
        check("Reform: not shown twice", pg.locator(".v-cer").count() == 0)
        bal = pg.evaluate(SETTLE); check("Reform: not paid twice", bal == {"denarii": 974, "laurels": 5} and len(ledger(pid)) == len(rows), str(bal))

        # ---- rank as an insignia, both purses
        acct = pg.locator(".a-account")
        check("Atrium: the rank is an insignia with its name, not a pill", acct.locator(".insignia[data-rank='8'] svg").count() == 1 and "rank 8 of 30" in acct.inner_text().lower() and acct.locator(".v-tabula").count() == 0, acct.inner_text()[:160])
        check("Atrium: denarii and laurels", acct.locator("[data-vden] b").inner_text() == "974" and acct.locator("[data-vlaurel] b").inner_text() == "5")
        check("Atrium: the legionary is drawn by the shared renderer", acct.locator(".v-avatar svg").count() == 1)
        pg.evaluate("async () => { await window.__app.openCourse('mark201', '#/home'); }"); pg.wait_for_selector(".v-hud"); pg.wait_for_timeout(600)
        check("HUD: insignia beside the rank, laurels beside the denarii", pg.locator(".v-hud .insignia svg").count() >= 1 and pg.locator(".v-hud [data-vlaurel]").count() == 1 and pg.locator(".v-hud .v-avatar svg").count() == 1)
        pg.evaluate("location.hash = '#/progress'"); pg.wait_for_selector(".v-ladder")
        check("Progress: the ladder shows six tiers, thirty ranks, and where you stand", pg.locator(".v-ladder-tier").count() == 6 and pg.locator(".v-ladder-step").count() == 30 and pg.locator(".v-ladder-step[data-state='now']").inner_text().lower().startswith("optio"))

        # ---- a promotion pays
        pg.evaluate("() => { const a = window.__app; a.state.settings.briefings = true; a.state.xp = 5995; a.store.save(); const q = a.content.chapters[0].questions[0]; a.answer(q, true, { mode: 'drill', combo: 0 }); }")
        pg.wait_for_selector(".v-cer .v-cer-banner", timeout=8000); pg.wait_for_timeout(1700)
        t = pg.locator(".v-cer").inner_text().lower()
        check("promotion: the ceremony names rank 9 of 30 and what it pays", "signifer" in t and "rank 9 of 30" in t and "+225 denarii" in t and pg.locator(".v-cer-medal .insignia[data-rank='9']").count() == 1, t[:200])
        pg.keyboard.press("Enter"); pg.wait_for_timeout(1500); pg.evaluate(QUIET)
        bal = pg.evaluate(SETTLE)
        hon = [r for r in ledger(pid) if r["reason"] == "honour"]; held = pg.evaluate("() => [...window.__app.store.courses.values()].reduce((n, st) => n + Object.values(st.achievements || {}).filter(Boolean).length, 0)")
        check("promotion: 225 denarii arrive once", bal["denarii"] == 974 + 225 + 20 * len(hon) and sum(1 for r in ledger(pid) if r["idem_key"] == f"rank:{pid}:9") == 1, str(bal))
        check("honours: every honour held pays 20 denarii, once", len(hon) == held >= 1 and len({r["idem_key"] for r in hon}) == len(hon) and all(r["delta"] == 20 and r["currency"] == "denarii" for r in hon), f"{len(hon)} rows, {held} held")
        check("XP is never changed by the purse", pg.evaluate("window.__app.xp()") >= 5995 + 10 and cloud_profile(NAME)["total_xp"] == pg.evaluate("window.__app.xp()"))

        # ---- earning: fractions add up, the counters follow
        before = pg.evaluate(BAL)["denarii"]
        pg.evaluate("async () => { const m = await import('./app/cosmetic.js'); m.addDenarii(0.5, 'answer'); }")
        mid = pg.evaluate(BAL)["denarii"]
        pg.evaluate("async () => { const m = await import('./app/cosmetic.js'); m.addDenarii(0.5, 'answer'); m.addDenarii(2, 'answer'); }")
        after = pg.evaluate(BAL)["denarii"]
        check("earning: two quarter-pay halves make one whole coin", mid == before and after == before + 3, f"{before} {mid} {after}")
        check("earning: the HUD counter follows", pg.locator(".v-hud [data-vden] b").inner_text().replace(",", "") == str(after))
        bal = pg.evaluate(SETTLE); rows = ledger(pid)
        check("earning: the ledger agrees with the purse", total(rows, "denarii") == bal["denarii"] and total(rows, "laurels") == bal["laurels"], f"{total(rows, 'denarii')} vs {bal}")

        # ---- the Mercatus
        pg.evaluate("location.hash = '#/shop'"); pg.wait_for_selector(".v-place[data-place=shop] .mx"); pg.wait_for_timeout(700)
        check("Mercatus: the Quartermaster, twenty shelves, six goods of Market Day", pg.locator(".v-place .v-cast").count() == 1 and pg.locator(".mx-chips [data-slot]").count() == 20 and pg.locator(".mx-row .mx-item").count() == 6, f"{pg.locator('.mx-chips [data-slot]').count()} {pg.locator('.mx-row .mx-item').count()}")
        check("Mercatus: every good on show has a picture", pg.evaluate("() => [...document.querySelectorAll('.mx-item')].every(b => b.querySelector('.mx-thumb svg'))") and pg.locator(".mx-stage svg").count() >= 1)
        shelves = pg.evaluate("""async () => { const out = []; for (const c of [...document.querySelectorAll('.mx-chips [data-slot]')].map(x => x.dataset.slot)) { document.querySelector(`.mx-chips [data-slot="${c}"]`).click(); await new Promise(r => setTimeout(r, 30)); const items = [...document.querySelectorAll('.mx-grid .mx-item')]; out.push([c, items.length, items.every(b => b.querySelector('.mx-thumb svg'))]); } return out; }""")
        check("Mercatus: all twenty shelves open, each with goods and pictures (at least 120 in all)", len(shelves) == 20 and all(n >= 3 and ok for _, n, ok in shelves) and sum(n for _, n, _ in shelves) >= 120, str(shelves))
        pg.locator(".mx-chips [data-slot='helmet']").click(); pg.wait_for_timeout(200)
        item = pg.evaluate("() => { const b = document.querySelector('.mx-grid .mx-item[data-state=\"sale\"][data-rarity=\"common\"]'); b.click(); return b.dataset.item; }"); pg.wait_for_timeout(300)
        price = pg.evaluate("async id => { const m = await import('./app/market.js'); const s = await import('./app/store.js'); return m.priceOf(m.item(id), s.dayKey(Date.now())).denarii; }", item)
        check("Mercatus: picking a good puts it on the stand with a price", pg.locator(f".mx-detail[data-detail='{item}'] [data-act='buy']").count() == 1 and 100 <= price <= 250, f"{item} {price}")
        had = pg.evaluate(BAL)["denarii"]
        pg.locator(".mx-detail [data-act='buy']").click(); pg.wait_for_selector(".mx-veil", timeout=15000)
        now = pg.evaluate(BAL)["denarii"]
        check("buy: the purchase moment opens and the price leaves the purse", now == had - price and "yours" in pg.locator(".mx-veil").inner_text().lower(), f"{had} - {price} != {now}")
        check("buy: the item is owned", pg.evaluate("id => window.__app.profile.cosmetics.owned.includes(id)", item))
        pg.locator(".mx-veil .v-btn.primary").click(); pg.wait_for_timeout(400)
        slot, key = item.split(":")
        check("wear: the item is equipped and the shelf says so", pg.evaluate("([s, k]) => window.__app.profile.cosmetics.equipped[s] === k", [slot, key]) and pg.locator(f".mx-item[data-item='{item}'][data-state='equipped']").count() == 1)
        pg.evaluate(SETTLE); rows = ledger(pid); buys = [r for r in rows if r["reason"] == "buy"]
        check("buy: one ledger row for the item, the server's coins match", len(buys) == 1 and buys[0]["ref"] == item and buys[0]["delta"] == -price and cloud_profile(NAME)["coins"] == now, str(buys))
        # refusals
        pg.evaluate("() => document.querySelector('.mx-grid .mx-item[data-rarity=\"legendary\"][data-state=\"sale\"]').click()"); pg.wait_for_timeout(250)
        short = pg.locator(".mx-detail .mx-short").inner_text().lower(); pg.locator(".mx-detail [data-act='buy']").click(); pg.wait_for_timeout(700)
        check("refusal: a legendary good the purse cannot pay for is not sold", "short" in short and pg.locator(".mx-veil").count() == 0 and pg.evaluate(BAL)["denarii"] == now, short)
        pg.locator(".mx-chips [data-slot='title']").click(); pg.wait_for_timeout(200)
        locked = pg.evaluate("() => { const b = document.querySelector('.mx-grid .mx-item[data-state=\"locked\"]'); if (!b) return null; b.click(); return b.dataset.item; }"); pg.wait_for_timeout(250)
        check("earned goods: not for sale, and they say how they are earned", locked is not None and pg.locator(".mx-detail [data-act='buy']").count() == 0 and "not for sale" in pg.locator(".mx-detail .mx-how").inner_text().lower(), str(locked))
        # offline: spending needs a connection, earning does not
        A.set_offline(True)
        pg.evaluate("() => { const b = [...document.querySelectorAll('.mx-grid .mx-item[data-state=\"sale\"][data-rarity=\"common\"]')][0]; b.click(); }"); pg.wait_for_timeout(250)
        pg.locator(".mx-detail [data-act='buy']").click(); pg.wait_for_timeout(1500)
        check("offline: nothing is sold and nothing is charged", pg.locator(".mx-veil").count() == 0 and pg.evaluate(BAL)["denarii"] == now and len(pg.evaluate("window.__app.profile.cosmetics.owned")) == pg.evaluate("window.__app.profile.cosmetics.owned.length"))
        pg.evaluate("async () => { const m = await import('./app/cosmetic.js'); m.addDenarii(4, 'answer'); }")
        check("offline: an earning is kept on the device", pg.evaluate(BAL)["denarii"] == now + 4)
        A.set_offline(False); pg.wait_for_timeout(600); bal = pg.evaluate(SETTLE); rows = ledger(pid)
        check("back online: the earning reaches the ledger once", bal["denarii"] == now + 4 and total(rows, "denarii") == now + 4, f"{bal} {total(rows, 'denarii')}")

        # ---- a second device that is still an old client raises profiles.coins: credited once
        B = b.new_context(viewport={"width": 1280, "height": 800}); B.add_init_script(FLAGS(False)); pb = page(B)
        gate_enter(pb, BASE, NAME); pb.wait_for_timeout(1200)
        seen = pb.evaluate("window.__app.profile.coins")
        # (a) it writes back a stale copy from before the purchase: that must not refund the purchase
        pb.evaluate(OLD_WRITE, had)
        check("stale old client: sees the mirrored coins and can still write its own stale total", seen == now + 4 and cloud_profile(NAME)["coins"] == had, f"{seen} {cloud_profile(NAME)['coins']}")
        bal = pg.evaluate(SETTLE)
        check("stale old client: a stale total written back does not undo the purchase", bal["denarii"] == now + 4 and cloud_profile(NAME)["coins"] == now + 4, f"{bal} {cloud_profile(NAME)['coins']}")
        # (b) it then earns 30 on top of its stale total: that is new money, credited once
        pb.evaluate(OLD_WRITE, had + 30)
        bal = pg.evaluate(SETTLE)
        check("stale old client: what it earned since is credited to the wallet", bal["denarii"] == now + 34, str(bal))
        bal = pg.evaluate(SETTLE); rows = ledger(pid)
        check("stale old client: credited once, and the ledger still agrees", bal["denarii"] == now + 34 and total(rows, "denarii") == now + 34, f"{bal} {total(rows, 'denarii')}")
        B.close()

        # ---- a third device, new client: same purse, no second Reform, nothing paid twice
        n_rows = len(ledger(pid))
        C = b.new_context(viewport={"width": 390, "height": 844}, has_touch=True); C.add_init_script(FLAGS(True)); pc = page(C)
        gate_enter(pc, BASE, NAME); pc.wait_for_timeout(4000)
        check("another device: no second Reform", pc.locator(".v-cer").count() == 0)
        bc = pc.evaluate(SETTLE)
        check("another device: the same purse, and no rank is paid twice", bc == bal and len(ledger(pid)) == n_rows, f"{bc} vs {bal}; {len(ledger(pid))} vs {n_rows}")
        check("another device: the bought item came with the profile", pc.evaluate("id => window.__app.profile.cosmetics.owned.includes(id)", item))
        pc.evaluate("location.hash = '#/shop'"); pc.wait_for_selector(".v-place[data-place=shop] .mx"); pc.wait_for_timeout(700)
        check("phone: the Mercatus does not scroll sideways", pc.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), str(pc.evaluate("document.documentElement.scrollWidth")))
        check("phone: every good is a target of at least 44 px", pc.evaluate("() => [...document.querySelectorAll('.mx-item, .mx-chips [data-slot]')].every(b => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; })"))
        tight = pc.evaluate("""async () => { const r = await import('./app/ranks.js'); const m = await import('./app/ceremony.js'); const bad = [];
          for (let n = 2; n <= 31; n++) { const lv = r.rankForXp(n <= 30 ? r.RANKS[n - 1].xp : r.RANKS[29].xp + 100000); m.rankUp(window.__app, lv); await new Promise(z => setTimeout(z, 140));
            const t = document.querySelector('.v-cer-title'), bn = document.querySelector('.v-cer-banner'); if (!t || t.scrollWidth > t.clientWidth + 1 || bn.scrollWidth > bn.clientWidth + 1 || t.offsetWidth > bn.clientWidth) bad.push(lv.title);
            const go = document.querySelector('.v-cer-go'); if (go) go.click(); await new Promise(z => setTimeout(z, 420)); document.querySelectorAll('.v-cer').forEach(e => e.remove()); }
          return bad; }""")
        check("phone: every rank name fits the promotion cloth, Triumphs included", tight == [], str(tight))
        # the fullest Reform there can be (every kind of reward, the old-ladder note) on a phone and on a small phone
        FULL = """async () => { const r = await import('./app/ranks.js'); const m = await import('./app/reform.js'); document.querySelectorAll('.v-cer').forEach(e => e.remove());
          m.reformCeremony(window.__app, { xp: 480000, old: r.oldLevelForXp(480000), now: r.rankForXp(480000), steps: new Array(29).fill(0), denarii: 11600, tierLaurels: 25, honours: { count: 88, denarii: 1760 }, proofLaurels: { mastered: 640, chapter: 96, simulation: 45 }, laurels: 806, oldTop: true });
          await new Promise(z => setTimeout(z, 900)); const go = document.querySelector('.v-cer-go'), box = document.querySelector('.v-cer-in'); const g = go.getBoundingClientRect();
          const out = { rows: document.querySelectorAll('.v-rf-pay li').length, inView: g.top >= 0 && g.bottom <= innerHeight + 1 && g.left >= 0 && g.right <= innerWidth + 1, scrolls: box.scrollHeight <= box.clientHeight + 1 || getComputedStyle(box).overflowY === 'auto', wide: document.documentElement.scrollWidth <= innerWidth + 1, focus: document.activeElement === go };
          go.click(); await new Promise(z => setTimeout(z, 500)); document.querySelectorAll('.v-cer').forEach(e => e.remove()); return out; }"""
        full = pc.evaluate(FULL); pc.set_viewport_size({"width": 320, "height": 568}); pc.wait_for_timeout(300); small = pc.evaluate(FULL); pc.set_viewport_size({"width": 390, "height": 844}); pc.wait_for_timeout(300)
        check("phone: the fullest Reform keeps its button on screen and scrolls the rest (390 and 320 wide)", all(x["rows"] == 6 and x["inView"] and x["scrolls"] and x["wide"] and x["focus"] for x in (full, small)), f"{full} {small}")
        pc.evaluate("location.hash = '#/atrium'"); pc.wait_for_selector(".a-account .a-rankbadge", timeout=15000); pc.wait_for_timeout(700)
        fit = pc.evaluate("""() => { const box = document.querySelector('.a-account').getBoundingClientRect(); const out = {}; for (const s of ['.a-name', '.a-rank', '.a-rankbadge', '.a-who .v-groove', '.a-purse']) { const r = document.querySelector(s).getBoundingClientRect(); out[s] = r.left >= box.left - 1 && r.right <= box.right + 1; } out.page = document.documentElement.scrollWidth <= innerWidth + 1; return out; }""")
        check("phone: the Atrium header holds the rank line, the bar and the four counters inside the card", all(fit.values()), str(fit))
        C.close()

        # ---- the classic look keeps the old shop card as a wardrobe: it wears what is owned and sells nothing
        D = b.new_context(viewport={"width": 1280, "height": 900}); pd = page(D)
        pd.goto(BASE + "favicon.svg"); pd.evaluate(FLAGS(True)); pd.goto(BASE + "?look=classic", wait_until="load"); gate_enter(pd, BASE, NAME); pd.wait_for_timeout(1500)
        pd.evaluate("async () => { await window.__app.openCourse('mark201', '#/settings'); }"); pd.wait_for_selector(".shop .shop-item:not(.owned)", timeout=20000); pd.wait_for_timeout(1200)
        was = pd.evaluate("() => ({ look: document.documentElement.dataset.look, den: window.__app.wallet.wallet.balance('denarii'), owned: (window.__app.profile.cosmetics.owned || []).length })")
        pd.locator(".shop .shop-item:not(.owned)").first.click(); pd.wait_for_timeout(900)
        now_ = pd.evaluate("() => ({ den: window.__app.wallet.wallet.balance('denarii'), owned: (window.__app.profile.cosmetics.owned || []).length, toast: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' ') })")
        check("classic look: the old shop sells nothing under the wallet and points to the Mercatus", was["look"] == "classic" and now_["den"] == was["den"] and now_["owned"] == was["owned"] and "mercatus" in now_["toast"].lower(), f"{was} {now_}")
        D.close()

        check("no console or page errors", not errors, " | ".join(errors[:4]))
        A.close(); b.close()
finally:
    print("cleanup:", cleanup(NAME))
    if pid:
        left = ledger(pid); check("cleanup: the ledger rows went with the test profile", left == [], str(left)[:120])
print(f"{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) and results else 1)
