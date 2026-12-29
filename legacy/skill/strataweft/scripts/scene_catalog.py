"""Portable vocabulary. Values here are semantic keys, never mesh or texture names."""
from dataclasses import dataclass, asdict
from pathlib import Path
import json
import motifs
import patterns
import wings

import library_data as data

VERSION = data.VERSION
BASE = Path(__file__).resolve().parent.parent
SCOPE = "region zone street court structure exterior facade surface interior level room connection instance".split()


@dataclass(frozen=True)
class Property:
    owner: str
    targets: tuple
    choices: tuple
    label: str
    unit: str = ""


def prop(owner, targets, values, label, unit=""):
    return Property(owner, tuple(targets.split()), tuple(values.split()), label, unit)


# Choices are ranked defaults. A blank in an authored record means unknown, not a style.
PROPERTIES = {
    "grid": prop("era", "region zone street", "woven radial orthogonal contour", "Street network / Сеть улиц"),
    "streetWidth": prop("era", "street", "", "Street width / Ширина улицы", "H"),
    "access": prop("culture", "street court connection", "shared procession service guarded", "Use / Доступ"),
    "court": prop("culture", "zone court", "square stepped covered ring", "Court / Двор"),
    "route": prop("era", "zone structure interior", "axis fork loop rise", "Traversal / Обход"),
    "structure": prop("era", "structure exterior facade", "shell masonry colonnade timber", "Construction / Конструкция"),
    "roof": prop("era", "structure exterior", "pitched vaulted ribbed flat", "Roof / Крыша"),
    "openings": prop("era", "facade", "arched slits ribbon framed", "Openings / Проёмы"),
    "bayWidth": prop("era", "facade", "", "Bay span / Шаг пролёта", "H"),
    "material": prop("era", "structure facade surface interior level room instance", "stone brick timber iron bronze ceramic glass basalt limestone clay reed", "Material / Материал"),
    "finish": prop("culture", "facade surface interior room instance", "plain incised painted glazed inlay", "Finish / Отделка"),
    "symbol": prop("culture", "facade interior instance", "none palm wave sun knot seal reed", "Emblem / Символ"),
    "display": prop("culture", "exterior interior", "none statue relief mark", "Commemoration / Памятник"),
    "ritual": prop("culture", "court interior room", "none reading offering vigil washing assembly", "Rite / Обряд"),
    "lighting": prop("era", "street court interior room", "daylight oil lantern electric", "Light / Освещение"),
    "craft": prop("era", "structure room instance", "hand cast modular turned", "Craft / Ремесло"),
    "storage": prop("era", "interior room", "panel sealed carved rack", "Storage / Хранение"),
    "seating": prop("culture", "court room", "bench stool none", "Seating / Сиденья"),
    "clearance": prop("culture", "room", "", "Use space / Место для действия", "H"),
    "density": prop("culture", "room court", "sparse standard abundant", "Furnishing / Наполнение"),
    "ground": prop("geography", "region zone street court surface", "level slope shore rock marsh", "Terrain / Рельеф"),
    "climate": prop("geography", "region zone exterior", "temperate wet dry frost coastal", "Climate / Климат"),
    "surface": prop("geography", "street surface", "slabs cobbles boards plates gravel", "Paving / Покрытие"),
    "condition": prop("event", "zone street court structure exterior facade surface interior level room connection instance", "intact damaged worn flooded frozen repaired overgrown", "Condition / Состояние"),
    "obstacle": prop("event", "street court connection", "none water debris locked ice", "Obstruction / Преграда"),
}

