"""Strataweft v1. No file operations or third party dependencies."""
from collections import defaultdict, deque
import re
import contents
import setting
import planning
import layouts

GROUPS = {
    "eras": "name start end",
    "cultures": "name start end motive",
    "places": "name terrain x y",
    "events": "name year cause effects",
    "sites": "name place era year use trace",
    "flags": "name kind",
    "zones": "name site state z purpose layout landmark rest secret return_reason",
    "routes": "name src dst kind why cue",
    "links": "name src dst kind evidence",
}
EXTRA = {
    "events": "actors after",
    "sites": "builder events",
    "zones": "gives",
    "routes": "needs blocks sets clears both",
}
ROLES = {
    "events": {"actors":"cultures", "after":"events"},
    "sites": {"place":"places", "era":"eras", "builder":"cultures", "events":"events"},
    "zones": {"site":"sites", "gives":"flags"},
    "routes": {"src":"zones", "dst":"zones",
               **dict.fromkeys(("needs","blocks","sets","clears"), "flags")},
    "links": {"src":"sites", "dst":"sites"},
}
PLURAL = set("actors after events gives needs blocks sets clears".split())
ROOT = "version language title premise myth laws movement start goal required initial decisions open next".split()
LISTS = set("required initial decisions open".split())
ID = re.compile(r"[a-z][a-z0-9_-]{0,63}")
INTS = set("year x y z start end".split())


def blank(title, lang):
    return {**dict.fromkeys(ROOT, ""), "version":1, "title":title, "language":lang,
            **{k:[] for k in LISTS}, **{k:{} for k in GROUPS}}


def strings(v):
    return isinstance(v, list) and all(isinstance(x, str) and x.strip() for x in v)


def structure(w):
    if not isinstance(w, dict):
        return ["world: expected object"]
    issues = []
    for key in sorted(set(w) - set(ROOT) - set(GROUPS) - set(contents.GROUPS) - {"heritage","planning"}):
        issues.append(f"unknown field {key}")
    for k in ROOT:
        v = w.get(k)
        ok = strings(v) if k in LISTS else isinstance(v, str) and v.strip()
        if k == "version":
            ok = type(v) is int and v == 1
        if k == "language":
            ok = v in ("ru", "en")
        if not ok:
            issues.append(f"missing/invalid {k}")
    for g, fields in GROUPS.items():
        if not isinstance(w.get(g), dict):
            issues.append(f"{g}: expected object")
            continue
        required = set(fields.split())
        for i, obj in w[g].items():
            at = f"{g}.{i}"
            if (not ID.fullmatch(i) or re.fullmatch("aux|con|prn|nul|com[1-9]|lpt[1-9]",i)
                    or not isinstance(obj, dict)):
                issues.append(f"{at}: invalid id or record")
                continue
            extended = {"contents","review","infrastructure"} if g=="zones" else set()
            if g in ("sites", "zones"):
                extended.add("setting")
            for k in sorted(set(obj) - required - set(EXTRA.get(g, "").split()) - extended):
                issues.append(f"{at}: unknown field {k}")
            for k in sorted((required | set(obj)) - extended):
                v = obj.get(k)
                ok = isinstance(v, str) and v.strip()
                if k in PLURAL:
                    ok = strings(v) and len(set(v)) == len(v)
                if k in INTS:
                    ok = type(v) is int and abs(v) <= 10**9
                if k == "both":
                    ok = type(v) is bool
                if not ok:
                    issues.append(f"{at}.{k}: missing or invalid")
    return issues or contents.shape(w,ID)


def references(w):
    """Yield every typed dependency as (owner, target, field)."""
    yield from contents.references(w)
    for g, roles in ROLES.items():
        for i, obj in w[g].items():
            for key, target in roles.items():
                if key in obj:
                    for val in obj[key] if key in PLURAL else [obj[key]]:
                        yield f"{g}.{i}", f"{target}.{val}", key
    for k in ("start", "goal", "required", "initial"):
        for val in w[k] if k in LISTS else [w[k]]:
            yield k, ("flags." if k == "initial" else "zones.") + val, k


def check(w):
    issues = structure(w)
    if issues:
        return issues
    for src, ref, key in references(w):
        group, _, target = ref.partition(".")
        if target not in w[group]:
            issues.append(f"{src} ({key}) -> missing {ref}")
    if issues:
        return issues
    if not w["events"]:
        issues.append("events: explain at least one change")
    for g in ("cultures", "eras"):
        for i, v in w[g].items():
            if v["start"] > v["end"]:
                issues.append(f"{g}.{i}: inverted dates")
    for i, v in w["events"].items():
        for actor in v.get("actors", []):
            if not alive(w["cultures"][actor], v["year"]):
                issues.append(f"events.{i}: {actor} inactive")
        for earlier in v.get("after", []):
            if w["events"][earlier]["year"] >= v["year"]:
                issues.append(f"events.{i}: must follow {earlier}")
    for i, v in w["sites"].items():
        if not alive(w["eras"][v["era"]], v["year"]):
            issues.append(f"sites.{i}: outside era")
        if "builder" in v and not alive(w["cultures"][v["builder"]], v["year"]):
            issues.append(f"sites.{i}: builder {v['builder']} inactive")
        for e in v.get("events", []):
            if w["events"][e]["year"] > v["year"]:
                issues.append(f"sites.{i}: future cause {e}")
    for i, r in w["routes"].items():
        for a, b in (("needs","blocks"), ("sets","clears")):
            if set(r.get(a, [])) & set(r.get(b, [])):
                issues.append(f"routes.{i}: conflicting {a}/{b}")
    issues.extend(contents.consistency(w))
    issues.extend(setting.check(w))
    if not issues:
        issues.extend(planning.check(w))
    return issues


