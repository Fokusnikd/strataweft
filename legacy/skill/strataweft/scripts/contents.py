"""Strataweft content records. Optional on legacy worlds, complete in a populated world."""
from collections import defaultdict, deque
from math import isfinite
import re

LABELS = {
    "chests":"Сундуки", "crates":"Ящики", "charms":"Обереги",
    "collectibles":"Коллекции", "secret_walls":"Тайные стены",
    "secret_passages":"Секретные ходы", "keys":"Ключи", "switches":"Переключатели",
    "doors":"Заслоны и двери", "abilities":"Способности", "encounters":"Испытания",
    "rest_points":"Передышки", "lore":"Свидетельства", "devices":"Устройства",
    "quest_points":"Квестовые точки", "characters":"Персонажи", "hazards":"Опасности",
    "quests":"Задания",
}
TYPES = tuple(k for k in LABELS if k != "quests")
GROUPS = ("objects", "quests")
FIELDS = "name kind zone anchor spot xyz stand mount accuracy event hint action needs blocks after trigger opens closes passage reward effect repeat why source improve".split()
QUEST = "name stages why reward effect source improve".split()
STAGE = "object task result".split()
REVIEW = "empty open approved improve".split()
MULTI = "needs blocks after opens closes".split()
REFS = {"zone":"zones", "event":"events", "needs":"flags", "blocks":"flags",
        "after":"objects", "trigger":"routes", "opens":"routes", "closes":"routes", "passage":"routes"}
RESERVED = re.compile("aux|con|prn|nul|com[1-9]|lpt[1-9]")


def enabled(w):
    return any(k in w for k in GROUPS) or any(
        "contents" in z or "review" in z for z in w.get("zones", {}).values())


def text(v):
    return isinstance(v, str) and bool(v.strip())


def xyz(v):
    return isinstance(v,list) and len(v)==3 and all(
        type(x) in (float,int) and abs(x)<=10**9 and isfinite(x) for x in v)


def names(v):
    return isinstance(v,list) and all(text(x) for x in v) and len(set(v))==len(v)


def shape(w, valid_id):
    if not enabled(w):
        return []
    errors = []
    def keys(v, expected, at):
        if not isinstance(v, dict):
            errors.append(f"{at}: expected object")
            return False
        diff = set(v) ^ set(expected)
        if diff:
            errors.append(f"{at}: missing or extra fields {sorted(diff)}")
        return not diff

    for i,z in w["zones"].items():
        at = f"zones.{i}"
        c, r = z.get("contents"), z.get("review")
        if keys(c, LABELS, at+".contents"):
            for k, ids in c.items():
                if not names(ids):
                    errors.append(f"{at}.contents.{k}: expected unique IDs")
        if keys(r, REVIEW, at+".review") and (
            not isinstance(r["empty"],dict) or not all(text(x) for x in r["empty"].values())
            or not all(names(r[k]) for k in ("open","approved")) or not text(r["improve"])):
            errors.append(f"{at}.review: invalid review")
    for g in GROUPS:
        if not isinstance(w.get(g),dict):
            errors.append(f"{g}: expected object")
            continue
        for i,o in w[g].items():
            at = f"{g}.{i}"
            if not valid_id.fullmatch(i) or RESERVED.fullmatch(i):
                errors.append(f"{at}: invalid ID")
            if not keys(o,FIELDS if g=="objects" else QUEST,at):
                continue
            for k,v in o.items():
                ok = text(v)
                if k in MULTI:
                    ok = names(v)
                elif k in ("xyz","stand"):
                    ok = xyz(v)
                elif k in ("trigger","passage","event"):
                    ok = v is None or text(v)
                elif k == "kind":
                    ok = v in TYPES
                elif k == "accuracy":
                    ok = v in ("sketch","plan")
                elif k == "mount":
                    ok = v in ("anchor","floor","wall","port")
                elif k == "source":
                    ok = v in ("author","draft")
                elif k == "repeat":
                    ok = type(v) is bool
                elif k == "stages":
                    ok = isinstance(v,list) and len(v)>=2 and all(
                        keys(s,STAGE,at+".stage") and all(text(x) for x in s.values()) for s in v)
                    if ok:
                        ok = names([s["object"] for s in v])
                if not ok:
                    errors.append(f"{at}.{k}: invalid value")
    return errors


def references(w):
    for i,z in w["zones"].items():
        for k,ids in z.get("contents",{}).items():
            for oid in ids:
                yield "zones."+i, ("quests." if k=="quests" else "objects.")+oid, k
    for i,o in w.get("objects",{}).items():
        for k,g in REFS.items():
            for val in o[k] if k in MULTI else [o[k]]:
                if val:
                    yield "objects."+i,g+"."+val,k
    for i,q in w.get("quests",{}).items():
        for s in q["stages"]:
            yield "quests."+i, "objects."+s["object"], "stages"


def changes(w,r):
    """Positive/negative effects on individual gates. Other requirements still apply."""
    add,remove = set(r.get("sets",[])),set(r.get("clears",[]))
    def affected(field,reverse):
        return [k for k,t in w["routes"].items() if t["src"]!=t["dst"] and
                (add.intersection(t.get(field,[])) or remove.intersection(t.get(reverse,[])))]
    return affected("needs","blocks"), affected("blocks","needs")