PRESETS = {
    "medieval": dict(grid="woven", streetWidth=3, court="square", route="loop", structure="masonry",
        roof="pitched", openings="slits", bayWidth=2.4, material="stone", lighting="oil", craft="hand",
        storage="panel", surface="cobbles"),
    "renaissance": dict(grid="radial", streetWidth=5, court="ring", route="axis", structure="colonnade",
        roof="vaulted", openings="arched", bayWidth=3.2, material="limestone", lighting="lantern", craft="turned",
        storage="carved", surface="slabs"),
    "technological": dict(grid="orthogonal", streetWidth=6, court="covered", route="fork", structure="shell",
        roof="ribbed", openings="ribbon", bayWidth=4.5, material="ceramic", lighting="electric", craft="modular",
        storage="sealed", surface="plates"),
    "pilgrims": dict(access="procession", ritual="offering", symbol="palm", finish="incised",
        display="statue", seating="bench", density="standard", clearance=0.7),
    "scribes": dict(access="guarded", ritual="reading", symbol="seal", finish="inlay", display="mark",
        seating="stool", density="abundant", clearance=0.8),
    "makers": dict(access="service", ritual="assembly", symbol="knot", finish="plain", display="relief",
        seating="none", density="sparse", clearance=1),
    "hills": dict(ground="slope", grid="contour", court="stepped", surface="slabs"),
    "shore": dict(ground="shore", climate="coastal", surface="boards"),
    "wet": dict(climate="wet", roof="pitched"),
    "plain": dict(ground="level", climate="temperate"),
}
DEFAULTS = dict(condition="intact", obstacle="none", access="shared", ritual="none",
                symbol="none", display="none", finish="plain", seating="bench",
                density="standard", clearance=0.7, grid="woven", streetWidth=3,
                court="square", material="stone", surface="slabs", storage="panel", craft="hand",
                lighting="daylight", structure="masonry", roof="pitched", openings="framed", bayWidth=3)

# Event templates affect only their assigned scopes. A flag is never fabricated.
EVENTS = {
    "flood": ("flooded", "water", "drain", "High water line / Полоса высокого уровня", "Lower the water / Отвести воду"),
    "collapse": ("damaged", "debris", "return", "Light through the rubble / Свет за завалом", "Release a bypass / Открыть обход"),
    "frost": ("frozen", "ice", "lookout", "Split reflection / Расколотое отражение", "Find a dry ledge / Найти сухой уступ"),
    "occupation": ("worn", "locked", "key", "Changed seal / Чужая печать", "Match a seal / Подобрать печать"),
    "restoration": ("repaired", "none", "compare", "New mortar / Свежий раствор", "Compare old joints / Сопоставить старые швы"),
    "abandonment": ("overgrown", "none", "compare", "Roots in a socket / Корни в пазу", "Trace a foundation / Прочитать контур фундамента"),
}
# Width, depth and height in hero heights. Optional capabilities are opt-in per instance.
FURNITURE = {
    "cabinet": ("Cabinet / Шкаф", (0.82,0.4,1.2), "case", "container lock conceals"),
    "chest": ("Chest / Сундук", (0.7,0.42,0.5), "coffer", "container lock"),
    "table": ("Table / Стол", (1.1,0.6,0.45), "trestle", "container inspect"),
    "bench": ("Bench / Скамья", (1.2,0.34,0.45), "seat", "rest"),
    "stool": ("Stool / Табурет", (0.34,0.34,0.45), "seat", "rest"),
    "statue": ("Statue / Статуя", (0.75,0.65,1.7), "effigy", "inspect switch"),
    "relief": ("Relief / Барельеф", (0.85,0.1,0.8), "panel", "inspect conceals"),
    "mark": ("Emblem / Знак", (0.45,0.04,0.45), "seal", "inspect"),
    "bowl": ("Ritual bowl / Обрядовая чаша", (0.4,0.4,0.35), "bowl", "inspect switch"),
    "basin": ("Basin / Купель", (1.2,0.8,0.6), "basin", "inspect switch"),
    "lectern": ("Lectern / Пюпитр", (0.64,0.43,0.8), "desk", "inspect"),
    "lamp": ("Light / Светильник", (0.24,0.16,0.35), "sconce", "switch"),
    "urn": ("Urn / Урна", (0.38,0.38,0.5), "vessel", "container"),
    "coffin": ("Sarcophagus / Саркофаг", (0.94,1.7,0.75), "slab", "container lock"),
    "rack": ("Rack / Стеллаж", (1.26,0.45,1.1), "shelves", "container"),
    "anvil": ("Anvil / Наковальня", (0.66,0.34,0.55), "block", "inspect"),
    "console": ("Console / Пульт", (0.8,0.5,0.8), "console", "switch inspect"),
    "winch": ("Winch / Лебёдка", (0.77,0.51,0.78), "drum", "switch"),
    "gauge": ("Gauge / Мерная рейка", (0.25,0.12,1.1), "post", "inspect"),
    "planter": ("Planter / Кадка", (0.58,0.54,0.58), "pot", "inspect"),
    "brazier": ("Brazier / Жаровня", (0.56,0.56,0.65), "firepan", "switch"),
    "barrier": ("Barrier / Заграждение", (1.25,0.35,0.75), "rail", "switch"),
    "bell": ("Bell / Колокол", (0.61,0.55,0.71), "bell", "switch"),
    "board": ("Notice board / Доска", (0.72,0.1,0.7), "panel", "inspect"),
    "marker": ("Unresolved / Не определено", (0.35,0.35,0.5), "labelled-volume", ""),
}

