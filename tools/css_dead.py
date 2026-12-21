"""Retire override-on-override CSS: find declarations that can never win, and (with --write) delete them.

A declaration D (property P) in a rule with selectors S1..Sn is DEAD when, for every Si, a LATER rule in the same
file and the same at-rule context (same @media / @supports chain) has a selector list containing exactly Si and
declares P with the same or higher importance. Same selector text means same specificity; same file means same
cascade layer and origin; later wins. So removing D cannot change what any element computes.

Deliberately kept (not treated as dead):
  * a declaration whose later override uses a value older browsers may reject (dvh, color-mix, oklch ...): the earlier
    one may be an intended fallback;
  * a repeat of the same property inside ONE rule (the classic fallback pattern);
  * anything inside @keyframes / @font-face / @property / @page;
  * custom properties (--x) are handled like any property (later same-selector definition wins).

Usage:
  python tools/css_dead.py app/css/modes.css            # report
  python tools/css_dead.py app/css/modes.css --write    # rewrite the file in place, removing dead declarations
                                                        # and any rule left with no declarations
  python tools/css_dead.py --check app/css/*.css        # exit 1 if any file has dead declarations (release gate)
  python tools/css_dead.py --chain a.css b.css c.css    # treat the files as ONE cascade in this order (sheets that
                                                        # are imported one after the other into the same layer)
"""
import io
import re
import sys

try:
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
except Exception:
    pass

MODERN = re.compile(r"\b\d*\.?\d+(dvh|svh|lvh|dvw|svw|lvw|cqw|cqh)\b|color-mix\(|oklch\(|oklab\(|\blch\(|\blab\(|light-dark\(|image-set\(|anchor\(|\bfit-content\(|env\(")
FRAGILE_SELECTOR = re.compile(r":has\(|::view-transition|:popover-open|:user-(in)?valid|@scope|:state\(")
SKIP_AT = ("@keyframes", "@-webkit-keyframes", "@font-face", "@property", "@page", "@counter-style", "@font-feature-values")


def scan(text):
    """Yield top-level structure as nested blocks: (prelude, pstart, body_start, body_end) using a tolerant scanner."""
    i, n = 0, len(text)
    out = []

    def skip_ws_comments(j):
        while j < n:
            if text[j].isspace():
                j += 1
            elif text.startswith("/*", j):
                k = text.find("*/", j + 2)
                j = n if k < 0 else k + 2
            else:
                break
        return j

    def read_until(j, stops):
        """Advance to the first char in `stops` at depth 0, skipping strings, comments, () and []."""
        depth = 0
        while j < n:
            c = text[j]
            if c in "\"'":
                q = c
                j += 1
                while j < n and text[j] != q:
                    j += 2 if text[j] == "\\" else 1
                j += 1
                continue
            if text.startswith("/*", j):
                k = text.find("*/", j + 2)
                j = n if k < 0 else k + 2
                continue
            if c in "([":
                depth += 1
            elif c in ")]":
                depth -= 1
            elif depth <= 0 and c in stops:
                return j
            j += 1
        return n

    def match_brace(j):
        """j is at '{'. Return index of the matching '}'."""
        depth = 0
        while j < n:
            c = text[j]
            if c in "\"'":
                q = c
                j += 1
                while j < n and text[j] != q:
                    j += 2 if text[j] == "\\" else 1
                j += 1
                continue
            if text.startswith("/*", j):
                k = text.find("*/", j + 2)
                j = n if k < 0 else k + 2
                continue
            if c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    return j
            j += 1
        return n - 1

    def block(lo, hi, ctx):
        j = lo
        while True:
            j = skip_ws_comments(j)
            if j >= hi:
                break
            k = read_until(j, "{;}")
            if k >= hi:
                break
            if text[k] == ";":          # an at-statement (@import, @layer a, b;)
                j = k + 1
                continue
            if text[k] == "}":
                j = k + 1
                continue
            prelude = text[j:k].strip()
            end = match_brace(k)
            if prelude.startswith("@"):
                if prelude.lower().startswith(SKIP_AT):
                    pass
                else:               # @media / @supports / @layer name { } / @container: recurse with the context
                    block(k + 1, end, ctx + (re.sub(r"\s+", " ", prelude),))
            else:
                out.append({"ctx": ctx, "prelude": prelude, "start": j, "open": k, "close": end})
            j = end + 1

    block(0, n, ())
    for r in out:
        r["selectors"] = split_selectors(r["prelude"])
        r["decls"] = declarations(text, r["open"] + 1, r["close"])
    return out


