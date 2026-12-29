"""History → explicit, versioned spatial obligations. No rendering or file mutation."""
from pathlib import Path
from copy import deepcopy
import json
import re

from registry import digest
from inheritance import need

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = "strataweft.scene/2"


def library():
    return json.loads((ROOT/"assets"/"evidence.json").read_text(encoding="utf8"))


def suggest(text):
    """Bilingual cues are proposals only. Never convert a word into approved canon."""
    patterns = {
        "myth.refuge": r"потоп|катастроф|убежищ|спасен|surviv|sanctuary|deluge|flood",
        "myth.gift": r"дар|дожд|принес|источни|gift|rain|spring|grant",
        "myth.debt": r"долг|кредит|обет|debt|loan|pledge",
        "myth.limit": r"запрет|делить|лимит|поровну|forbid|ration|limit|divide",
        "myth.return": r"утрат|исчез|возвращ|вернут|лишил|return|loss|absence|vanish",
        "rite.walk": r"шеств|паломн|процесси|pilgrim|procession",
        "water.trace": r"канал|водовод|canal|aqueduct|conduit",
        "power.mill": r"фабрик|завод|мельниц|mill|factory",
        "power.court": r"сокровищ|банк|treasur|bank",
        "power.cool": r"вычисл|сервер|compute|data centre|data center"}
    return [key for key,pattern in patterns.items() if re.search(pattern,text,re.I)]


