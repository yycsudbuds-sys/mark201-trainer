"""Wallet, server side (V3 Phase 3): the real wallet_apply / wallet_sync functions, called with the public key the
way the page calls them, on a throwaway zztest profile that is deleted afterwards.
Covers: opening balance, idempotent keys, no negative balance, an all-or-nothing batch, a clamped wager, the
profiles.coins mirror, two devices with one stale (an old client writing coins back), read-only tables, and that
deleting the profile takes its ledger with it.   Usage: python tools/wallet_sql_test.py"""
import os
import sys
import uuid
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testlib import rest, test_name, cleanup

fails = 0
def ok(cond, name, extra=""):
    global fails
    print(("PASS " if cond else "FAIL ") + name + (f" — {extra}" if extra != "" else ""))
    if not cond: fails += 1

def rpc(fn, body): return rest(f"/rpc/{fn}", "POST", body)
def coins(pid): return rest(f"/profiles?id=eq.{pid}&select=coins")[1][0]["coins"]
def wallet(pid): return {r["currency"]: r for r in rest(f"/wallets?profile_id=eq.{pid}&select=*")[1]}

NAME = test_name("wallet"); pid = str(uuid.uuid4())
try:
    code, _ = rest("/profiles", "POST", {"id": pid, "username": NAME, "username_key": NAME.lower(), "total_xp": 0, "level": 1, "coins": 2017, "cosmetics": {}, "settings": {}})
    ok(code in (200, 201), "a test profile with 2,017 coins exists", code)

    code, r = rpc("wallet_sync", {"p_profile": pid})
    ok(code == 200 and r["balances"] == {"denarii": 2017, "laurels": 0} and r["credited"] == 0, "the wallet opens at profiles.coins", r)
    code, rows = rest(f"/ledger?profile_id=eq.{pid}&select=idem_key,delta,reason")
    ok(len(rows) == 1 and rows[0]["idem_key"] == f"open:{pid}" and rows[0]["delta"] == 2017, "one opening row, keyed open:<profile>", rows)

    earn = [{"currency": "denarii", "delta": 60, "reason": "answer", "ref": "x30", "idem_key": f"w:{pid}:devA:1"}, {"currency": "laurels", "delta": 1, "reason": "mastered", "ref": "c1", "idem_key": f"laurel:m:{pid}:c1"}]
    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": earn})
    ok(code == 200 and r["applied"] == 2 and r["balances"] == {"denarii": 2077, "laurels": 1}, "earnings are applied", r)
    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": earn})
    ok(code == 200 and r["applied"] == 0 and r["skipped"] == 2 and r["balances"]["denarii"] == 2077, "the same keys again change nothing", r)
    ok(coins(pid) == 2077, "profiles.coins mirrors the balance", coins(pid))

    buy = [{"currency": "denarii", "delta": -1000, "reason": "buy", "ref": "armour:musculata", "idem_key": f"buy:{pid}:armour:musculata"}]
    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": buy})
    ok(code == 200 and r["balances"]["denarii"] == 1077 and coins(pid) == 1077, "a purchase takes 1,000", r)
    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": buy})
    ok(code == 200 and r["applied"] == 0 and r["balances"]["denarii"] == 1077, "a double click is not charged twice", r)

    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": [{"currency": "denarii", "delta": -5000, "reason": "buy", "ref": "y", "idem_key": f"buy:{pid}:y"}]})
    ok(code >= 400 and "insufficient funds" in (r or {}).get("message", "") and wallet(pid)["denarii"]["balance"] == 1077, "a price above the purse is refused", (code, r))
    both = [{"currency": "denarii", "delta": -100, "reason": "buy", "ref": "z", "idem_key": f"buy:{pid}:z"}, {"currency": "laurels", "delta": -10, "reason": "buy", "ref": "z", "idem_key": f"buy:{pid}:z:laurels"}]
    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": both})
    w = wallet(pid)
    ok(code >= 400 and w["denarii"]["balance"] == 1077 and w["laurels"]["balance"] == 1, "a two-currency price is all or nothing (the denarii leg is rolled back)", (code, w["denarii"]["balance"], w["laurels"]["balance"]))
    code, rows = rest(f"/ledger?profile_id=eq.{pid}&idem_key=eq.buy:{pid}:z&select=id")
    ok(rows == [], "and leaves no ledger row behind", rows)

    # two devices, one stale: an old client still holds 2,017 and writes it back with Math.max
    rest(f"/profiles?id=eq.{pid}", "PATCH", {"coins": 2077})
    code, r = rpc("wallet_sync", {"p_profile": pid})
    ok(r["credited"] == 0 and r["balances"]["denarii"] == 1077 and coins(pid) == 1077, "a stale copy written back by an old client does not undo the purchase", r)
    rest(f"/profiles?id=eq.{pid}", "PATCH", {"coins": 2107})   # the old client then earns 30 on top of its stale 2,077
    code, r = rpc("wallet_sync", {"p_profile": pid})
    ok(r["credited"] == 30 and r["balances"]["denarii"] == 1107 and coins(pid) == 1107, "what the old client earned since is credited", r)
    code, r = rpc("wallet_sync", {"p_profile": pid})
    ok(r["credited"] == 0 and r["balances"]["denarii"] == 1107, "and only once", r)
    code, r = rpc("wallet_sync", {"p_profile": pid, "p_local_coins": 2000})
    ok(r["credited"] == 0 and r["balances"]["denarii"] == 1107, "a device's old, lower number changes nothing", r)

    code, r = rpc("wallet_apply", {"p_profile": pid, "p_entries": [{"currency": "denarii", "delta": -99999, "reason": "wager", "ref": None, "idem_key": f"w:{pid}:devA:2", "clamp": True}]})
    ok(code == 200 and r["balances"]["denarii"] == 0 and coins(pid) == 0, "a lost wager takes what is there and no more", r)
    code, rows = rest(f"/ledger?profile_id=eq.{pid}&select=delta,currency")
    ok(sum(x["delta"] for x in rows if x["currency"] == "denarii") == 0 and sum(x["delta"] for x in rows if x["currency"] == "laurels") == 1, "the ledger adds up to the balances", len(rows))

    # the public key cannot write the tables or reach the internal functions
    code, _ = rest("/ledger", "POST", {"profile_id": pid, "currency": "denarii", "delta": 999, "reason": "cheat", "idem_key": f"cheat:{pid}"})
    ok(code in (401, 403), "the public key cannot insert a ledger row", code)
    code, _ = rest(f"/wallets?profile_id=eq.{pid}&currency=eq.denarii", "PATCH", {"balance": 99999})
    ok(code in (401, 403) or wallet(pid)["denarii"]["balance"] == 0, "nor change a balance", code)
    code, _ = rest(f"/ledger?profile_id=eq.{pid}", "DELETE")
    ok(len(rest(f"/ledger?profile_id=eq.{pid}&select=id")[1]) == len(rows), "nor delete history", code)
    code, _ = rpc("imperium_wallet_open", {"p_profile": pid})
    ok(code in (401, 403, 404), "the internal functions are not in the public API", code)
    for bad, why in (([{"currency": "gems", "delta": 5, "idem_key": f"bad:{pid}:1"}], "an unknown currency"), ([{"currency": "denarii", "delta": 5}], "a missing key"), ("nope", "a non-array")):
        code, _ = rpc("wallet_apply", {"p_profile": pid, "p_entries": bad})
        ok(code >= 400, f"{why} is refused", code)
    code, r = rpc("wallet_apply", {"p_profile": str(uuid.uuid4()), "p_entries": []})
    ok(code >= 400 and "unknown profile" in (r or {}).get("message", ""), "an unknown profile is refused by name", (code, r))
finally:
    cleanup(NAME)
code, rows = rest(f"/ledger?profile_id=eq.{pid}&select=id")
ok(rows == [], "deleting the test profile takes its ledger with it", rows)
ok(rest(f"/wallets?profile_id=eq.{pid}&select=currency")[1] == [], "and its wallet")
print("wallet sql test passed" if not fails else f"wallet sql test FAILED ({fails})")
sys.exit(1 if fails else 0)
