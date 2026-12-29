"""Join authoring aids to executable records without counting aliases as extra knowledge."""
from collections import Counter, defaultdict
import library_data as data
import patterns
import motifs

# Report what can be inspected, rather than implying every property changes a mesh.
APPLICATIONS = {
    "grid": "street pattern / характер уличной сети",
    "streetWidth": "street envelope / ширина улицы",
    "access": "entry and permit / вход и пропуск",
    "court": "court plan / устройство двора",
    "route": "floor plan / планировка",
    "structure": "structural frame / несущая система",
    "roof": "roof envelope / кровля",
    "openings": "opening profile / форма проёмов",
    "bayWidth": "facade rhythm / ритм фасада",
    "material": "construction and prototype / конструкция и общий образец",
    "finish": "surface treatment / отделка",
    "symbol": "shared motif / общий знак",
    "display": "display form / способ показа",
    "ritual": "activity and furnishing / занятие и обстановка",
    "lighting": "light source / источник света",
    "craft": "fabrication / способ изготовления",
    "storage": "storage equipment / хранение",
    "seating": "seats / места для сидения",
    "clearance": "free space / свободное место",
    "density": "number of furnishings / количество предметов",
    "ground": "relief / рельеф",
    "climate": "climate / климат",
    "surface": "floor or ground / покрытие",
    "condition": "wear and history / сохранность и история",
    "obstacle": "barrier or release / препятствие или действие"
}


def index(rows):
    from planning import adjacent_families
    recipes=data.read("recipes")
    roles=data.read("roles")
    program_sources=defaultdict(set)
    type_sources=defaultdict(set)
    room_sources=defaultdict(set)
    def references(keys):
        return {s for k in keys if "family."+k in rows for s in rows["family."+k]["sources"]}
    # Sources on derived templates identify a design context, not archaeological proof.
    for key,place in patterns.PLACES.items():
        record=rows["place."+key]
        record["neighbours"]=list(adjacent_families(key))
        record["aliases"]=patterns.SUBJECTS.get(key,"").split()
        program_sources[place.form].update(record["sources"])
        for typ in record["items"]:
            type_sources[typ].update(record["sources"])
    for key in patterns.PROGRAMS:
        program=rows["program."+key]
        if not program["links"]:
            program["links"]=["threshold","corridor","arcade" if key in ("open","yard") else "door","passage"]
        program["sources"]=sorted(program_sources[key])
        for room in program["rooms"]:
            room_sources[room].update(program_sources[key])
    for key in patterns.ROOMS:
        room=rows["room."+key]
        room["sources"]=sorted(room_sources[key])
        for typ in room["furniture"]:
            type_sources[typ].update(room_sources[key])
    for key,row in rows.items():
        group,_,name=key.partition(".")
        if group in roles and name in roles[group]:
            row["representationRole"]=roles[group][name]
        if group=="family":
            row["find"]=recipes["finds"][name]
        if group=="type":
            row["sources"]=sorted(type_sources[name])
        if group=="detail":
            row["sources"]=sorted(references(row["requires"]))
        if group=="link":
            row["sources"]=recipes["movement"][recipes["linkTechniques"][name]]
        if group=="effect":
            row["sources"]=rows[row["related"]]["sources"]
        if group=="preset" and "knowledge."+name in rows:
            row["definition"]="knowledge."+name
            row["sources"]=rows[row["definition"]]["sources"]
        if group=="property":
            row.update(valueType="number" if row["unit"]=="H" else "enum",
                validation="0 < H <= 1000" if row["unit"]=="H" else "choices",
                priority=["must","allow","ban","prefer-latest","default","valid-fallback"],
                application=APPLICATIONS[name])
        if group=="knowledge":
            row["preset"]="preset."+name
            row["targets"]=sorted({t for k in rows[row["preset"]]["values"] for t in rows["property."+k]["targets"]})
        row.setdefault("sources",[])
        row.setdefault("status", "prompt" if row.get("mode")=="prompt" else "design")
        row["provenance"]="context" if row["sources"] else "external-note" if row.get("source") else "strataweft"
    return rows


def audit():
    """Validate semantic cross-links as well as JSON shapes."""
    from inheritance import Rules, need
    import knowledge
    import model
    import scene_catalog as c
    book=c.inventory()
    sources=knowledge.sources()
    engine=Rules(model.blank("Check","en"),{"version":1})
    rules=data.read("profiles")
    roles=data.read("roles")
    recipes=data.read("recipes")
    def refs(group,items,owner):
        missing={x for x in items if group+"."+x not in book}
        need(not missing, owner+": unresolved "+group+" "+str(sorted(missing)))
    for key,row in book.items():
        need(row["version"]==data.VERSION and row["consumer"],key+": version or consumer")
        need(set(row["sources"])<=sources.keys(),key+": missing source")
        if "related" in row:
            need(row["related"] in book,key+": invalid related rule")
        group,_,name=key.partition(".")
        if group=="place":
            refs("family",set(row["families"])-{"other"},key)
            refs("family",row["neighbours"],key)
            refs("type",row["items"],key)
        if group=="family" and row.get("object"):
            refs("type",[row["object"]],key)
        if group=="program":
            refs("link",row["links"],key)
            refs("room",row["rooms"],key)
        if group=="room":
            refs("type",row["furniture"],key)
        if group=="preset":
            engine._validate_layer({"values":dict(row["values"])},key,"")
        if group=="knowledge":
            refs("place",row.get("suggest",[]),key)
            need(" / " in row["label"] and " / " in row["trace"] and row["sources"] and row["targets"],key+": missing bilingual profile")
            need(set(row.get("evidence",[]))<=knowledge.design.library()["rules"].keys(),key+": evidence")
    for group,items in roles.items():
        need(set(items)=={k.split(".",1)[1] for k in book if k.startswith(group+".")},group+": incomplete visual vocabulary")
    for name,key in (("place","items"),("place","preferred"),("place","roles"),("link","linkTechniques"),
                     ("family","neighbours"),("family","finds"),("program","geometry"),("knowledge","styles"),("knowledge","motifs")):
        refs(name,recipes[key].keys(),key)
    for k,v in recipes["motifs"].items():
        refs("technique",v,k)
    need(all(v.get("url","").startswith(("https://","http://")) for v in sources.values()),"source URL")
    kinds=Counter(key.split(".",1)[0] for key in book)
    return dict(version=data.VERSION,entries=len(book),sources=len(sources),profiles=dict(Counter(k.split(".")[0] for k in rules)),
                groups=dict(kinds),prompts=sum(row.get("mode")=="prompt" for row in book.values()),
                provenance=dict(Counter(r["provenance"] for r in book.values())),
                roleCoverage={k:len(v) for k,v in roles.items()},signature=knowledge.signature())