def consistency(w):
    if not enabled(w):
        return []
    errors, bound = [], {}
    expected = {i:{k:[] for k in LABELS} for i in w["zones"]}
    objects = w["objects"]
    for i,o in objects.items():
        zone = o["zone"]
        expected[zone][o["kind"]].append(i)
        at = "objects."+i
        if set(o["needs"]) & set(o["blocks"]):
            errors.append(f"{at}: conflicting flags")
        if o["trigger"]:
            rid = o["trigger"]
            t = w["routes"][rid]
            if rid in bound:
                errors.append(f"{at}: trigger also bound to {bound[rid]}")
            bound[rid]=i
            if t["src"]!=zone or t["dst"]!=zone or o["passage"] or any(
                    set(o[k])!=set(t.get(k,[])) for k in ("needs","blocks")):
                errors.append(f"{at}: trigger location or conditions disagree with {rid}")
            if any(set(o[k])!=set(actual) for k,actual in zip(("opens","closes"),changes(w,t))):
                errors.append(f"{at}: stale route effects for {rid}")
            # A coarse action may only bundle local, same-state, ordinary observations.
            for ref in o["after"]:
                p=objects[ref]
                if (p["zone"]!=zone or p["trigger"] or p["after"] or p["passage"]
                        or any(set(p[k])-set(o[k]) for k in ("needs","blocks"))):
                    errors.append(f"{at}: model nonlocal gate {ref} with route flags")
        elif o["opens"] or o["closes"]:
            errors.append(f"{at}: route effects require a trigger")
        if o["passage"]:
            t = w["routes"][o["passage"]]
            if (t["src"]==t["dst"] or not (t["src"]==zone or t.get("both") and t["dst"]==zone)
                    or any(set(o[k])!=set(t.get(k,[])) for k in ("needs","blocks")) or o["after"]):
                errors.append(f"{at}: passage direction, source or conditions disagree")
    for qid,q in w["quests"].items():
        for i in {objects[s["object"]]["zone"] for s in q["stages"]}:
            expected[i]["quests"].append(qid)
    for i,z in w["zones"].items():
        r = z["review"]
        if (set(r["approved"]+r["open"]+list(r["empty"]))-set(LABELS)
                or set(r["open"]) & set(r["empty"])):
            errors.append(f"zones.{i}: invalid review categories")
        for k,ids in z["contents"].items():
            if set(ids)!=set(expected[i][k]):
                errors.append(f"zones.{i}.{k}: wrong membership or missing ID")
            empty = k in r["empty"] or k in r["open"]
            if empty==bool(ids) or empty and k in r["approved"]:
                errors.append(f"zones.{i}.{k}: contradictory review")
    return errors


def audit(w,first,edges,good,limit,*,rooms=None,controls=None):
    """Test one goal at a time with its full dependency closure. Never union branch flags."""
    objects = w["objects"]
    by_zone = defaultdict(list)
    for state in good:
        by_zone[state[0]].append(state)
    def allows(oid,o,s):
        return (o["zone"]==s[0] and s[1].issuperset(o["needs"]) and s[1].isdisjoint(o["blocks"])
                and (not rooms or oid not in rooms or s[3]==rooms[oid]))
    def action(oid,o):
        return o["trigger"] or o["passage"] or (controls or {}).get(oid)
    errors = []
    evidence = {"objects":len(objects),"quests":len(w["quests"]),"reachable":0,"chains":{},
                "drafts":sum(o["source"]=="draft" for o in objects.values()),
                "open":sum(len(z["review"]["open"]) for z in w["zones"].values())}

    def check_chain(targets,label):
        deps,waiting = {}, list(targets)
        while waiting:
            oid = waiting.pop()
            if oid not in deps:
                deps[oid]=set(objects[oid]["after"])
                waiting.extend(deps[oid])
        for before,after in zip(targets,targets[1:]):
            deps[after].add(before)
        order = []
        while len(order)<len(deps):
            ready = sorted(k for k,v in deps.items() if k not in order and v.issubset(order))
            if not ready:
                errors.append(f"CYCLE {label}: {sorted(set(deps)-set(order))}")
                return False
            order.extend(ready)
        if len(order)==1:
            o = objects[order[0]]
            rid = action(order[0],o)
            if any(allows(order[0],o,s) and (not rid or any(t==rid and nxt in good for t,nxt in edges.get(s,())))
                   for s in by_zone[o["zone"]]):
                return True
            errors.append("INACCESSIBLE "+label)
            return False
        bit = {k:1<<i for i,k in enumerate(order)}
        mask = {k:sum(bit[t] for t in v) for k,v in deps.items()}
        complete = (1<<len(order))-1
        local = defaultdict(list)
        for k in order:
            local[objects[k]["zone"]].append(k)
        start = (first,0)
        queue, prev, best = deque([start]), {start:None}, 0
        while queue:
            key = queue.popleft()
            s,done = key
            actions = {}
            for k in local[s[0]]:
                o = objects[k]
                if done & bit[k] or done & mask[k]!=mask[k] or not allows(k,o,s):
                    continue
                rid=action(k,o)
                if rid:
                    actions[rid] = actions.get(rid,0) | bit[k]
                else:
                    done |= bit[k]
            if done==complete:
                path=[]
                while prev[key] is not None:
                    key,rid = prev[key]
                    path.append(rid)
                evidence["chains"][label]={"order":order,"route":path[::-1],"states":len(prev)}
                return True
            if done.bit_count()>best.bit_count():
                best=done
            for rid,t in edges.get(s,()):
                nxt=(t,done|actions.get(rid,0))
                if t in good and nxt not in prev:
                    if len(prev)>=limit:
                        errors.append(f"INCOMPLETE {label}: state limit {limit}")
                        return False
                    prev[nxt]=(key,rid)
                    queue.append(nxt)
        errors.append(f"NO_CHAIN {label}: remaining {[k for k in order if not best & bit[k]]}")
        return False

    for i in objects:
        evidence["reachable"]+=int(check_chain([i],"objects."+i))
    for i,q in w["quests"].items():
        check_chain([s["object"] for s in q["stages"]],"quests."+i)
    return errors,evidence
