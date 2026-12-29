"""Portable, versioned snapshot and non-destructive change preview."""
from collections import defaultdict
import scene_catalog as catalog
from inheritance import need
from registry import World, SCHEMA, digest, plain
from scene_space import Assembler, prepare, space_key
from furnish import Furnisher, validate_components


def manifest():
    rows=catalog.inventory()
    return dict(version=catalog.VERSION, rules=digest([rows,catalog.DEFAULTS]), entries=len(rows))


def check_points(graph):
    w=graph.document["world"]
    plans=w["planning"]["plans"]
    for k,obj in w["objects"].items():
        point=graph.resolve("point:"+k)
        p=plans[obj["zone"]]
        need(point.data["parent"]==space_key("room",obj["zone"],p["objects"][k]),k+": wrong point owner")
        if obj["accuracy"]!="plan":
            continue
        anchor=obj["anchor"]
        if obj["mount"]=="anchor":
            need(p.get("anchors",{}).get(anchor)==p["objects"][k],k+": missing or displaced anchor")
        for field,owner in (("xyz","parent"),("stand","approach")):
            room=graph.resolve(point.data[owner])
            pos=[v-o for v,o in zip(obj[field],room.data["originH"])]
            need(all(-1e-5<=v<=h+1e-5 for v,h in zip(pos,room.data["sizeH"])),k+": outside "+field)
            if field=="stand":
                need(abs(pos[2])<1e-5,k+": stand must be on floor")
                for ref in graph.at.get(room.id,[]):
                    box=graph.resolve(ref).area()
                    need(not all(box[n]<pos[n]<box[n+3] for n in (0,1)),k+": blocked stand by "+ref)


def audit(graph):
    """Validate saved references without regenerating a single design."""
    counts=graph.check()
    w=graph.document["world"]
    need(set(w["zones"])==set(w["planning"]["plans"]), "missing zone plans")
    expected=set()
    def match(ref,edge,owners):
        expected.add(ref)
        d=graph.resolve(ref).data
        need([graph.resolve(d[s]).data["parent"] for s in ("a","b")]==owners,ref+": endpoint mismatch")
        need(edge["kind"]==d["kind"] and d["both"]==edge.get("both",d["source"]!="route"),ref+": direction or kind")
        for field in ("needs","blocks","sets","clears","requires","unless","moves"):
            need(edge.get(field,[])==d[field],ref+": changed "+field)
    for k,route in w["routes"].items():
        match("connection:world."+k,route,[space_key("room",z,w["planning"]["plans"][z]["ports"][k]["room"])
              for z in (route["src"],route["dst"])])
    for z,plan in w["planning"]["plans"].items():
        for k,e in plan["links"].items():
            match(space_key("connection",z,k),e,[space_key("room",z,e[s]) for s in ("a","b")])
        match(space_key("connection",z,"__approach"),{"kind":"path"},["street:"+z,"court:"+z])
        match(space_key("connection",z,"__entrance"),{"kind":"threshold"},["court:"+z,space_key("room",z,plan["entry"])])
        for k,room in plan["rooms"].items():
            node=graph.resolve(space_key("room",z,k)).data
            need(node["zone"]==z and node["place"]==room.get("place"),z+": invalid room placement")
    need(set(graph.of_kind["connection"])==expected,"missing or extra connection")
    for ref in graph.of_kind["instance"]:
        item=graph.resolve(ref).data
        original=item["origin"]
        site=w["sites"][original["site"]]
        need(original["era"]==site["era"] and original["culture"]==site.get("builder"),ref+": wrong origin")
        typ=graph.resolve(graph.resolve(item["variant"]).data["typeRef"])
        validate_components(item["components"],typ.data["capabilities"],w)
    check_points(graph)
    return counts


