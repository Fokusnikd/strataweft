"""Optional planning v1. Select a small set of story-bearing places, then lay out one zone."""
from copy import deepcopy
from pathlib import Path
import json
import re
import library_data

from motifs import infer
from patterns import PLACES, PROGRAMS, SUBJECTS, label
import layouts
from wings import TECHNIQUES

ID = re.compile(r"[a-z][a-z0-9_-]{0,63}")
DEPTHS = ("full", "partial", "facade", "trace")
DETAILS = {"name","sponsor","trace","reading","survival","depth","form","reason"}
FIELDS = {"types","tags","pin","reject","edits","add","empty","limit","techniques"}


def ensure(test, where):
    if not test:
        raise ValueError(where)


def words(v):
    return isinstance(v, str) and bool(v.strip())


def keys(v):
    return isinstance(v, list) and all(isinstance(s,str) and ID.fullmatch(s) for s in v) and len(v)==len(set(v))


def mapping(v, path):
    ensure(isinstance(v, dict) and keys(list(v)), f"{path}: expected map of IDs")
    return v


def inspect_profile(profile, at):
    ensure(isinstance(profile, dict) and not set(profile)-FIELDS, f"{at}: unknown profile field")
    ts=profile.get("techniques",[])
    ensure(keys(ts) and set(ts)<=TECHNIQUES.keys(),at+".techniques: unknown or repeated technique")
    for key in ("types","tags","pin"):
        ensure(keys(profile.get(key, [])), f"{at}.{key}: expected unique ids")
    for key in ("reject","edits","add"):
        mapping(profile.get(key, {}), at+"."+key)
    ensure(type(profile.get("limit",1)) is int and profile.get("limit",1)>0, at+".limit")
    if "empty" in profile:
        ensure(words(profile["empty"]) and not any(profile.get(k) for k in ("pin","add","edits")),
               f"{at}.empty: explain absence and resolve conflicting additions")
    for k in [*profile.get("pin",[]),*profile.get("reject",{}),*profile.get("edits",{})]:
        ensure(k in PLACES, f"{at}: unknown pattern {k}")
    for k, reason in profile.get("reject",{}).items():
        ensure(words(reason) and k not in profile.get("pin",[]), f"{at}.reject.{k}: conflict or no reason")
    for field in ("edits","add"):
        for k,d in profile.get(field,{}).items():
            p=f"{at}.{field}.{k}"
            ensure(isinstance(d,dict) and d and not set(d)-DETAILS and all(map(words,d.values())),p)
            ensure(d.get("depth","full") in DEPTHS and d.get("form","open") in PROGRAMS,p+": depth or form")
            if field=="add":
                ensure(k not in PLACES and {"name","trace","reading","survival","depth","reason"}<=set(d),
                       p+": unique custom ID and explicit evidence required")


def context(w, zid, profiles):
    z=w["zones"][zid]
    site=w["sites"][z["site"]]
    ctx=z.get("setting",{}).get("context",{})
    cfg=profiles.get(zid,{})
    families=cfg.get("types") or ctx.get("types") or infer(site["name"],site["use"])
    tags=set(ctx.get("tags",[])) | set(cfg.get("tags",[]))
    return tuple(families),tags,set(ctx.get("forbid",[]))


def neighbours(w):
    near={k:set() for k in w["zones"]}
    for edge in w["routes"].values():
        a,b=edge["src"],edge["dst"]
        if a!=b and edge["kind"] not in ("portal","teleport"):
            near[a].add(b)
            near[b].add(a)
    return near


# Adjacency is a preference, never evidence of an actual service or a new road.
NEAR = {
    "crypt": ("shrine",), "ossuary":("shrine",), "weigh":("station","forge"),
    "toll":("reservoir","market"), "caravan":("trail","station"), "smithy":("mine",),
    "assay":("forge",), "granary":("garden",), "lazaret":("station",),
    "scriptorium":("shrine",), "concordance":("shrine",), "lab":("forge",),
    "gatehouse":("trail",), "lantern":("station",), "slip":("forge",),
    "wash":("mine",), "relay":("observatory",), "postal":("archive",),
}


def adjacent_families(key):
    if key in NEAR:
        return NEAR[key]
    neighbours=library_data.read("recipes")["neighbours"]
    return sorted({peer for family in PLACES[key].families for peer in neighbours.get(family,[])})