# These are proposals for rooms with usable floor space. Keep landings and tight paths free.
FITS = {
    "vestibule":"board", "threshold":"mark", "niche":"urn", "aisle":"lamp",
    "gallery":"relief", "arcade":"board", "court":"bench", "nave":"bench",
    "votive":"bowl", "vault":"coffin", "cist":"urn", "reading":"lectern",
    "stack":"rack cabinet", "records":"cabinet", "well":"basin", "recess":"chest",
    "inspection":"table", "hall":"bench", "stage":"lectern", "counter":"table",
    "porch":"board", "bay":"anvil", "rack":"rack", "control":"console",
    "channel":"gauge", "landing":"mark", "gate":"winch", "shelter":"bench",
    "lookout":"gauge", "bell":"bell", "terrace":"planter", "clearing":"planter",
    "junction":"board", "stairhall":"mark",
}
# Never force furniture onto open cliffs, shafts, drops or the floor of a passage.
CLEAR = {"outcrop","shaft","underpass","ledge","pocket"}
SHAPES = {
    "tombs":"urn", "shrine":"bowl", "forge":"anvil", "castle":"barrier", "mine":"winch",
    "archive":"cabinet", "market":"table", "hospital":"basin", "observatory":"gauge",
    "reservoir":"gauge", "colony":"board", "station":"rack", "beacon":"bell", "garden":"planter",
    "other":"mark",
}
DETAILS = {k+"_interior":v for k,v in SHAPES.items()}
DETAILS.update(urn_index="rack",urn_cells="urn",burial_slabs="coffin",spring_basin="basin",
               sealed_register="lectern",cremator_auto="console",cremation_hearth="brazier",
               founder_statue="statue",memory_frieze="relief",incised_border="mark",
               votive_lights="bowl",service_light="lamp")
# The remaining motifs modify a surface rather than multiplying physical objects.
SURFACES = {
    "absent_panel":"recess", "repair_seam":"joint", "entry_collar":"rim", "snow_posts":"posts",
    "salt_skin":"patina", "water_marks":"tide-line", "dust_lip":"lip", "drip_edge":"drip",
    **{k+"_exterior":"frontage."+k for k in SHAPES}
}
def _register():
    t = data.read("templates")
    data.extend(FURNITURE, {k:(v["name"], tuple(v["size"]), v["shape"], " ".join(v["capabilities"]))
                           for k,v in t["objects"].items()})
    data.extend(FITS, {k:" ".join(v["objects"]) for k,v in t["rooms"].items()})
    for key, row in t["details"].items():
        data.extend(DETAILS if row["side"]=="interior" else SURFACES, {key:row["representation"]})
    data.extend(EVENTS, {k:tuple(v[f] for f in ("state","obstacle","technique","trace","action"))
                          for k,v in t["effects"].items()})
    data.extend(PRESETS, {k:{**PRESETS.get(v.get("base"),{}), **v.get("values",{})}
                          for k,v in data.read("profiles").items() if "base" in v or v.get("values")})