def compile_scene(source,profile=None,limit=100000):
    """No I/O except reading the bundled catalog. Never modify the inputs."""
    p=plain({"version":1} if profile is None else profile)
    need(isinstance(p,dict) and isinstance(source,dict),"expected world and scene profile objects")
    active = p
    if "knowledge" in p:
        import knowledge
        active, context = knowledge.decode(source,p)
    base={k:v for k,v in active.items() if k!="design"}
    w,rules,report,notices=prepare(source,base,limit,resolve_access="knowledge" in p,
        local=p.get("knowledge",{}).get("local"),suggestions=context["selection"] if "knowledge" in p else None)
    builder=Assembler(w,rules,notices)
    reg=builder.assemble()
    furnish=Furnisher(builder)
    furnish.fill((lambda: knowledge.discoveries(furnish,context,active["design"])) if "knowledge" in p else None)
    for k in rules.summary()["unused"]:
        notices.append("unused property: "+k)
    doc=plain(dict(schema=SCHEMA,source=digest(source),profile=p,catalog=manifest(),
                   world=w,records=reg.dump(),extensions=rules.summary(),
                   notices=sorted(set(notices+report["warnings"])),checks=report))
    if "design" in active:
        from design import compile_design
        compile_design(doc,active["design"],local_motifs=context["motifs"] if "knowledge" in p else None)
    if "knowledge" in p:
        knowledge.freeze(doc,context)
        knowledge.check(doc)
    doc["counts"]=audit(World(doc))
    doc["integrity"]=digest(doc)
    return doc


def load_scene(doc):
    need(isinstance(doc,dict) and doc.get("integrity")==digest({k:v for k,v in doc.items() if k!="integrity"}),
         "scene was edited or incomplete; keep edits, reconcile them in scene-profile.json before replacing")
    scene=World(doc)
    if "knowledge" in doc:
        import knowledge
        knowledge.check(doc)
    if doc["schema"]=="strataweft.scene/2":
        from design import validate
        validate(doc)
    need(audit(scene)==doc["counts"],"record counts changed")
    return scene


def dependents(records,roots):
    # Follow uses, not ownership upwards. A local lock must not invalidate the entire world.
    reverse=defaultdict(set)
    for ref,row in records.items():
        for field in ("parent","variant","instance","decision","original","appearance","predecessor",
                      "host","a","b","point","connection"):
            if field in row:
                reverse[row[field]].add(ref)
        for field in ("links","controls","effects"):
            for key in row.get(field,[]):
                reverse[key].add(ref)
        for change in row.get("history",[]):
            reverse[change["decision"]].add(ref)
    seen=set(roots)
    todo=list(roots)
    while todo:
        for ref in reverse[todo.pop()]-seen:
            todo.append(ref)
            seen.add(ref)
    return seen


def preview(before,after):
    old=before["records"] if before else {}
    new=after["records"]
    common=old.keys()&new.keys()
    changed={k:sorted(f for f in old[k].keys()|new[k].keys()
                      if f not in old[k] or f not in new[k] or old[k][f]!=new[k][f])
             for k in sorted(common) if old[k]!=new[k]}
    removed=old.keys()-new.keys()
    added=new.keys()-old.keys()
    touched=set(changed)|removed|added
    affected=dependents(old,touched)|dependents(new,touched)
    values={}
    for ref,fields in changed.items():
        if "decision" in fields:
            a=old[old[ref]["decision"]]["values"]
            b=new[new[ref]["decision"]]["values"]
            delta={k:[a.get(k),b.get(k)] for k in sorted(a.keys()|b.keys()) if a.get(k)!=b.get(k)}
            if delta:
                values[ref]=delta
    left=(before or {}).get("design",{})
    right=after.get("design",{})
    impact={k for k in left.keys()|right.keys() if right.get(k)!=left.get(k)}
    targets={key for key in left.get("finds",{}) if key not in right.get("finds",{})}
    previous=(before or {}).get("knowledge",{})
    current=after.get("knowledge",{})
    changed_profiles=sorted(k for k in previous.get("profiles",{}).keys()|current.get("profiles",{}).keys()
                            if previous.get("profiles",{}).get(k)!=current.get("profiles",{}).get(k))
    return dict(added=sorted(added),removed=sorted(removed),changed=changed,properties=values,dependent=sorted(affected-touched),
                **({"designChanged":sorted(impact)} if impact else {}),
                **({"knowledgeChanged":changed_profiles} if previous or current else {}),
                catalogChanged=bool(before and (before["catalog"]!=after["catalog"] or
                      previous.get("library")!=current.get("library"))),
                sourceChanged=bool(before and before["source"]!=after["source"]),
                profileChanged=bool(before and before["profile"]!=after["profile"]),
                review=sorted(targets|{k for k in removed if old[k].get("authored")}))
