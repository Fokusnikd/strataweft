"""Engine-neutral room diagrams, reversible edits, and traversal over the real world graph."""
from collections import defaultdict, deque
from copy import deepcopy
import hashlib
import json
import math
import re

from patterns import ROOMS, LINKS, PROGRAMS, PROGRAM_LINKS, label
import wings
import library_data

KEY=re.compile(r"[a-z][a-z0-9_-]{0,63}")
VARIANTS=("loop","fork","rise","axis")


def digest(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,ensure_ascii=False,
                                     allow_nan=False).encode()).hexdigest()[:20]


def need(value,reason):
    if not value:
        raise ValueError(reason)


def owned(w,zid):
    return {k for k,row in w.get("objects",{}).items() if row["zone"]==zid}


def boundary(w,zid):
    return {k for k,r in w["routes"].items() if zid in (r["src"],r["dst"])}


def draft(w,zid,variant=None,old=None,access=None):
    """A sketch for an editable world. Never infer a new ability, lock or global route."""
    ru=w["language"]=="ru"
    z=w["zones"][zid]
    places=z["infrastructure"]["places"]
    focal=next((s for s in places if s["depth"] in ("full","partial")),None)
    form=focal["form"] if focal else "open"
    kinds=PROGRAMS[form].split()
    base=z["z"]
    variant=variant or {"tower":"rise","archive":"fork","gallery":"axis","open":"fork"}.get(form,"loop")
    need(variant in VARIANTS,"unknown plan variant")
    if old:
        need(old.get("source")=="draft" and old.get("generated"),f"{zid}: authored plan. Revise rooms directly")
    levels={"base":{"name":"Основание" if ru else "Base","z":base}}
    if variant=="rise":
        roof_entry = focal and focal.get("pattern")=="roofhouse"
        if roof_entry:
            levels["base"]["name"]="Кровля" if ru else "Roof"
            levels["below"]={"name":"Жилой ярус" if ru else "Living level","z":base-6}
        else:
            levels["upper"]={"name":"Верхний ярус" if ru else "Upper tier","z":base+6}
    main=["entry","heart","turn","out"]
    # Different programmes express different uses. A shorter visit stays in the open.
    if focal and focal["depth"]=="partial":
        kinds[4]="shelter" if form in ("yard","courtyard","open") else "recess"
    slots=main+["spur"]
    coords={
        "loop":[(-18,9),(0,9),(0,-9),(18,-9),(-18,-9)],
        "fork":[(0,18),(0,0),(18,0),(18,-18),(-18,0)],
        "rise":[(-18,8),(0,8),(0,-10),(18,-10),(-18,-10)],
        "axis":[(-27,6),(-9,6),(9,6),(27,6),(-9,-12)]
    }[variant]
    if access is not None:
        coords=library_data.read("recipes")["geometry"].get(form,{}).get(variant,coords)
    rooms={}
    for slot,typ,(x,y) in zip(slots,kinds,coords,strict=True):
        size,name,rule=ROOMS[typ]
        use={"entry":z["state"],"heart":z["purpose"],"turn":z["landmark"],
             "out":z["return_reason"],"spur":z["secret"]}[slot]
        rooms[slot]=dict(level=("below" if roof_entry else "upper") if variant=="rise" and slot in ("turn","out","spur") else "base",
                         kind=typ,name=label(name,ru),box=[x,y,*size],use=use,cue=label(rule,ru),
                         place=focal["id"] if focal else None)
    links={}
    def join(a,b,kind):
        dims,_,rule=LINKS[kind]
        links[a+"_"+b]=dict(a=a,b=b,kind=kind,both=True,width=dims[0],cue=label(rule,ru))
    kinds = PROGRAM_LINKS.get(form, ("threshold","corridor","arcade" if form in ("open","yard") else "door","passage"))
    join("entry","heart",kinds[0])
    join("heart","turn","stairs" if variant=="rise" else kinds[1])
    join("turn","out",kinds[2])
    # Keep the visitor route open. Protect only the work/sample wing, never its own permit.
    restricted = access == "guarded" and focal and focal["depth"] == "full"
    side = "turn" if variant in ("loop","rise") else "heart"
    lower=access is not None and not restricted and variant=="rise" and form=="tower" and not roof_entry
    if lower:
        rooms["spur"]["level"]="base"
    join(side,"spur","stairs" if lower else "lock" if restricted else "service_run" if access=="service" else kinds[3])
    if variant=="loop" and not restricted:
        join("spur","entry","corridor")
    ports={}
    for k in sorted(boundary(w,zid)):
        r=w["routes"][k]
        target="heart" if r["src"]==r["dst"] else "entry" if r["dst"]==zid else "turn" if r.get("needs") else "out"
        ports[k]={"room":target}
    p=dict(source="draft",variant=variant,unit="H",levels=levels,rooms=rooms,links=links,
           actions={},ports=ports,objects={},entry="entry",primary=main,locks=[])
    if restricted:
        need(not set(z.get("review",{}).get("empty",{})).intersection({"doors","keys"}),
             f"{zid}: guarded access conflicts with explicit absence of doors or keys")
        cue = "На стойке повторена печать двери" if ru else "The counter bears the door seal"
        p["actions"]["permit"]=dict(room="entry",verb="Получить допуск" if ru else "Collect access pass",
                                      cue=cue,effect="Открыть закрытое крыло" if ru else "Open the restricted wing")
        links[side+"_spur"].update(requires=["permit"],cue=cue)
    wings.assign(w,zid,p)
    wings.extend(w,zid,p,focal)
    # A direct author edit survives even if the user forgot to lock the field.
    p["generated"]={k:digest(v) for k,v in p.items() if k not in ("locks","rooms","links","variant")}
    for group in ("rooms","links"):
        for k,row in p[group].items():
            p["generated"][group+"."+k]=digest(row)
    if old:
        for group in ("rooms","links"):
            for key,row in old[group].items():
                path=group+"."+key
                if path in old["locks"] or old["generated"].get(path)!=digest(row):
                    p[group][key]=deepcopy(row)
        for key,row in old.items():
            if key not in ("rooms","links","generated","variant") and (
                    key in old["locks"] or old["generated"].get(key)!=digest(row)):
                p[key]=deepcopy(row)
        for path in old["generated"]:
            if "." in path:
                group,k=path.split(".",1)
                if group in ("rooms","links") and k not in old[group]:
                    p[group].pop(k,None)
    return p


