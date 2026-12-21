#!/usr/bin/env python3
"""Independent solver for the FIN 201 FINAL pack. Run before every deploy.

Chapters 8 to 13 are the midterm course's content and generators, checked by tools/verify_fin201.py. This checks
what was written for the final:
1. Fixtures: Python primitives reproduce the professor's official practice answers (tools/verify_fin201f_part1.py and
   tools/verify_fin201f_part3.py each export FIXTURES()).
2. Generators: node tools/gen_dump.mjs N fin201f emits every one of the final's generators for N seeds; each is
   recomputed from its givens by a separately written Python solver (the SOLVERS of the two modules): answer and
   every step within tolerance, no error-library value equal to the right answer, stem and working present.
3. Static content: every numeric `check` expression in content/fin201f/parts is re-evaluated against its answer.
Usage: python tools/verify_fin201f.py [seeds=25]
"""
import glob
import importlib
import json
import math
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from validate_fin201 import evaluate, within  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:  # noqa: BLE001
    pass

fails = []
def fail(msg):
    fails.append(msg); print("FAIL", msg)

SOLVERS = {}
FIXTURES = []
for mod in ("verify_fin201f_part1", "verify_fin201f_part3"):
    try:
        m = importlib.import_module(mod)
    except ModuleNotFoundError:
        fail(f"{mod}.py is missing"); continue
    clash = set(SOLVERS) & set(m.SOLVERS)
    if clash: fail(f"{mod}: solver names already used: {sorted(clash)}")
    SOLVERS.update(m.SOLVERS)
    FIXTURES.append((mod, m.FIXTURES))


def fixtures():
    n = 0
    for mod, fn in FIXTURES:
        for label, got, want, tol in fn():
            n += 1
            if not (math.isfinite(got) and abs(got - want) <= tol + 1e-12): fail(f"fixture ({mod}) {label}: computed {got:.6f}, the paper says {want}")
    print(("PASS" if not fails else "FAIL"), f"fixtures: {n} official answers reproduced from first principles")


def generators(seeds):
    out = subprocess.run(["node", os.path.join(ROOT, "tools", "gen_dump.mjs"), str(seeds), "fin201f"], capture_output=True, text=True, encoding="utf-8", check=True).stdout
    dump = json.loads(out)
    total = 0
    for name in sorted(set(SOLVERS) - set(dump)): fail(f"solver {name} has no generator")
    for name, items in dump.items():
        if name not in SOLVERS:
            fail(f"generator {name} has no Python solver"); continue
        bad = 0
        for it in items:
            total += 1
            try:
                ans, steps = SOLVERS[name](it["givens"])
            except Exception as e:  # noqa: BLE001
                fail(f"{name} seed {it['seed']}: solver crashed: {e}"); bad += 1; continue
            if not math.isfinite(it["answer"]):
                fail(f"{name} seed {it['seed']}: non-finite answer"); bad += 1; continue
            if not within(ans, it["answer"], it["tolerance"]):
                fail(f"{name} seed {it['seed']}: JS answer {it['answer']} vs Python {ans:.6f}"); bad += 1
            if len(steps) != len(it["steps"]):
                fail(f"{name} seed {it['seed']}: {len(it['steps'])} JS steps vs {len(steps)} Python steps"); bad += 1
            else:
                for i, (s, js) in enumerate(zip(steps, it["steps"])):
                    if not within(s, js["value"], js.get("tolerance") or {"rel": 0.002, "abs": 0.01}):
                        fail(f"{name} seed {it['seed']}: step {i+1} '{js['label']}' JS {js['value']} vs Python {s:.6f}"); bad += 1
            for er in it["errors"]:
                lim = max((it["tolerance"] or {}).get("abs", 0) or 0, abs(it["answer"]) * ((it["tolerance"] or {}).get("rel", 0) or 0), abs(it["answer"]) * 0.004 + 0.005)
                if abs(er["value"] - it["answer"]) <= lim + 1e-9:
                    fail(f"{name} seed {it['seed']}: error '{er['id']}' value {er['value']} equals the answer"); bad += 1
            if not it["stem"] or len(it["stem"]) < 40 or it["solutionLines"] < 1 or it["keystrokes"] < 1:
                fail(f"{name} seed {it['seed']}: stem/solution/keystrokes missing"); bad += 1
        print(("PASS" if not bad else "FAIL"), f"generator {name}: {len(items)} seeds, concept {items[0]['concept']}")
    print(f"generators: {len(dump)} generators x {seeds} seeds = {total} questions recomputed")
    return dump


def concepts_exist(dump):
    """Every generator points at a concept that exists in the final's own chapters."""
    known = set()
    for f in glob.glob(os.path.join(ROOT, "content", "fin201f", "parts", "ch*_meta.json")):
        known |= {c["id"] for c in json.load(open(f, encoding="utf-8"))["concepts"]}
    bad = [f"{name} -> {items[0]['concept']}" for name, items in dump.items() if items and items[0]["concept"] not in known]
    for b in bad: fail(f"generator concept not in the final's chapters: {b}")
    print(("PASS" if not bad else "FAIL"), f"generator concepts: {len(dump)} generators over {len({items[0]['concept'] for items in dump.values() if items})} concepts")


def static_content():
    files = sorted(glob.glob(os.path.join(ROOT, "content", "fin201f", "parts", "ch*_q*.json")))
    n = 0; bad = 0
    for f in files:
        try:
            arr = json.load(open(f, encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            fail(f"{os.path.basename(f)}: invalid JSON ({e})"); continue
        for q in arr:
            if q.get("type") not in ("numeric", "multistep"): continue
            n += 1
            try:
                v = evaluate(q.get("check"))
                if not within(v, q["answer"], q.get("tolerance")): fail(f"{q['id']}: check {v:.6g} vs answer {q['answer']}"); bad += 1
                for i, s in enumerate(q.get("steps") or []):
                    sv = evaluate(s.get("check"))
                    if not within(sv, s["value"], s.get("tolerance") or {"rel": 0.002, "abs": 0.01}): fail(f"{q['id']} step {i+1}: {sv:.6g} vs {s['value']}"); bad += 1
                for er in q.get("errors") or []:
                    ev = evaluate(er.get("check"))
                    if not within(ev, er["value"], er.get("tolerance") or {"rel": 0.002, "abs": 0.01}): fail(f"{q['id']} error {er.get('id')}: {ev:.6g} vs {er['value']}"); bad += 1
            except Exception as e:  # noqa: BLE001
                fail(f"{q.get('id')}: {e}"); bad += 1
    print(("PASS" if not bad else "FAIL"), f"static numeric questions: {n} recomputed across {len(files)} files")


if __name__ == "__main__":
    seeds = int(sys.argv[1]) if len(sys.argv) > 1 else 25
    fixtures(); dump = generators(seeds); concepts_exist(dump); static_content()
    print(f"\n{'ALL CHECKS PASSED' if not fails else str(len(fails)) + ' FAILURE(S)'}")
    sys.exit(1 if fails else 0)