def split_selectors(prelude):
    parts, depth, cur = [], 0, []
    i = 0
    while i < len(prelude):
        c = prelude[i]
        if c in "\"'":
            q = c
            cur.append(c)
            i += 1
            while i < len(prelude) and prelude[i] != q:
                cur.append(prelude[i])
                i += 1
            if i < len(prelude):
                cur.append(prelude[i])
            i += 1
            continue
        if c in "([":
            depth += 1
        elif c in ")]":
            depth -= 1
        if c == "," and depth == 0:
            parts.append("".join(cur))
            cur = []
        else:
            cur.append(c)
        i += 1
    parts.append("".join(cur))
    norm = []
    for p in parts:
        p = re.sub(r"/\*.*?\*/", "", p, flags=re.S)
        p = re.sub(r"\s+", " ", p).strip()
        p = re.sub(r"\s*([>+~])\s*", r" \1 ", p)
        if p:
            norm.append(p)
    return norm


def declarations(text, lo, hi):
    """[(prop, value, important, start, end)] with end just past the ';' (or at hi)."""
    out = []
    j = lo
    while j < hi:
        while j < hi and (text[j].isspace() or text[j] == ";"):
            j += 1
        if j >= hi:
            break
        if text.startswith("/*", j):
            k = text.find("*/", j + 2)
            j = hi if k < 0 else k + 2
            continue
        # read one declaration up to ';' at depth 0
        k, depth = j, 0
        while k < hi:
            c = text[k]
            if c in "\"'":
                q = c
                k += 1
                while k < hi and text[k] != q:
                    k += 2 if text[k] == "\\" else 1
                k += 1
                continue
            if text.startswith("/*", k):
                e = text.find("*/", k + 2)
                k = hi if e < 0 else e + 2
                continue
            if c in "([":
                depth += 1
            elif c in ")]":
                depth -= 1
            elif c == ";" and depth <= 0:
                break
            elif c == "{":                 # nested rule (CSS nesting): give up on this rule's remainder
                return out
            k += 1
        seg = text[j:k]
        end = k + 1 if k < hi else hi
        if ":" in seg:
            prop, value = seg.split(":", 1)
            prop = prop.strip()
            value = re.sub(r"/\*.*?\*/", "", value, flags=re.S).strip()
            imp = bool(re.search(r"!\s*important\s*$", value, re.I))
            if re.fullmatch(r"-{0,2}[A-Za-z_][\w-]*", prop):
                out.append((prop if prop.startswith("--") else prop.lower(), value, imp, j, end))
        j = end
    return out


def find_dead(texts):
    """texts: one stylesheet, or several in cascade order (same layer, imported one after the other).
    Returns (rules_per_file, dead_per_file); dead entries are (rule index, prop, value, start, end)."""
    if isinstance(texts, str):
        texts = [texts]
    per_file = [scan(t) for t in texts]
    order = [(fi, ri) for fi, rules in enumerate(per_file) for ri in range(len(rules))]
    pos = {key: n for n, key in enumerate(order)}
    index = {}
    for (fi, ri) in order:
        r = per_file[fi][ri]
        fragile = bool(FRAGILE_SELECTOR.search(r["prelude"]))     # a browser that rejects the selector drops the rule
        for (prop, value, imp, s, e) in r["decls"]:
            for sel in r["selectors"]:
                index.setdefault((r["ctx"], sel, prop), []).append((pos[(fi, ri)], imp, value, fragile))
    dead = [[] for _ in texts]
    for (fi, ri) in order:
        r = per_file[fi][ri]
        here = pos[(fi, ri)]
        for (prop, value, imp, s, e) in r["decls"]:
            if not r["selectors"]:
                continue
            ok = True
            for sel in r["selectors"]:
                later = [x for x in index.get((r["ctx"], sel, prop), []) if x[0] > here and (x[1] or not imp)]
                solid = [x for x in later if not x[3] and (not MODERN.search(x[2]) or MODERN.search(value))]
                # a later override only counts when every browser keeps it: plain selector, plain value
                if not solid:
                    ok = False
                    break
            if ok:
                dead[fi].append((ri, prop, value, s, e))
    return per_file, dead


