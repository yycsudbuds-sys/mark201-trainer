#!/usr/bin/env python3
"""Bundle the FIN 201 FINAL course into app/courses/fin201f/data.js with every id prefixed "fin201f-".

The final is cumulative, so the bundle is two sources:
  content/fin201/ch08..ch13.json   the Midterm 2 chapters, reused exactly as they are (same text, new id prefix)
  content/fin201f/chNN.json        the ten chapters written for the final (Midterm 1 topics and the final part)

Usage: python tools/build_fin201f.py      (run tools/validate_fin201.py NN fin201f for each new chapter first;
                                           run tools/build.py afterwards so sw.js gets the new version)
"""
import glob
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import prefix_ids  # noqa: E402
from build_fin201 import prefix_formulas  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COURSE = "fin201f"
# part: 1 = Midterm 1 topics (about 20% of the paper), 2 = Midterm 2 topics (20%), 3 = the final part (60%)
CHAPTER_META = {
    1: {"color": "#8FAA5A", "short": "Corporate finance", "tag": "Firms, markets, statements", "province": "Britannia", "numeral": "I", "part": 1},
    5: {"color": "#D28C3C", "short": "Time value of money", "tag": "PV, FV, annuities, perpetuities", "province": "Germania", "numeral": "V", "part": 1},
    6: {"color": "#6FA0B8", "short": "Loans & rates", "tag": "Amortization, APR, EAR, inflation", "province": "Gallia", "numeral": "VI", "part": 1},
    7: {"color": "#C8683A", "short": "Bonds", "tag": "Price, yield, duration", "province": "Hispania", "numeral": "VII", "part": 1},
    8: {"color": "#2E6F8E", "short": "Stocks", "tag": "Value a share", "province": "Illyricum", "numeral": "VIII", "part": 2},
    9: {"color": "#8A2A1E", "short": "Decision rules", "tag": "NPV, IRR and friends", "province": "Pannonia", "numeral": "IX", "part": 2},
    10: {"color": "#B5623A", "short": "Cash flows", "tag": "What counts, CCA and salvage", "province": "Dacia", "numeral": "X", "part": 2},
    11: {"color": "#4F6A3F", "short": "Project analysis", "tag": "What-ifs and real options", "province": "Thracia", "numeral": "XI", "part": 2},
    12: {"color": "#7A4A1E", "short": "Risk & return", "tag": "σ, ρ and diversification", "province": "Cappadocia", "numeral": "XII", "part": 2},
    13: {"color": "#2F8F8A", "short": "CAPM", "tag": "β, the SML and the market line", "province": "Syria", "numeral": "XIII", "part": 2},
    14: {"color": "#4FA3A5", "short": "Cost of capital", "tag": "Components and WACC", "province": "Aegyptus", "numeral": "XIV", "part": 3},
    15: {"color": "#A98BC9", "short": "Raising capital", "tag": "IPOs, rights, covenants", "province": "Mauretania", "numeral": "XV", "part": 3},
    16: {"color": "#B5483A", "short": "Capital structure", "tag": "Leverage, M&M, tax shield", "province": "Africa", "numeral": "XVI", "part": 3},
    24: {"color": "#9A7B2E", "short": "Forwards & futures", "tag": "Hedge, speculate, arbitrage", "province": "Asia", "numeral": "XXIV", "part": 3},
    25: {"color": "#7B5EA7", "short": "Options", "tag": "Payoffs and the binomial model", "province": "Graecia", "numeral": "XXV", "part": 3},
    26: {"color": "#C9A227", "short": "Personal finance", "tag": "Debt, mortgages, biases", "province": "Italia", "numeral": "XXVI", "part": 3},
}
REUSED = (8, 9, 10, 11, 12, 13)


def main():
    files = [os.path.join(ROOT, "content", "fin201", f"ch{n:02d}.json") for n in REUSED]
    files += sorted(glob.glob(os.path.join(ROOT, "content", COURSE, "ch*.json")))
    chapters, seen = [], set()
    for f in files:
        if not os.path.exists(f):
            print(f"WARNING: missing {os.path.relpath(f, ROOT)}")
            continue
        with open(f, encoding="utf-8") as fh:
            ch = json.load(fh)
        if ch["chapter"] in seen:
            raise SystemExit(f"chapter {ch['chapter']} appears twice ({f})")
        seen.add(ch["chapter"])
        ch.update(CHAPTER_META.get(ch["chapter"], {"color": "#94A3B8", "short": f"Ch {ch['chapter']}", "tag": "", "part": 3}))
        chapters.append(prefix_formulas(prefix_ids(ch, COURSE), COURSE))
    chapters.sort(key=lambda c: c["chapter"])
    ids = [x["id"] for c in chapters for kind in ("concepts", "questions", "topics") for x in c[kind]]
    dup = {i for i in ids if ids.count(i) > 1} if len(ids) != len(set(ids)) else set()
    if dup:
        raise SystemExit(f"duplicate ids across chapters: {sorted(dup)[:8]}")
    total_q = sum(len(c["questions"]) for c in chapters)
    total_c = sum(len(c["concepts"]) for c in chapters)
    total_a = sum(len(c.get("activities", [])) for c in chapters)
    numeric = sum(1 for c in chapters for q in c["questions"] if q.get("type") in ("numeric", "multistep"))
    official = sum(1 for c in chapters for q in c["questions"] if q.get("source") == "official")
    payload = {"course": COURSE, "chapters": chapters, "stats": {"questions": total_q, "concepts": total_c, "activities": total_a, "numeric": numeric, "official": official}}
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    payload["version"] = hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    out = os.path.join(ROOT, "app", "courses", COURSE, "data.js")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write("// Generated by tools/build_fin201f.py — do not edit by hand. Ids are prefixed with the course id.\n")
        fh.write("export const CONTENT = ")
        fh.write(text)
        fh.write(";\n")
    print(f"Bundled {len(chapters)} chapters: {total_c} concepts, {total_q} questions ({numeric} numeric, {official} official), {total_a} activities -> app/courses/{COURSE}/data.js (v{payload['version']}, {len(text)//1024} KB)")


if __name__ == "__main__":
    main()