_register()

# The writing prompts stay prose. Connections lead to actual consumers; no code evaluation.
HINTS = {
    "myth": "history", "culture": "cultures", "event": "events", "site": "sites",
    "land": "regions", "route": "routes", "gate": "conditions", "read": "wayfinding"
}
PROMPTS = {
    "myth.debt":"event.reform", "myth.remains":"detail.repair_seam", "myth.cycle":"event.bloom",
    "myth.names":"site.archive", "myth.pact":"gate.trust", "myth.echo":"technique.compare",
    "culture.guild":"preset.makers", "culture.pilgrims":"preset.pilgrims", "culture.nomads":"place.camp",
    "culture.empire":"place.citadel", "culture.refuge":"place.refuge", "culture.division":"place.court",
    "event.flood":"effect.flood", "event.schism":"effect.occupation", "event.siege":"effect.collapse",
    "event.drought":"place.cistern", "event.exodus":"effect.abandonment", "event.reform":"effect.restoration",
    "event.bloom":"place.grove", "event.revolt":"effect.occupation",
    "land.caldera":"preset.hills", "land.gorge":"technique.lookout", "land.delta":"preset.shore",
    "land.karst":"place.cavern", "land.plateau":"preset.plain", "land.reef":"place.reef",
    "route.lift":"link.lift", "route.latch":"technique.return", "route.drop":"technique.drop",
    "route.bridge":"technique.lookout", "route.service":"technique.key","route.ferry":"preset.shore",
    "route.memory":"technique.compare", "route.portal":"link.portal", "route.stack":"program.tower", "route.fork":"program.archive",
    "gate.key":"technique.key","gate.skill":"link.combo","gate.water":"technique.drain",
    "gate.knowledge":"technique.compare","gate.trust":"place.council","gate.cost":"place.toll",
    "gate.window":"place.lantern","gate.parallel":"technique.return","read.frame":"technique.lookout",
    "read.pause":"room.shelter","read.scar":"detail.repair_seam","read.echo":"technique.compare",
    "read.palette":"property.material","read.absence":"detail.absent_panel","read.parallax":"room.lookout",
    "read.secret":"link.seam",
}


# Transferable observations only. Context, rejection and a safe alternative travel with each rule.
PRECEDENTS = {
    "lift": dict(related="link.lift",source="https://darksouls.wikidot.com/firelink-shrine",
                 kinds=["lift"],test="gated-height",when="Different elevations and a known unlock",
                 reject="No supplied power, flag or control",fallback="Keep authored ascent"),
    "latch": dict(related="technique.return",source="https://bloodborne.wikidot.com/central-yharnam",
                  kinds=["return"],test="far-release",when="A visible gate with another way to its far side",
                  reject="No release at far end",fallback="Keep the original loop"),
    "vertical": dict(related="link.stairs",source="https://blog.playstation.com/2018/07/13/interview-miyazaki-on-the-limbs-and-lore-of-sekiro-shadows-die-twice",
                    kinds=["stairs","ramp","jump","combo","dash"],test="two-landings",when="Two levels with landings",
                    reject="Unproven movement",fallback="Use pedestrian access or mark optional"),
    "reveal": dict(related="technique.compare",source="https://blog.playstation.com/2026/12/02/how-the-design-of-queens-domain-created-a-vast-secret-filled-world/",
                   kinds=["seam","return","passage"],test="landmark",when="An early landmark and a later clue or return",
                   reject="No cue or landmark",fallback="Keep a clue without opening a route"),
}


