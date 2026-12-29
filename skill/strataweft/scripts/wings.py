"""Optional room groups. Repeat a narrative relationship, not a fixed number of rooms."""
import library_data
from patterns import ROOMS, LINKS, PROGRAMS, label, pair

TECHNIQUES={
    "return":pair("Far-side release cuts the return to the entry / Запор на дальней стороне сокращает возвращение ко входу"),
    "compare":pair("Pair an early clue with later evidence / Сопоставьте раннюю подсказку с поздним свидетельством"),
    "drain":pair("Expose a side channel by lowering water locally / Откройте боковой канал местным спуском воды"),
    "key":pair("Show a locked recess before finding its seal / Покажите закрытую нишу до получения печати"),
    "drop":pair("Preview a one-way descent and a separate climb / Покажите спуск в один конец и отдельный подъём"),
    "lookout":pair("Climb to reinterpret a familiar landmark / Поднимитесь для нового взгляда на знакомый ориентир")
}


def assign(w,zid,plan):
    """Bind actual objects to a spatial role. Existing links own the anchor of their controls."""
    for k,o in w.get("objects",{}).items():
        if o["zone"]!=zid or k in plan["objects"]:
            continue
        route=o.get("trigger") or o.get("passage")
        plan["objects"][k]=plan["ports"][route]["room"] if route in plan["ports"] else {
            "rest_points":"heart","secret_walls":"spur","lore":"entry","charms":"spur","chests":"spur"
        }.get(o["kind"],"turn")


def extend(w,zid,p,focal):
    ru=w["language"]=="ru"
    z=w["zones"][zid]
    profile=w["planning"]["profiles"].get(zid,{})
    rooms,links,actions=p["rooms"],p["links"],p["actions"]
    def tr(r,e):
        return r if ru else e
    def side(src,k,kind,reason,link="passage",*,owner=None,tier=None):
        r=rooms[src]
        x,y=r["box"][:2]
        directions=[(-18,0),(18,0),(0,-18),(0,18)]
        if focal:
            directions=library_data.read("recipes")["geometry"].get(focal["form"],{}).get("adjacent",directions)
        for dx,dy in directions:
            px,py=x+dx,y+dy
            if all(abs(a["box"][0]-px)>=15 or abs(a["box"][1]-py)>=15 for a in rooms.values()):
                break
        else:
            raise ValueError(f"{zid}.{src}: no adjacent slot for {k}. Choose another branch or edit the sketch.")
        dims,name,rule=ROOMS[kind]
        rooms[k]=dict(level=tier or r["level"],kind=kind,name=label(name,ru),box=[px,py,*dims],use=reason,
                      cue=label(rule,ru),place=owner if owner else r.get("place"))
        size,_,clue=LINKS[link]
        links[k]=dict(a=src,b=k,kind=link,both=link!="drop",width=size[0],cue=label(clue,ru))
        return links[k]
    # Add a legible neighbour only for a second playable structure.
    tip="out"
    for n,place in enumerate(z["infrastructure"]["places"]):
        if place==focal or place["depth"] in ("trace","facade"):
            continue
        kinds=PROGRAMS[place["form"]].split()
        for m,typ in enumerate(kinds[:3 if place["depth"]=="full" else 2]):
            token=f"wing{n}_{m}"
            side(tip,token,typ,place["reading"] if m else place["trace"],"threshold" if not m else "door",
                 owner=place["id"])
            tip=token
    # Defaults are about observation. Do not invent new keys, drains or hazards.
    defaults=[]
    if focal and focal["depth"]=="full":
        defaults.append("lookout" if focal["form"]=="tower" else "compare")
        if p["variant"]=="loop" and "doors" not in z.get("review",{}).get("empty",{}):
            defaults.append("return")
    if not focal and z["landmark"] and len(p["ports"])>1:
        defaults.append("lookout")
    selected=profile.get("techniques",defaults)
    reasons=[]
    for technique in selected:
        reason=label(TECHNIQUES[technique],ru)
        reasons.append(reason)
        if technique=="return":
            if "doors" in z.get("review",{}).get("empty",{}):
                raise ValueError(f"{zid}: return conflicts with a deliberate absence of doors")
            end="turn"
            if p["variant"]=="rise":
                raise ValueError(f"{zid}: choose a same-level variant for the return latch")
            actions["unbar"]=dict(room=end,verb=tr("Снять засов","Slide the bar"),
                cue=tr("За решёткой виден вход.","The entrance is visible through the bars."),effect=reason)
            links["back"]=dict(a="entry",b=end,kind="return",both=True,width=2,cue=reason,requires=["unbar"])
        elif technique=="compare":
            side("out","comparison","inspection",z["secret"],"door")
            side("comparison","witness","recess",w["sites"][z["site"]]["trace"],"threshold")
        elif technique=="key":
            if {"keys","doors"} & z.get("review",{}).get("empty",{}).keys():
                raise ValueError(f"{zid}: key puzzle conflicts with an explicit refusal")
            side("entry","sealed","recess",reason,"lock")["requires"]=["seal"]
            actions["seal"]=dict(room="spur",verb=tr("Подобрать печать","Collect the seal"),
                cue=tr("Знак у входа повторён на рукояти.","The handle repeats the sign at the entrance."),
                effect=tr("Открывается ниша у входа.","Unlock the entry recess."))
        elif technique=="drain":
            if "switches" in z.get("review",{}).get("empty",{}):
                raise ValueError(f"{zid}: drain conflicts with an explicit refusal")
            side("turn","spill","channel",reason,"sluice")["requires"]=["sluice"]
            actions["sluice"]=dict(room="spur",verb=tr("Отвести воду","Divert water"),
                cue=tr("Метки уровня заканчиваются у привода.","Water marks end by the winding gear."),
                effect=tr("Откроется боковой водосброс.","Uncover the spillway."))
        elif technique=="drop":
            p["levels"]["below"]=dict(name=tr("Под настилом","Below the deck"),z=z["z"]-4)
            side("out","bed","landing",reason,"drop",tier="below")
            side("bed","toe","underpass",z["landmark"])
            links["climb"]=dict(a="toe",b="out",kind="stairs",both=True,width=2.4,
                cue=tr("Ряд опор ведёт обратно наверх.","A row of posts guides the climb."))
        elif technique=="lookout":
            tier="base" if rooms["out"]["level"]=="below" else "crest"
            if tier=="crest":
                p["levels"][tier]=dict(name=tr("Кромка","Crest"),z=max(v["z"] for v in p["levels"].values())+5)
            side("out","perch","lookout",reason+" · "+z["landmark"],"stairs",tier=tier)
    if reasons:
        p["note"]=" · ".join(reasons)
    # Where an existing wall already guards a reward, spatially realise that dependency.
    tail="spur"
    for n,(oid,room) in enumerate(list(p["objects"].items())):
        wall=w["objects"][oid]
        if wall["kind"]!="secret_walls" or wall.get("trigger") or wall.get("passage"):
            continue
        loot=[i for i in p["objects"] if oid in w["objects"][i]["after"]
              and not (w["objects"][i].get("passage") or w["objects"][i].get("trigger"))]
        if not loot:
            continue
        key=f"panel{n}"
        tail=room
        side(tail,key,"pocket",wall["effect"],"seam")["requires"]=[key]
        actions[key]=dict(room=tail,verb=wall["action"],effect=wall["effect"],cue=wall["hint"],object=oid,
                          needs=wall["needs"],blocks=wall["blocks"])
        for i in loot:
            p["objects"][i]=key