def rank(w, profiles, zid, near):
    """Only family matches enter automatically. A pin may override family, never a taboo."""
    cfg=profiles.get(zid,{})
    types,tags,banned=context(w,zid,profiles)
    pins=cfg.get("pin",[])
    z=w["zones"][zid]
    site=w["sites"][z["site"]]
    use=z["name"]+" "+z["purpose"]+" "+(z.get("setting",{}).get("context",{}).get("subtype") or "")
    local_words=re.findall(r"[^\W\d_]+",use.casefold())
    vocabulary=local_words+re.findall(r"[^\W\d_]+",(site["name"]+" "+site["use"]).casefold())
    adjacent={other:context(w,other,profiles)[0] for other in sorted(near[zid])}
    rows=[]
    for key,p in PLACES.items():
        if key in cfg.get("reject",{}):
            continue
        family=next((t for t in types if t in p.families),None)
        match=next((word for word in vocabulary if word.startswith(tuple(SUBJECTS.get(key,"").split()))),None)
        if key not in pins and (not family or (family=="other" and not match and
                                               not (tags.intersection(p.cues)-{"arid","layered","underground"}))):
            continue
        missing=set(p.requires)-tags
        blocked=({key,*p.traits,*p.requires} & banned)
        if missing or blocked:
            ensure(key not in pins, f"{zid}.{key}: pin conflicts with requirements {sorted(missing)} or exclusions {sorted(blocked)}")
            continue
        cues=sorted(tags.intersection(p.cues)-banned)
        linked=next((n for n,fs in adjacent.items() if set(fs).intersection(adjacent_families(key))),None)
        # First site function, supported details and compatible neighbours, in that order.
        score=(8 if family==types[0] else 5 if family else 0)+3*len(cues)+4*len(p.requires)+int(linked is not None)
        if "automation" in tags and "automation" in p.requires:
            score+=2
        score+=10 if match in local_words else 6 if match else 0
        rows.append(dict(id=key,score=score,family=family,subject=match,cues=cues,requires=list(p.requires),neighbour=linked))
    return sorted(rows,key=lambda row:(-row["score"],row["id"]))


def choose(w,zid,profiles,near):
    z=w["zones"][zid]
    ru=w["language"]=="ru"
    site=w["sites"][z["site"]]
    cfg=profiles.get(zid,{})
    ctx=z.get("setting",{}).get("context",{})
    sponsor=ctx.get("patron") or w["cultures"].get(site.get("builder"),{}).get("name") or (
        "Заказчик неизвестен" if ru else "Patron unknown")
    records=ctx.get("evidence") or ["sites."+z["site"],"eras."+site["era"]]+["events."+k for k in site.get("events",[])]
    focus={side:z.get("setting",{}).get(side,{}).get("focus") for side in ("interior","exterior")}
    offered=rank(w,profiles,zid,near)
    picks=list(cfg.get("pin",[]))
    custom=cfg.get("add",{})
    if "empty" in cfg:
        return {"places":[],"empty":cfg["empty"]}, []
    for row in offered:
        if len(picks)+len(custom)>=cfg.get("limit",1):
            break
        # A broad family or a nearby building alone cannot establish a specific structure.
        if not (row["subject"] or row["cues"] or row["requires"]):
            continue
        if row["id"] not in picks:
            picks.append(row["id"])
    stale=set(cfg.get("edits",{}))-set(picks)
    ensure(not stale, f"planning.{zid}: review edits whose pattern is no longer selected {sorted(stale)}")
    selection=[]
    for key in picks+list(custom):
        meta=dict(id=key,site=z["site"],era=site["era"],sponsor=sponsor,evidence=records,
                  appearance=dict(focus),status="proposal")
        if key in custom:
            meta.update(form="open",pattern=None,status="authored")
            meta.update(custom[key])
        else:
            p=PLACES[key]
            row=next(r for r in offered if r["id"]==key)
            historic=site["use"]
            reason=(f"Назначение места — {historic}. Ориентир — {z['landmark']}." if ru else
                    f"Use — {historic}. Landmark — {z['landmark']}.")
            if key in cfg.get("pin",[]):
                reason=("Закреплено в плане. " if ru else "Selected in the plan. ")+reason
                meta["status"]="pinned"
            meta.update(pattern=key,name=label(p.name,ru),reason=reason,trace=site["trace"],
                        survival=label(p.survival,ru),reading=label(p.reading,ru),form=p.form,
                        depth=p.depth,match=row)
            meta.update(cfg.get("edits",{}).get(key,{}))
        if meta["depth"] in ("trace","facade"):
            meta["appearance"]["interior"]=None
        selection.append(meta)
    empty=None if selection else ("Нет подтверждённого признака для отдельной постройки." if ru else
                                  "No supported reason for a separate structure.")
    options=[dict(r,name=label(PLACES[r["id"]].name,ru),reading=label(PLACES[r["id"]].reading,ru))
             for r in offered if r["id"] not in picks]
    return {"places":selection,"empty":empty},options


def stamp(row):
    return layouts.digest({k:v for k,v in row.items() if k!="generated"})


def build_places(w, data):
    ensure(isinstance(data,dict) and set(data)=={"version","profiles","plans"} and
           type(data["version"]) is int and data["version"]==1, "planning: expected version 1, profiles and plans")
    profiles=mapping(data["profiles"],"planning.profiles")
    plans=mapping(data["plans"],"planning.plans")
    unknown=(profiles.keys() | plans.keys()) - w["zones"].keys()
    ensure(not unknown,f"planning: unknown zones {sorted(unknown)}")
    for i,cfg in profiles.items():
        inspect_profile(cfg,"planning.profiles."+i)
    near=neighbours(w)
    rows={i:choose(w,i,profiles,near) for i in w["zones"]}
    for result,_ in rows.values():
        result["generated"]=stamp(result)
    return rows