def alive(record, year):
    return record["start"] <= year <= record["end"]


def analyze(w, limit=100000):
    errors = check(w)
    out = dict(errors=errors, warnings=[], states=0, path=[], traps=0, witness=[], unused=[])
    if errors:
        return out
    if setting.enabled(w):
        out["settings"] = setting.statistics(w)
    adj = defaultdict(list)
    for i, r in w["routes"].items():
        for src, dst in [(r["src"], r["dst"])] + ([(r["dst"], r["src"])] if r.get("both") else []):
            adj[src].append((i, dst, *(frozenset(r.get(k, [])) for k in ("needs","blocks","sets","clears"))))
    required = frozenset(w["required"])

    def enter(z, flags, visited):
        return (z, flags.union(w["zones"][z].get("gives", [])), visited | (required & {z}))

    first = enter(w["start"], frozenset(w["initial"]), frozenset())
    queue, prev, parents = deque([first]), {first:None}, defaultdict(list)
    wins, used, seen = [], set(), set()
    stocked,edges = contents.enabled(w),defaultdict(list)

    def trace(state):
        result = []
        while prev[state]:
            state, rid, dest = prev[state]
            result.append(f"{rid} -> {dest}")
        return [w["start"]] + result[::-1]

    while queue:
        cur = queue.popleft()
        z, flags, visited = cur
        seen.add(z)
        if z == w["goal"] and required == visited:
            wins.append(cur)
            continue
        for i, dst, needs, blocks, sets, clears in adj[z]:
            if needs <= flags and not flags & blocks:
                nxt = enter(dst, (flags - clears) | sets, visited)
                used.add(i)
                parents[nxt].append(cur)
                if stocked or "planning" in w:
                    edges[cur].append((i,nxt))
                if nxt not in prev:
                    if len(prev) >= limit:
                        errors.append(f"INCOMPLETE: state limit {limit}")
                        out["states"] = len(prev)
                        return out
                    prev[nxt] = (cur, i, dst)
                    queue.append(nxt)
    out["states"] = len(prev)
    if wins:
        out["path"] = trace(wins[0])
    else:
        errors.append("NO_FINISH: no single run reaches goal with required visits")
    for i in sorted(set(w["zones"]) - seen):
        blocking = [rid + " needs " + ",".join(r.get("needs", []))
                    for rid, r in w["routes"].items()
                    if r["dst"] == i or (r.get("both") and r["src"] == i)]
        msg = f"UNREACHABLE {i} " + " / ".join(blocking)
        (errors if i in required or i == w["goal"] else out["warnings"]).append(msg)
    out["unused"] = sorted(set(w["routes"]) - used)
    out["warnings"].extend(f"UNUSED {r}" for r in out["unused"])
    good, queue = set(wins), deque(wins)
    while queue:
        for parent in parents[queue.popleft()]:
            if parent not in good:
                good.add(parent)
                queue.append(parent)
    if wins and len(good) < len(prev):
        bad = next(s for s in prev if s not in good)
        out["traps"] = len(prev) - len(good)
        out["witness"] = trace(bad)
        errors.append(f"TRAP: {bad[0]} flags={sorted(bad[1])} cannot finish")
    if stocked and wins:
        issues,out["contents"] = contents.audit(w,first,edges,good,limit)
        errors.extend(issues)
    if "planning" in w and not errors:
        issues,out["planning"] = layouts.audit(w,first,edges,limit)
        errors.extend(issues)
    return out


def impact(w, changed, previous=None):
    back = defaultdict(set)
    for data in (w, previous):
        if data:
            for owner, ref, _ in references(data):
                back[ref].add(owner)
            for owner, ref in setting.dependencies(data):
                back[ref].add(owner)
            for owner, ref in planning.dependencies(data):
                back[ref].add(owner)
    found, queue = set(changed), deque(changed)
    while queue:
        for owner in back[queue.popleft()] - found:
            found.add(owner)
            queue.append(owner)
    return sorted(found)


def records(w):
    return {**{k:w[k] for k in ROOT}, **setting.records(w), **planning.records(w),
            **{f"{g}.{i}":obj for g in (*GROUPS,*contents.GROUPS) for i,obj in w.get(g,{}).items()}}