def line_of(text, pos):
    return text.count("\n", 0, pos) + 1


def rewrite(text, rules, dead):
    cuts = [(s, e) for (_, _, _, s, e) in dead]
    by_rule = {}
    for (ri, prop, value, s, e) in dead:
        by_rule.setdefault(ri, 0)
        by_rule[ri] += 1
    removed_rules = 0
    for ri, cnt in by_rule.items():
        r = rules[ri]
        if cnt == len(r["decls"]) and not re.search(r"\S", re.sub(r"/\*.*?\*/", "", "".join(text[a:b] for a, b in gaps(r))  , flags=re.S).replace(";", "")):
            cuts.append((r["start"], r["close"] + 1))
            removed_rules += 1
    cuts.sort()
    out, pos = [], 0
    for s, e in cuts:
        if s < pos:
            continue
        out.append(text[pos:s])
        pos = e
        if pos < len(text) and text[pos] == " " and out and out[-1].endswith(" "):   # no double spaces left behind
            pos += 1
    out.append(text[pos:])
    new = "".join(out)
    new = re.sub(r"\{[ \t]+\}", "{ }", new)
    new = re.sub(r"\n[ \t]*\n[ \t]*\n+", "\n\n", new)
    new = re.sub(r"^[ \t]+$", "", new, flags=re.M)
    return new, removed_rules


def gaps(r):
    """Text of a rule's body outside its declarations."""
    pos = r["open"] + 1
    for (_, _, _, s, e) in r["decls"]:
        yield (pos, s)
        pos = e
    yield (pos, r["close"])


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    write = "--write" in sys.argv
    check = "--check" in sys.argv
    verbose = "--list" in sys.argv
    chain = "--chain" in sys.argv      # the files are one cascade, in this order (same layer, imported in sequence)
    groups = [args] if chain else [[a] for a in args]
    total = 0
    for group in groups:
        texts = [open(p, encoding="utf-8").read() for p in group]
        for _pass in range(8):
            per_file, dead = find_dead(texts)
            n = sum(len(d) for d in dead)
            if _pass == 0:
                total += n
                for p, rules, d, t in zip(group, per_file, dead, texts):
                    print(f"{p}: {len(rules)} rules, {sum(len(r['decls']) for r in rules)} declarations, {len(d)} dead")
                    if verbose:
                        for (ri, prop, value, s, e) in d[:500]:
                            print(f"  line {line_of(t, s)}: {rules[ri]['prelude'][:60]} {{ {prop}: {value[:50]} }}")
            if not write or not n:
                break
            texts = [rewrite(t, rules, d)[0] if d else t for t, rules, d in zip(texts, per_file, dead)]
        if write and total:
            for p, t in zip(group, texts):
                rules = scan(t)
                open(p, "w", encoding="utf-8", newline="\n").write(t)
                print(f"  {p} rewritten: {len(rules)} rules, {sum(len(r['decls']) for r in rules)} declarations left")
    if check and total:
        print(f"css_dead: {total} declaration(s) can never win. Run: python tools/css_dead.py [--chain] <files> --write")
        sys.exit(1)
    if check:
        print("css_dead: no dead declarations")


if __name__ == "__main__":
    main()
