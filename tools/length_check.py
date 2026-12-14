#!/usr/bin/env python3
"""List multiple-choice questions whose correct option is a length giveaway (much longer than every distractor).

Usage: python tools/length_check.py NN [course] [ratio]   (default course mark201f, ratio 1.35)
"""
import glob, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nn = sys.argv[1]; course = sys.argv[2] if len(sys.argv) > 2 else "mark201f"; ratio = float(sys.argv[3]) if len(sys.argv) > 3 else 1.35
base = os.path.join(ROOT, "content", course, "parts") if course != "mark201" else os.path.join(ROOT, "content", "parts")
tot = longest = flagged = 0
for f in sorted(glob.glob(os.path.join(base, f"ch{nn}_q*.json"))):
    for q in json.load(open(f, encoding="utf-8")):
        if q.get("type") != "mc" or q.get("source") == "official":
            continue
        opts = [len(str(o)) for o in q["options"]]; a = opts[q["answer"]]; other = max(o for i, o in enumerate(opts) if i != q["answer"])
        tot += 1
        if a > other:
            longest += 1
        if a >= ratio * other and a - other >= 12:
            flagged += 1
            print(f"{q['id']} ({os.path.basename(f)}): correct {a} chars vs longest distractor {other}")
print(f"ch{nn}: {tot} generated mc; correct is the longest in {longest} ({longest*100//max(tot,1)}%); {flagged} clear giveaways (>= {ratio}x)")