def compose(w, source=None, zone=None, variant=None):
    x=deepcopy(w)
    if source is not None:
        ensure("planning" not in w or w["planning"]==source,
               "planning already exists. Edit its source to preserve authored records.")
        x["planning"]=deepcopy(source)
    data=x.setdefault("planning",dict(version=1,profiles={},plans={}))
    rows=build_places(x,data)
    for i,(res,_) in rows.items():
        if "infrastructure" in x["zones"][i]:
            prev=x["zones"][i]["infrastructure"]
            ensure(isinstance(prev,dict) and prev.get("generated")==stamp(prev),
                   f"{i}: edited infrastructure. Preserve edits in planning.profiles before regeneration")
        x["zones"][i]["infrastructure"]=res
    if zone is not None:
        ensure(zone in x["zones"],f"unknown zone {zone}")
        old=data["plans"].get(zone)
        if not old or variant:
            data["plans"][zone]=layouts.draft(x,zone,variant,old)
    return x,{k:v[1] for k,v in rows.items() if zone is None or zone==k}


def check(w):
    if "planning" not in w:
        return ["infrastructure requires planning"] if any("infrastructure" in z for z in w["zones"].values()) else []
    try:
        rows=build_places(w,w["planning"])
        for zid,(expected,_) in rows.items():
            ensure(w["zones"][zid].get("infrastructure")==expected,
                   f"{zid}: stale infrastructure. Edit planning.profiles and rerun plan")
        for zid,plan in w["planning"]["plans"].items():
            layouts.check(w,zid,plan)
        return []
    except (ValueError,KeyError,TypeError,IndexError,AttributeError,OverflowError) as e:
        return [f"planning: {e}"]


def records(w):
    if "planning" not in w:
        return {}
    return {f"{k}.{i}":row for k in ("plans","profiles") for i,row in w["planning"][k].items()}


def dependencies(w):
    for i,p in w.get("planning",{}).get("plans",{}).items():
        yield "plans."+i,"zones."+i
        for k in p["ports"]:
            yield "plans."+i,"routes."+k
        for k in p["objects"]:
            yield "plans."+i,"objects."+k
    if "planning" in w:
        for i,z in w["zones"].items():
            yield "zones."+i,"profiles."+i
            for place in z["infrastructure"]["places"]:
                other=place.get("match",{}).get("neighbour")
                if other:
                    yield "zones."+i,"profiles."+other


def summary(w):
    ru=w["language"]=="ru"
    title="Места и планировки" if ru else "Places and layouts"
    lines=["# "+title,"",w["title"],""]
    for i,z in w["zones"].items():
        plan=w["planning"]["plans"].get(i)
        lines += [f"## [{i} · {z['name']}](layout.html#{i})",""]
        res=z["infrastructure"]
        if res["empty"]:
            lines += [res["empty"],""]
        for place in res["places"]:
            lines += [f"**{place['name']}** · {place['depth']} · {place['sponsor']}","",
                      place["trace"],"",place["survival"],"",place["reading"],""]
        if plan:
            lines+=[" → ".join(plan["rooms"][k]["name"] for k in plan["primary"]),""]
    return "\n".join(lines).rstrip()+"\n"


def viewer(w, backlink="world.md"):
    """One offline renderer for the plain skill and for external world compilers."""
    ru=w["language"]=="ru"
    payload=dict(title=w["title"],back=backlink,plans=w["planning"]["plans"],
                 zones={},flags={k:v["name"] for k,v in w["flags"].items()},
                 objects={},routes={},quests={})
    for i,z in w["zones"].items():
        s=w["sites"][z["site"]]
        views=z.get("setting",{})
        cues={k:{v["id"]:v["name"] for v in views.get(k,{}).get("elements",[])} for k in ("interior","exterior")}
        payload["zones"][i]=dict(name=z["name"],era=w["eras"][s["era"]]["name"],year=s["year"],
            use=s["use"],trace=s["trace"],cues=cues,**z["infrastructure"])
    for i,p in payload["plans"].items():
        for k in p["objects"]:
            payload["objects"][k]=w["objects"][k]
        for k in p["ports"]:
            payload["routes"][k]=w["routes"][k]
        for k,q in w.get("quests",{}).items():
            if any(step["object"] in p["objects"] for step in q["stages"]):
                payload["quests"][k]={"name":q["name"],"stages":q["stages"]}
    from patterns import ROOMS, LINKS
    payload["vocab"]={k:label(row[1],ru) for k,row in ROOMS.items()}
    payload["links"]={k:label(row[1],ru) for k,row in LINKS.items()}
    text=Path(__file__).with_name("layout.html").read_text(encoding="utf8")
    return text.replace("__LOCALE__",w["language"]).replace("__LAYOUT__",json.dumps(
        payload,ensure_ascii=False,separators=(",",":"),allow_nan=False).replace("<",r"\u003c"))
