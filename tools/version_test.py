"""Client version gate (app/version.js), in a real browser with the app_meta answer replaced:
  1. min_client above this build  -> "A new version is ready", two automatic reloads at most, then a manual button
     (no reload loop while a deploy has not landed yet);
  2. min_client at or below it     -> no banner;
  3. app_meta unreachable          -> no banner, the gate still opens (offline never blocks play).
Creates no profile. Usage: python tools/version_test.py [base]"""
import json
import os
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8791/"
results = []
def check(name, ok, detail=""):
    results.append(ok); print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail) if detail else ""))

def session(browser, handler):
    # service workers are blocked so the page's own request reaches the route handler
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, service_workers="block")
    pg = ctx.new_page(); loads = []; errors = []
    pg.on("load", lambda: loads.append(1)); pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.route("**/rest/v1/app_meta*", handler)
    return ctx, pg, loads, errors

with sync_playwright() as p:
    b = p.chromium.launch(args=["--disable-gpu"])
    # 1. the server asks for a newer client than this build
    ctx, pg, loads, errors = session(b, lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps([{"value": 999}])))
    pg.goto(BASE, wait_until="load")
    pg.wait_for_selector(".update-banner", timeout=15000)
    check("banner says a new version is ready", "A new version is ready" in pg.locator(".update-banner").inner_text(), pg.locator(".update-banner").inner_text())
    pg.wait_for_selector(".update-banner button", timeout=30000)   # appears only after the automatic tries are used up
    n_at_button = len(loads)
    check("two automatic reloads, then it stops", n_at_button == 3, f"{n_at_button} page loads")
    pg.wait_for_timeout(5000)
    check("no reload loop afterwards", len(loads) == n_at_button, f"{len(loads)} page loads after 5 s more")
    check("manual button is offered", pg.locator(".update-banner button", has_text="Reload now").count() == 1)
    check("the gate is still usable underneath", pg.locator(".login input[type=text]").count() == 1)
    check("no page errors", not errors, errors[:3])
    ctx.close()
    # 2. this build is new enough
    ctx, pg, loads, errors = session(b, lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps([{"value": 1}])))
    pg.goto(BASE, wait_until="load"); pg.wait_for_selector(".login input[type=text]", timeout=15000); pg.wait_for_timeout(2500)
    check("current client: no banner, no reload", pg.locator(".update-banner").count() == 0 and len(loads) == 1, f"{len(loads)} loads")
    check("app exposes its version", isinstance(pg.evaluate("window.__app.version"), int) and pg.evaluate("window.__app.version") >= 3, pg.evaluate("window.__app.version"))
    ctx.close()
    # 3. the settings table cannot be reached
    ctx, pg, loads, errors = session(b, lambda r: r.abort())
    pg.goto(BASE, wait_until="load"); pg.wait_for_selector(".login input[type=text]", timeout=15000); pg.wait_for_timeout(2500)
    check("unreachable app_meta: no banner, gate opens", pg.locator(".update-banner").count() == 0 and len(loads) == 1 and not errors, (len(loads), errors[:2]))
    ctx.close()
    b.close()
print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