def good_id(v):
    return isinstance(v,str) and bool(KEY.fullmatch(v))


def text(v):
    return isinstance(v,str) and bool(v.strip())


def vector(v,n):
    return isinstance(v,list) and len(v)==n and all(
        type(x) in (int,float) and math.isfinite(x) and abs(x)<10**8 for x in v)


def allowed(row, flags, local):
    return (all(k in flags for k in row.get("needs",())) and not any(k in flags for k in row.get("blocks",()))
            and all(k in local for k in row.get("requires",())) and not any(k in local for k in row.get("unless",())))


def conditions(row,flags,actions,at):
    for k,choices in (("needs",flags),("blocks",flags),("requires",actions),("unless",actions)):
        ls=row.get(k,[])
        need(isinstance(ls,list) and all(good_id(f) and f in choices for f in ls)
             and len(ls)==len(set(ls)),at+"."+k+": unknown, duplicate or invalid condition")
    for a,b in (("needs","blocks"),("requires","unless")):
        need(not set(row.get(a,())).intersection(row.get(b,())),at+": incompatible conditions")


def contains(r, xyz):
    x,y,w,d,_=r["box"]
    return abs(x-xyz[0])<=w/2+.0001 and abs(y-xyz[1])<=d/2+.0001


def check(w,zid,p):
    at="planning.plans."+zid
    groups={"rooms","links","levels","actions","ports","objects"}
    base=groups|{"source","entry","primary","unit","locks"}
    need(isinstance(p,dict) and base<=set(p) and
         not set(p)-base-{"variant","generated","exit","anchors","stands","note"},at+": invalid plan keys")
    need(p["unit"]=="H" and p["source"] in ("draft","authored"),at+": unit or source")
    for field in sorted(groups):
        need(isinstance(p[field],dict) and all(map(good_id,p[field])),at+"."+field)
    rooms,levels,actions=p["rooms"],p["levels"],p["actions"]
    z=w["zones"][zid]
    structures={x["id"]:x["depth"] for x in z["infrastructure"]["places"]}
    need(p["entry"] in rooms,at+".entry")
    need(set(p["ports"])==boundary(w,zid),at+".ports: missing or extra world connection")
    need(set(p["objects"])==owned(w,zid),at+".objects: every local object needs a room")
    editable={"levels","actions","ports","objects","entry","primary"}|{g+"."+i for g in ("rooms","links") for i in p[g]}
    need(isinstance(p["locks"],list) and set(p["locks"])<=editable,at+".locks: unknown address")
    if p["source"]=="draft":
        need(p.get("variant") in VARIANTS and isinstance(p.get("generated"),dict),at+": draft history")
    heights=set()
    for k,l in levels.items():
        need(text(l["name"]) and vector([l["z"]],1) and l["z"] not in heights,at+".levels."+k)
        heights.add(l["z"])
    for k,r in rooms.items():
        loc=at+".rooms."+k
        need(r["level"] in levels and r["kind"] in ROOMS and all(text(r[f]) for f in ("name","use","cue")),loc)
        need(vector(r["box"],5) and min(r["box"][2:])>0,loc+": expected [cx,cy,width,depth,height] in H")
        place=r.get("place")
        if place is not None:
            need(place in structures and structures[place] not in ("trace","facade"),loc+": non-playable place")
        for j,b in rooms.items():
            if j==k:
                break
            x,y,width,d,h=r["box"]
            u,v,bw,bd,bh=b["box"]
            h1,h2=levels[r["level"]]["z"],levels[b["level"]]["z"]
            if abs(x-u)*2<width+bw-.0001 and abs(y-v)*2<d+bd-.0001 and max(h1,h2)<min(h1+h,h2+bh)-.0001:
                raise ValueError(f"{loc}: overlaps {j}")
    need(set(levels)=={r["level"] for r in rooms.values()},at+": empty tier")
    for k,v in p.get("anchors",{}).items():
        need(good_id(k) and v in rooms,at+".anchors."+k)
    for k,v in p["ports"].items():
        loc=at+".ports."+k
        need(v["room"] in rooms,loc+": missing room")
        room=rooms[v["room"]]
        if "xyz" in v:
            need(vector(v["xyz"],3) and contains(room,v["xyz"]) and
                 levels[room["level"]]["z"]==v["xyz"][2],loc+": outside landing or wrong height")
    for k,stand in p.get("stands",{}).items():
        need(k in p["objects"] and stand in rooms and (stand==p["objects"][k] or
             any({e["a"],e["b"]}=={stand,p["objects"][k]} for e in p["links"].values())),
             at+".stands."+k+": approach must share a boundary with the target")
    for k,v in p["objects"].items():
        need(v in rooms,at+".objects."+k)
        obj=w["objects"][k]
        for ref in ("trigger","passage"):
            if obj.get(ref) in p["ports"]:
                need(p["ports"][obj[ref]]["room"]==v,at+".objects."+k+": separated from its route")
    fields={"needs","blocks","requires","unless"}
    for k,a in actions.items():
        loc=at+".actions."+k
        need(not set(a)-fields-{"room","verb","effect","cue","object"},loc+": unknown field")
        need(a["room"] in rooms and all(text(a[i]) for i in ("verb","effect","cue")),loc)
        conditions(a,w["flags"],actions,loc)
        if "object" in a:
            need(p["objects"].get(a["object"])==a["room"],loc+": control is in another room")
            obj=w["objects"][a["object"]]
            for tag in ("needs","blocks"):
                need(set(obj.get(tag,()))==set(a.get(tag,())),loc+": control disagrees with object")
    open_pairs=set()
    for k,e in p["links"].items():
        loc=at+".links."+k
        need(not set(e)-fields-{"a","b","kind","both","width","cue","via","moves","optional"},loc+": unknown field")
        a,b,kind=e["a"],e["b"],e["kind"]
        need(a in rooms and b in rooms and a!=b and kind in LINKS and type(e["both"]) is bool,loc)
        need(text(e["cue"]) and vector([e["width"]],1) and e["width"]>0,loc+": missing cue or width")
        via=e.get("via",[])
        need(isinstance(via,list) and all(vector(v,2) for v in via),loc+": expected XY waypoints")
        conditions(e,w["flags"],actions,loc)
        dz=levels[rooms[b]["level"]]["z"]-levels[rooms[a]["level"]]["z"]
        vertical=kind in ("stairs","ramp","lift","spiral","drop")
        if kind not in ("jump","dash","combo","portal"):
            need(bool(dz)==vertical,loc+": level change disagrees with connection")
        if kind=="drop":
            need(dz<0 and not e["both"],loc+": drop must descend one way")
        if kind in ("lock","return","seam","sluice"):
            need(e.get("requires") or e.get("needs"),loc+": missing control")
        if kind=="return":
            need(e["both"] and any(actions[x]["room"]==b for x in e.get("requires",[])),
                 loc+": release must be on the far side (b)")
        if kind in ("jump","dash","combo") or "moves" in e:
            need(isinstance(e.get("moves"),list) and e["moves"] and
                 all(x in e.get("needs",[]) for x in e["moves"]),loc+": moves must use required flags")
        if kind=="combo":
            need(len(e["moves"])>=2 and e.get("optional") is True,loc+": advanced combo is optional")
        if allowed(e,set(w["initial"])|set(z.get("gives",[])),set()) and not e.get("optional"):
            open_pairs.add((a,b))
            if e["both"]:
                open_pairs.add((b,a))
    primary=p["primary"]
    need(isinstance(primary,list) and primary and primary[0]==p["entry"] and
         all(k in rooms for k in primary),at+".primary: start or room")
    for a,b in zip(primary,primary[1:]):
        need((a,b) in open_pairs,at+f".primary: unavailable initial crossing {a} -> {b}")
    if "exit" in p:
        target=p["ports"][p["exit"]]["room"]
        r=w["routes"][p["exit"]]
        need(primary[-1]==target and (r["src"]==zid or r.get("both")) and
             allowed(r,set(w["initial"])|set(z.get("gives",[])),set()),at+": primary exit blocked")