def compile_design(doc, cfg, *, local_motifs=None):
    need(isinstance(cfg,dict) and cfg.get("version")==1, "design.version = 1")
    w,r=doc["world"],doc["records"]
    ev=library()
    unknown=set(cfg)-set("version seed factDigest belief truth motifs authorities relief bindings discoveries goal crossing motion".split())
    need(not unknown,"design: unknown "+str(sorted(unknown)))
    seed=cfg.get("seed",1)
    need(type(seed) is int and 0<=seed<2**31,"design.seed")
    motion=cfg.get("motion",{})
    need(isinstance(motion,dict) and set(motion)<=set("walkRise climb fall reach extra lift boost dash margin abilities".split()),"design.motion")
    for key,value in motion.items():
        if key=="abilities":
            need(isinstance(value,dict) and set(value)<={"jump","dash","ledge","fall"} and all(type(n) is int and 0<=n<=5 for n in value.values()),"motion.abilities")
        else:
            need(type(value) in (int,float) and 0<value<=20,"motion."+key)
    need(motion.get("margin",.75)<=1 and motion.get("walkRise",.3)<=.5,"motion.margin or step")
    memory=cfg.get("factDigest",digest(w["myth"]))
    issues=[]
    if memory!=digest(w["myth"]):
        issues.append(dict(id="world:root",reason="interpretation-stale"))
    def fact(target,field,source,rule,expect,check):
        need(rule in ev["rules"],rule)
        return dict(target=target,field=field,source=source,rule=rule,expected=expect,check=check)
    obligations=[]
    zones={}
    terraces={}
    for field in ("authorities","relief"):
        need(set(cfg.get(field,{}))<=set(w["zones"]),field+": missing zone")
    for z,zone in w["zones"].items():
        site=w["sites"][zone["site"]]
        k="zone:"+z
        street="street:"+z
        props=r[r[street]["decision"]]["values"]
        slope=r[street]["grade"]=="steps"
        kind=cfg.get("relief",{}).get(z,"terraces" if slope else "bank")
        need(kind in ["terraces","bank","cliff","plain"],z+": relief")
        landscape=w["places"][site["place"]]["terrain"]
        if (kind=="plain" and slope) or (kind in ("cliff","terraces") and re.search(r"flat|равнин|плоски",landscape,re.I)):
            issues.append(dict(id=street,reason="terrain-conflict",text=landscape))
        sponsor=cfg.get("authorities",{}).get(z, {})
        need(set(sponsor)<=set("name role reason work".split()),z+": authority")
        active=set(cfg.get("motifs",[])) | set((local_motifs or {}).get(z,[]))
        rites="rite.walk" in active
        builder=site.get("builder")
        role=sponsor.get("role","procession" if rites or props.get("access")=="procession" else "civic")
        styles={"industry":"power.mill","treasury":"power.court","compute":"power.cool",
                "procession":"rite.walk","cooperative":"water.share","civic":"look.beacon"}
        need(role in styles,z+": role")
        style=styles[role]
        delta={"terraces":2.4,"cliff":3.2,"plain":0,"bank":0}[kind]
        zones[z]=dict(era=site["era"],culture=builder,site=zone["site"],year=site["year"],
                      role=role,patron=sponsor.get("name",w["cultures"].get(builder,{}).get("name","?")),
                      paired=role=="procession" and "myth.gift" in active,
                      width=max(3.4,r[street]["widthH"]) if rites and role=="procession" and not w["planning"]["plans"][z].get("locks") and r[street]["precision"]=="approximate" else r[street]["widthH"],
                      cause=sponsor.get("reason",site["use"]),work=sponsor.get("work",site["trace"]),
                      slope=delta,land=kind,form=style,access=props.get("access"),archaeology=site["events"])
        plan=w["planning"]["plans"][z]
        if not plan.get("locks") and plan["source"]=="draft":
            for rid,room in r.items():
                if not rid.startswith("room:") or room["zone"]!=z or room["precision"]!="approximate":
                    continue
                if any(p.get("parent")==rid and p.get("xyz") for p in r.values()):
                    continue
                rise=0
                if role=="procession" and rites and delta:
                    rise=delta*{"aisle":.55,"votive":1,"vault":1,"inspection":.5}.get(room["kind"],0)
                if role=="cooperative" and room["kind"]=="channel":
                    rise=-1.45
                if rise:
                    terraces[rid]=round(rise,3)
                    obligations.append(fact(rid,"offsetH","zones."+z+".role",style,terraces[rid],"terrace"))
        obligations.extend([fact(street,"riseH","design.relief."+z if z in cfg.get("relief",{}) else "street.grade",
                                 "ground.rest",delta,"sampleStreet"),
                            fact(k,"form","design.authorities."+z if sponsor else "sites."+zone["site"],style,role,"measureLandmark")])
    motifs=list(dict.fromkeys(cfg.get("motifs",[])+[m for group in (local_motifs or {}).values() for m in group]))
    for key in motifs:
        need(key in ev["rules"],"unknown motif "+key)
    goal=cfg.get("goal")
    if goal and goal.get("effect"):
        key=goal["effect"]
        need(key in r and r[key]["event"]==goal["event"] and r[key]["status"]=="local","goal: missing active effect")
    links=deepcopy(cfg.get("bindings",{}))
    for key,bind in links.items():
        pid="point:"+key
        need(pid in r and isinstance(bind,dict),pid)
        point=r[pid]
        need(set(bind)<={"carrier","part","host","requires","hint","mark"},pid+": unknown binding")
        carrier=bind.get("carrier")
        if bind.get("mark"):
            need(bind["mark"]=="scale" and bind.get("part")=="door" and carrier in r and
                 r.get(r[carrier].get("variant"),{}).get("typeRef")=="type:cabinet",pid+": scale needs a cabinet door")
        if carrier:
            need(carrier in r and carrier.startswith("instance:"),pid+": carrier")
            home=r["placement:"+carrier.split(":",1)[1]]["host"]
            if bind.get("part"):
                need(bind["part"] in r[carrier]["local"].get("parts",{}),pid+": part missing")
        else:
            home=bind.get("host")
        need(home in r and home.startswith("room:"),pid+": room")
        z=r[home]["zone"]
        plan=w["planning"]["plans"][z]
        need(z==w["objects"][key]["zone"],pid+": wrong zone")
        if point["parent"]!=home:
            need(point["precision"]!="plan" and plan["source"]=="draft" and not plan.get("locks") and
                 w["objects"][key].get("source")=="draft",pid+": pinned approach differs from "+home)
            plan["objects"][key]=r[home]["slot"]
            point.update(parent=home,approach=home)
        bind["host"]=home
        point["binding"]="design.bindings."+key
        if bind.get("hint") and w["objects"][key].get("source")=="draft":
            w["objects"][key].update(hint=bind["hint"],spot=r[carrier]["name"] if carrier else r[home].get("name",home))
        bind.setdefault("requires",[])
        need(all(a in r and a.startswith("action:") for a in bind["requires"]),pid+": bad requirement")
        obligations.append(fact(pid,"carrier","design.bindings."+key,"water.open" if bind["requires"] else "layer.echo",
                                home,"carrierAndGate"))
    finds={}
    for name,row in cfg.get("discoveries",{}).items():
        need(re.fullmatch("[a-z][a-z0-9_]*",name) and row["room"] in r and row["room"].startswith("room:"),name)
        z=r[row["room"]]["zone"]
        category=row["kind"]
        need(category in ("secret_walls","chests","devices","collectibles","secret_passages"),category)
        if category in w["zones"][z]["review"]["empty"]:
            doc["notices"].append(z+"."+name+": deliberate absence")
            continue
        key="find:"+name
        need(all(row.get(k) for k in ["name","hint","why","reward"]),key+": incomplete")
        finds[key]=dict(row,zone=z,requires=row.get("requires",[]))
        rule="secret.teach" if category.startswith("secret") else "reward.side"
        obligations.append(fact(key,"host","design.discoveries."+name,rule,row["room"],"reachObject"))
    if goal:
        need(goal.get("control") in finds and goal.get("event") in w["events"],"design.goal")
        need(finds[goal["control"]]["requires"],"goal needs a cause")
        if goal.get("effect"):
            key=goal["effect"]
            need(finds[goal["control"]]["room"] in r[key]["rooms"] and
                 set(r[key]["controls"])<=set(finds[goal["control"]]["requires"]),"goal: inconsistent control")
    for key,row in finds.items():
        need(all(q in finds or (q.startswith("action:") and q in r) for q in row["requires"]),key+": missing dependency")
    crossing=cfg.get("crossing")
    if crossing:
        need(crossing["over"] in r and crossing["over"].startswith("connection:") and
             crossing["entry"] in r and crossing["entry"].startswith("room:"),"design.crossing")
        old_plan=w["planning"]["plans"][r[crossing["entry"]]["zone"]]
        need(old_plan["source"]=="draft" and not old_plan.get("locks"),"design.crossing: cannot pierce locked room")
        bridge=r[crossing["over"]]
        landing = r[bridge["b"]]["parent"]
        need(r[landing].get("zone")==r[crossing["entry"]].get("zone") and landing!=crossing["entry"],
             "design.crossing: choose a different room in the destination zone")
        need(not any(k.get("requires") and k.get("b")=="spur" and crossing["entry"].endswith(".spur")
                     for k in old_plan["links"].values()),
             "design.crossing: outside entrance bypasses a protected wing")
        need(bridge["both"] and not any(bridge.get(k) for k in ("needs","blocks","sets","clears","requires","unless","moves")),
             "design.crossing: resolve gated route before adding free bypass")
        obligations.append(fact(crossing["over"],"alternative","design.crossing","house.cross",crossing["entry"],"twoRoutes"))
    known=set(motifs)|{a["rule"] for a in obligations}
    if crossing:known.update(["hub.levels","water.trace","water.work"])
    known.update(["move.landing","move.drop","inspect.floor","return.release","look.beacon"])
    interpretation=dict(belief=cfg.get("belief",w["myth"]),truth=cfg.get("truth",""),approved=motifs,
                        proposals=[k for k in suggest(w["myth"]+" "+w["premise"]) if k not in known],
                        factDigest=memory)
    for a in obligations:
        a["version"]=ev["rules"][a["rule"]]["version"]
        a["consumer"]="land" if a["check"]!="terrace" else "spatial"
    doc.update(schema=SCHEMA,design=dict(version=1,seed=seed,story=interpretation,zones=zones,bindings=links,
        finds=finds,goal=goal,crossing=crossing,obligations=obligations,issues=issues,
        terraces=terraces,motion=cfg.get("motion",{}),library=digest(ev),rules={k:ev["rules"][k] for k in sorted(known)}))
    cites={s for k in known for s in ev["rules"][k]["sources"]}
    doc["design"]["sources"]={k:ev["sources"][k] for k in sorted(cites)}
    if goal:
        r["world:root"]["completion"]=goal["control"]
    validate(doc)


def validate(doc):
    obj=doc.get("design",{})
    need(obj.get("version")==1 and set(obj["zones"])==set(doc["world"]["zones"]),"incomplete design")
    for name,v in obj["bindings"].items():
        need(doc["records"]["point:"+name]["parent"]==v["host"],name+": host drift")
    visiting=set()
    def visit(k):
        need(k not in visiting,"cyclic discovery "+k)
        visiting.add(k)
        for child in obj["finds"][k]["requires"]:
            if child in obj["finds"]:
                visit(child)
        visiting.remove(k)
    for k in obj["finds"]:
        visit(k)


def example(name):
    base={"procession16":"procession","dispatch":"postal"}[name]
    def read(path):
        return json.loads((ROOT/"assets"/path).read_text(encoding="utf8"))
    w=read(base+".json")
    if name=="dispatch":
        w["title"]="The Tide Exchange"
        w["cultures"]["clerks"]["motive"]="Keep both tide tables in circulation."
        profile={"version":1,"eras":{"present":{"preset":"technological"}},"cultures":{"clerks":{"preset":"makers"}}}
    else:
        profile=read("scene/procession.json")
    profile["design"]=read("design/"+("dispatch" if name=="dispatch" else base)+".json")
    return w,profile