def precedents(kind,edge,plan,start,end,zone):
    results=[]
    for key,row in PRECEDENTS.items():
        if kind not in row["kinds"]:
            continue
        test=row["test"]
        if test=="gated-height":
            ok=start!=end and (edge.get("needs") or edge.get("requires"))
        elif test=="far-release":
            ok=edge.get("both") and any(plan["actions"][k]["room"]==edge["b"] for k in edge.get("requires",[]))
        elif test=="two-landings":
            ok=start!=end and (kind in ("stairs","ramp") or
                               edge.get("moves") and set(edge["moves"])<=set(edge.get("needs",[])))
        else:
            ok=(zone["landmark"] and edge.get("cue") and
                (kind in ("seam","return") or edge.get("b") in ("witness","comparison")))
        if ok:
            results.append("precedent."+key)
    return sorted(results)


def inventory():
    """One address space for authoring, inspection and composition."""
    rows = {"precedent."+k:dict(consumer="connection",**v) for k,v in PRECEDENTS.items()}
    for line in (BASE/"references"/"catalog.md").read_text(encoding="utf-8").splitlines():
        if line.startswith("- "):
            key, _, text = line[2:].partition(" · ")
            group, name = key.split(".",1)
            related = "detail."+name+"_interior" if group=="site" else PROMPTS[key]
            rows[key] = dict(consumer=HINTS[group], mode="prompt", text=text, related=related)
    for key, opt in motifs.LIBRARY.items():
        rows["detail."+key] = dict(consumer="setting", **asdict(opt),
            representation=DETAILS.get(key) or SURFACES[key])
    for key, rule in patterns.PLACES.items():
        rows["place."+key] = dict(consumer="planning", **asdict(rule), related="program."+rule.form)
    for key, values in patterns.PROGRAMS.items():
        rows["program."+key] = dict(consumer="layouts", rooms=values.split(), links=patterns.PROGRAM_LINKS.get(key,[]))
    for prefix, group in (("room",patterns.ROOMS),("link",patterns.LINKS)):
        for key,(size,label,rule) in group.items():
            rows[prefix+"."+key] = dict(consumer="layouts",size=size,label=label,rule=rule)
            if prefix=="room":
                rows[prefix+"."+key]["furniture"] = FITS.get(key,"").split()
    for key,text in wings.TECHNIQUES.items():
        rows["technique."+key] = dict(consumer="wings",label=text)
    for key, spec in PROPERTIES.items():
        rows["property."+key] = dict(consumer="inheritance",**asdict(spec))
    for key, values in PRESETS.items():
        rows["preset."+key] = dict(consumer="inheritance",values=values)
    for key,(state,obstacle,technique,cue,action) in EVENTS.items():
        rows["effect."+key] = dict(consumer="history",condition=state,obstacle=obstacle,
                                  related="technique."+technique,cue=cue,action=action)
    for key,(name,size,shape,cap) in FURNITURE.items():
        rows["type."+key] = dict(consumer="furnish",label=name,sizeH=size,shape=shape,capabilities=cap.split())
    for key,row in data.read("profiles").items():
        rows["knowledge."+key] = dict(consumer="knowledge", version=VERSION, **row)
    families=data.read("templates")["families"]
    recipes=data.read("recipes")
    for key,cues in motifs.TYPES.items():
        titles=motifs.LIBRARY[key+"_interior"].describe
        default=dict(cues=cues.split(), label=titles("en")[0]+" / "+titles("ru")[0],
                     object=SHAPES.get(key), sources=recipes["sources"].get(key,[]))
        rows["family."+key]=dict(consumer="setting", version=VERSION, **families.get(key,default))
    for key,row in rows.items():
        row.setdefault("version",VERSION)
        group,_,short=key.partition(".")
        if group=="place":
            row["sources"]=sorted({item for name in row["families"]
                 for item in rows.get("family."+name,{}).get("sources",recipes["sources"]["other"])})
            row["items"]=recipes["items"].get(short,[])
        if group=="technique":
            row["sources"]=recipes["movement"][short]
    for key,row in rows.items():
        if "related" in row and row["related"] not in rows:
            raise ValueError(f"{key}: unknown rule {row['related']}")
    from catalog_index import index
    return dict(sorted(index(rows).items()))