def audit(w,first,edges,limit):
    """Refine world states with the current room and persistent, zone-local releases.

    A global action can change the world only at its anchored room. Walk both directions
    explicitly. Find states with no future exit to a win by a reverse traversal.
    """
    plans=w["planning"]["plans"]
    places=[s for z in w["zones"].values() for s in z["infrastructure"]["places"]]
    report=dict(zones=len(w["zones"]),places=len(places),plans=len(plans),states=0,traps=0,details={})
    if not plans:
        return [],report
    conditions_at=defaultdict(list)
    active_at=defaultdict(list)
    objects_at=defaultdict(list)
    for i,p in plans.items():
        for k,e in p["links"].items():
            conditions_at[i,e["a"]].append((k,e,e["b"]))
            if e["both"]:
                conditions_at[i,e["b"]].append((k,e,e["a"]))
        for k,a in p["actions"].items():
            active_at[i,a["room"]].append((k,a))
        for k,node in p["objects"].items():
            objects_at[i,node].append((k,w["objects"][k]))
    start=(first,plans.get(first[0],{}).get("entry"),frozenset())
    detailed=defaultdict(list)
    with_items=bool(w.get("objects"))
    def flat(state):
        world,room,releases=state
        return (*world,room,releases)
    pending=deque([start])
    prev={start:None}
    parents=defaultdict(list)
    wins=set()
    used={k:defaultdict(set) for k in plans}
    available_world=set()
    required=frozenset(w["required"])

    def step(dst,verb):
        parents[dst].append(cur)
        if with_items:
            detailed[flat(cur)].append((verb,flat(dst)))
        if dst not in prev:
            prev[dst]=(cur,verb)
            pending.append(dst)

    while pending:
        if len(prev)>limit:
            report["states"]=len(prev)
            return [f"INCOMPLETE: layout state limit {limit}"],report
        cur=pending.popleft()
        world,room,released=cur
        zid,flags,visited=world
        p=plans.get(zid)
        if zid==w["goal"] and required==visited and (not p or room==p["primary"][-1]):
            wins.add(cur)
        if p:
            done=used[zid]
            done["rooms"].add(room)
            local={k for z,k in released if z==zid}
            for k,e,other in conditions_at[zid,room]:
                if allowed(e,flags,local):
                    done["links"].add(k)
                    step((world,other,released),f"{zid}:link:{k}")
            for k,a in active_at[zid,room]:
                if k not in local and allowed(a,flags,local):
                    done["actions"].add(k)
                    step((world,room,released|{(zid,k)}),f"{zid}:action:{k}")
            for k,o in objects_at[zid,room]:
                if allowed(o,flags,local):
                    done["objects"].add(k)
        for rid,nxt in edges.get(world,()):
            if p and p["ports"][rid]["room"]!=room:
                continue
            target=nxt[0]
            to_room=plans[target]["ports"][rid]["room"] if target in plans else None
            available_world.add(rid)
            step((nxt,to_room,released),rid)
    report["states"]=len(prev)
    good=set(wins)
    stack=list(wins)
    while stack:
        for parent in parents[stack.pop()]:
            if parent not in good:
                good.add(parent)
                stack.append(parent)
    errors=[]
    if not wins:
        errors.append("LAYOUT_NO_FINISH: internal routes prevent the world objective")
    if len(good)<len(prev):
        bad=next(s for s in prev if s not in good)
        path=[]
        node=bad
        while prev[node]:
            node,via=prev[node]
            path.append(via)
        report["traps"]=len(prev)-len(good)
        report["witness"]=path[::-1]
        errors.append(f"LAYOUT_TRAP {bad[0][0]}.{bad[1]} after {path[::-1][-8:]}, local={sorted(bad[2])}")
    lost={rid for rows in edges.values() for rid,_ in rows} - available_world
    if lost:
        errors.append("LAYOUT_BLOCKS_WORLD "+", ".join(sorted(lost)))
    for i,p in plans.items():
        for group in ("rooms","links","objects","actions"):
            missing=set(p[group])-used[i][group]
            if missing:
                errors.append(f"LAYOUT_UNREACHABLE {i}.{group}: {', '.join(sorted(missing))}")
        report["details"][i]={k:len(p[k]) for k in ("levels","rooms","links","ports","objects","actions")}
    if with_items and not errors:
        import contents
        controls={v["object"]:f"{i}:action:{k}" for i,p in plans.items()
                  for k,v in p["actions"].items() if "object" in v}
        locations={oid:node for p in plans.values() for oid,node in p["objects"].items()}
        problems,report["contents"]=contents.audit(w,flat(start),detailed,{flat(s) for s in good},
                                                  limit,rooms=locations,controls=controls)
        errors.extend("LAYOUT_"+s for s in problems)
    return errors,report
