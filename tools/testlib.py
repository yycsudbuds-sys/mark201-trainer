"""Shared helpers for the Playwright tests: the profile gate, cloud REST access and cleanup of throwaway profiles.
Test profiles are always named "zztest ..." so the database policy lets the public key delete them again.

Cleanup has three layers, so a failed run never leaves a test row behind:
  1. every test deletes its own profile in a finally block (cleanup(NAME));
  2. every name handed out by test_name() is deleted again when the interpreter exits (atexit);
  3. tools/sweep_tests.py (run by tools/release.sh on exit) deletes anything named zztest% and fails if a row survives."""
import atexit
import json
import os
import random
import sys
import urllib.parse
import urllib.request

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_made = []  # every name handed out by test_name() in this process


def config():
    """(url, key) from app/config.js: the publishable key."""
    cfg = open(os.path.join(ROOT, "app", "config.js"), encoding="utf-8").read()
    url = cfg.split("SUPABASE_URL = '")[1].split("'")[0]
    return url, cfg.split("SUPABASE_KEY = '")[1].split("'")[0]


def key_headers(key):
    """Publishable keys (sb_publishable_...) travel in the apikey header only; legacy JWT keys also as a bearer."""
    h = {"apikey": key, "Content-Type": "application/json"}
    if not key.startswith("sb_"):
        h["Authorization"] = "Bearer " + key
    return h


def rest(path, method="GET", body=None, prefer="return=representation"):
    url, key = config()
    headers = dict(key_headers(key), Prefer=prefer)
    req = urllib.request.Request(url + "/rest/v1" + path, method=method, headers=headers, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            t = r.read().decode()
            return r.status, (json.loads(t) if t else None)
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode())
        except Exception:
            return e.code, None


def test_name(tag="t"):
    name = f"zztest {tag} {random.randint(1000, 9999)}"
    _made.append(name)
    return name


def key_of(name):
    return " ".join(name.split()).strip().lower()


def cloud_profile(name):
    code, rows = rest(f"/profiles?username_key=eq.{urllib.parse.quote(key_of(name))}&select=*")
    return rows[0] if code == 200 and rows else None


def cloud_courses(profile_id):
    code, rows = rest(f"/course_progress?profile_id=eq.{profile_id}&select=course_id,xp,readiness,mastered_count,total_concepts,updated_at")
    return rows if code == 200 else []


def cleanup(*names):
    """Delete the named test profiles (course rows cascade). Refuses any name outside the zztest namespace."""
    out = []
    for n in names:
        if not key_of(n).startswith("zztest"):
            out.append((n, "refused: not a test name", 0)); continue
        code, rows = rest(f"/profiles?username_key=eq.{urllib.parse.quote(key_of(n))}", method="DELETE")
        out.append((n, code, len(rows or []) if isinstance(rows, list) else rows))
    return out


def cleanup_made():
    """Delete every profile whose name this process generated with test_name()."""
    return cleanup(*_made)


def remaining_test_profiles():
    code, rows = rest("/profiles?username_key=like.zztest*&select=username")
    return [r["username"] for r in rows] if code == 200 and isinstance(rows, list) else None


def purge_all_test_profiles():
    code, rows = rest("/profiles?username_key=like.zztest*", method="DELETE")
    return code, (len(rows) if isinstance(rows, list) else rows)


@atexit.register
def _sweep_on_exit():
    # Second layer: runs after normal exit, sys.exit and uncaught exceptions. Quiet when the finally block already did it.
    try:
        left = [r for r in cleanup_made() if r[2]]
        if left:
            print("atexit cleanup removed:", left)
    except Exception:
        pass


# Selectors that hold in both looks (the shipped one, V3, and classic behind ?look=classic).
HALL = ".dash-hero, .a-hall"                      # the Forum (classic) or the Atrium (V3)
XP_SHOWN = ".xpbar, .v-hud-me, .a-account"        # wherever the signed-in player's XP is written


def is_v3(page):
    return page.evaluate("document.documentElement.dataset.look") == "v3"


def set_look(page, look):
    """Switch this test device to 'classic' or 'v3' (takes effect on the next load)."""
    page.evaluate("l => localStorage.setItem('imperium.flags.v1', JSON.stringify({ v3look: l === 'v3' }))", look)


def gate_create(page, base, name):
    """Create a fresh profile at the gate and land on the Forum."""
    page.goto(base, wait_until="load")
    page.wait_for_selector(".login input[type=text]", timeout=20000)
    page.fill(".login input[type=text]", name)
    page.click("text=Create profile")
    page.wait_for_selector(".dash-hero, .a-hall", timeout=30000)


def gate_enter(page, base, name):
    """Enter an existing profile at the gate (Enter key) and land on the Forum."""
    page.goto(base, wait_until="load")
    page.wait_for_selector(".login input[type=text]", timeout=20000)
    page.fill(".login input[type=text]", name)
    page.keyboard.press("Enter")
    page.wait_for_selector(".dash-hero, .a-hall", timeout=30000)


def to_camp(page, base):
    page.goto(base + "#/home", wait_until="load")
    page.wait_for_selector(".castra, .hq", timeout=20000)


def calm(page):
    page.evaluate("(() => { const s = window.__app.state; s.settings.briefings = false; s.settings.motion = false; window.__app.store.flush(); window.__app.applySettings(); })()")


def wait_saved(page, timeout_ms=15000):
    page.wait_for_function("() => window.__app.syncer && window.__app.syncer.status === 'saved' && !window.__app.syncer.hasDirty()", timeout=timeout_ms)
