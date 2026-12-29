"""Compile world-local references before layout. Snapshots keep the selected rules, not a live dependency."""
from copy import deepcopy
import library_data as data
import patterns
import motifs
import scene_catalog as catalog
import design
from inheritance import need, fields, plural, union, ident
from registry import digest, plain

SCOPES = {"eras": {"era"}, "cultures": {"culture", "belief"}, "regions":{"land"},
          "sites":{"culture","belief","myth","land"}, "zones":{"culture","belief","myth","land"}}


def sources():
    return {**design.library()["sources"], **data.read("sources")}


def signature():
    return digest([data.VERSION, catalog.inventory(), catalog.DEFAULTS, design.library()["rules"], data.read("templates"), data.read("roles"), data.read("recipes"), sources()])


def add_values(target, ids):
    # A manual profile and explicit constraints keep precedence.
    target["preset"] = union(list(ids) + plural(target.get("preset", [])))


def layers_for(source, base, zid):
    zone=source["zones"][zid]
    sid=zone["site"]
    site=source["sites"][sid]
    yield "eras",site["era"]
    for name,region in base.get("regions",{}).items():
        if zid in region.get("zones",[]):
            yield "regions",name
    for k in union(([site["builder"]] if site.get("builder") else [])+
                   base.get("sites",{}).get(sid,{}).get("cultures",[])+
                   base.get("zones",{}).get(zid,{}).get("cultures",[])):
        yield "cultures",k
    yield "sites",sid
    yield "zones",zid


def site_rules(source, key, base, profiles):
    """Retain rejected candidates as explanations. Never add an institution based on the period alone."""
    recipes=data.read("recipes")
    report={}
    plan=base["planning"]
    heritage=base["heritage"]
    spatial=base["design"]
    for zid,zone in source["zones"].items():
        site=source["sites"][zone["site"]]
        owners=list(layers_for(source,base,zid))
        ids=union([item for group,owner in owners for item in key.get(group,{}).get(owner,{}).get("use",[])])
        planrow=plan["profiles"].setdefault(zid,{})
        layers=[heritage.get(group,{}).get(owner,{}) for group,owner in owners]
        protected=set(planrow.get("reject",{}))
        flags=set(planrow.get("tags",[]))
        denied=set()
        for layer in layers:
            flags.difference_update(layer.get("remove",[]))
            flags.update(layer.get("tags",[]))
            denied.update(layer.get("forbid",[]))
        types=planrow.get("types") or next((v["types"] for v in reversed(layers) if "types" in v),
              motifs.infer(site["name"],site["use"]))
        candidates={}
        for profile_id in ids:
            for name in profiles[profile_id].get("suggest",[]):
                entry=patterns.PLACES[name]
                why=candidates.setdefault(name,{"from":[],"skip":[]})
                why["from"].append(profile_id)
                if name in protected or "empty" in planrow:
                    why["skip"].append("author")
                if not set(entry.families)&set(types):
                    why["skip"].append("function")
                why["skip"].extend(sorted(set(entry.requires)-flags))
                why["skip"].extend(sorted({name,*entry.traits,*entry.requires}&denied))
                why["skip"]=union(why["skip"])
        reasons=[]
        if planrow.get("pin"):
            origin=key.get("foundation",{}).get("answers",{}).get("place",{}).get("by","author")
            reasons.extend(origin+":"+n for n in planrow["pin"])
        if not planrow.get("pin") and "empty" not in planrow and not planrow.get("add") and zid not in plan["plans"]:
            eligible=[k for k,v in candidates.items() if not v["skip"] and
                      any(not s.startswith(("era.","land.")) for s in v["from"])]
            def rank(k):
                cue=patterns.SUBJECTS.get(k,"").split()
                words=(site["name"]+" "+site["use"]+" "+zone["name"]).casefold().split()
                return (-sum(w.startswith(tuple(cue)) for w in words),-len(candidates[k]["from"]),k)
            if eligible:
                winner=min(eligible,key=rank)
                planrow["pin"]=[winner]
                reasons.append("match:"+winner)
        chosen=next(iter(planrow.get("pin",[])),None)
        if chosen:
            if chosen in recipes["preferred"]:
                scope=base.setdefault("zones",{}).setdefault(zid,{})
                if not scope.get("preset") and "route" not in scope.get("values",{}):
                    scope.setdefault("values",{})["route"]=recipes["preferred"][chosen]
                    reasons.append("programme:"+chosen+"."+recipes["preferred"][chosen])
                elif chosen in recipes["preferred"] and not any("route" in catalog.PRESETS.get(id,{}) for id in plural(scope.get("preset",[]))):
                    scope.setdefault("values",{}).setdefault("route",recipes["preferred"][chosen])
            planrow.setdefault("types",list(patterns.PLACES[chosen].families))
            if chosen in recipes["roles"]:
                role=recipes["roles"][chosen]
                if role!="procession" or "belief.procession" in ids:
                    spatial.setdefault("authorities",{}).setdefault(zid,dict(role=role,reason=site["use"],work=site["trace"]))
        # A historical event or an authored plan has precedence over suggested spatial effects.
        events=[q for q,e in base.get("events",{}).items() if zid in e.get("zones",[]) or q in site.get("events",[])]
        options=union([o for ref in ids for o in recipes["motifs"].get(ref,[])])
        viable=[]
        if options and not events and zid not in plan["plans"] and "techniques" not in planrow:
            empty=set(zone.get("review",{}).get("empty",{}))
            viable=[o for o in options if not (o=="key" and {"doors","keys"}&empty or o=="return" and "doors" in empty)]
        report[zid]=dict(candidates=candidates,decisions=reasons,techniques=options,eligible=viable[:1])
    return report


def decode(source, profile):
    key = profile["knowledge"]
    fields(key,"version eras cultures sites regions zones events local foundation", "knowledge")
    need(key.get("version")==1, "knowledge.version = 1")
    from interview import check_local
    for k,v in key.get("local",{}).items():
        check_local(k,v)
    profiles = {**data.read("profiles"),**key.get("local",{})}
    base = deepcopy({k:v for k,v in profile.items() if k!="knowledge"})
    selection = {}
    provenance = {}
    plan = base.setdefault("planning",deepcopy(source.get("planning",dict(version=1,profiles={},plans={}))))
    heritage = base.setdefault("heritage",deepcopy(source.get("heritage",dict(version=1))))
    spatial = base.setdefault("design",{"version":1})
    for group, kinds in SCOPES.items():
        for ref,row in key.get(group,{}).items():
            at = group+"."+ref
            need(ref in (base if group=="regions" else source).get(group,{}),at+": missing target")
            fields(row, "use" + (" place access" if group=="zones" else ""), at)
            ids = row.get("use",[])
            need(isinstance(ids,list) and all(isinstance(s,str) for s in ids) and len(set(ids))==len(ids),at+": expected distinct keys")
            target = base.setdefault(group,{}).setdefault(ref,{})
            for k in ids:
                need(k in profiles and k.partition(".")[0] in kinds,at+": unknown or incompatible key "+str(k))
                entry = profiles[k]
                selection[k] = {**entry, "values":catalog.PRESETS.get(k,entry.get("values",{})),
                                "version":data.VERSION if k in catalog.PRESETS else digest(entry)[:16],
                                "status":entry.get("status","world-local")}
                if entry.get("tags") and group!="regions":
                    h=heritage.setdefault(group,{}).setdefault(ref,{})
                    h["tags"]=union(h.get("tags",[])+[t for t in entry["tags"] if t not in h.get("remove",[])])
            if ids:
                add_values(target,ids)
            provenance[at]=list(ids)
            if group!="zones":
                continue
            if "access" in row:
                need(row["access"] in catalog.PROPERTIES["access"].choices,at+": unknown access")
                current=target.setdefault("values",{}).setdefault("access",{"must":row["access"]})
                need(current in (row["access"],{"must":row["access"]}),at+": conflicting access decisions")
            if "place" in row:
                k=row["place"]
                need(isinstance(k,str) and k in patterns.PLACES,at+": unknown place "+str(k))
                place=patterns.PLACES[k]
                h=heritage.setdefault(group,{}).setdefault(ref,{})
                h.setdefault("types",[f for f in place.families if f in motifs.TYPES] or ["other"])
                pl=plan["profiles"].setdefault(ref,{})
                need(not pl.get("empty") and k not in pl.get("reject",{}),at+": rejected or absent place")
                pl["pin"]=union([k]+pl.get("pin",[]))
                provenance[at].append("place."+k)
    for ref, event in key.get("events",{}).items():
        need(ref in source["events"] and event in catalog.EVENTS,ref+": unknown historical change")
        local=base.setdefault("events",{}).setdefault(ref,{})
        need(local.setdefault("effect",event)==event,ref+": conflicting historical change")
        provenance["events."+ref]=["effect."+event]
    if "planning" in source:
        # Source plans own entrances, releases and selections. They may still accept visual profiles.
        need(plan==source["planning"],"planning: keep confirmed selections in authored profiles")
        report={}
    else:
        report=site_rules(source,key,base,profiles)
    for group in ("planning","heritage"):
        if group in source:
            need(base[group]==source[group],group+": reconcile these choices in the authored world first")
    scoped={zid:union([rule for group,ref in layers_for(source,base,zid)
                       for k in key.get(group,{}).get(ref,{}).get("use",[])
                       for rule in profiles[k].get("evidence",[])]) for zid in source["zones"]}
    return base, dict(version=data.VERSION, bindings=provenance, profiles=deepcopy(selection),motifs=scoped,
                      foundation=key.get("foundation"), library=signature(), selection=report)


def discoveries(furnish, context, config):
    """Suggest one contextual find, respecting explicit omissions and authored interactions."""
    import re
    w,r=furnish.w,furnish.r.dump()
    cues=data.read("recipes")["finds"]
    ru=w["language"]=="ru"
    def name(value):
        return value.split(" / ")[-1 if ru else 0]
    authorized="discoveries" not in config and "goal" not in config
    for zid,match in context["selection"].items():
        zone=w["zones"][zid]
        plan=w["planning"]["plans"][zid]
        structure=next((place for place in zone["infrastructure"]["places"]
                       if place.get("pattern") and place["depth"] in ("full","partial")),None)
        if not authorized or plan["source"]!="draft" or plan.get("locks") or not structure:
            match["find"]={"skip":"authored-or-no-room"}
            continue
        place=structure["pattern"]
        family=next((f for f in patterns.PLACES[place].families if f in cues),None)
        if not family:
            match["find"]={"skip":"no-family"}
            continue
        recipe=cues[family]
        room="room:"+zid+"."+recipe["slot"]
        if room not in r or r[room]["place"]!=structure["id"]:
            match["find"]={"skip":"no-compatible-room"}
            continue
        building=r["structure:"+zid+"."+structure["id"]]
        craft=r[building["decision"]]["values"].get("craft")
        row={**recipe,**recipe.get(craft,{})}
        kind=row["kind"]
        if kind in zone["review"]["empty"] or zone["contents"].get(kind):
            match["find"]={"skip":"empty-or-already-present","category":kind}
            continue
        if kind=="chests" and "chest" not in furnish.claimed[room]:
            # A chest marker without a physical chest is never considered a reward.
            name_id=zid+".room."+recipe["slot"]+".chest"
            chest="instance:"+name_id
            if chest not in r and chest not in furnish.matched:
                furnish.item(name_id,zid,room,"chest","family."+family)
            if "chest" not in furnish.claimed[room]:
                match["find"]={"skip":"omitted-or-no-clearance","category":kind}
                continue
        key="trace_"+re.sub("[^a-z0-9_]","_",zid)
        if key in config.get("discoveries",{}):
            key+="_"+digest(zid)[:8]
        permit="action:"+zid+".permit"
        needs=[permit] if recipe["slot"]=="spur" and permit in r else []
        details=dict(kind=kind,room=room,name=name(row["name"]),hint=name(row["hint"]),
                     reward=name(row["reward"]),why=structure["reading"],requires=needs)
        config.setdefault("discoveries",{})[key]=details
        match["find"]=dict(rule="family."+family,room=room,id="find:"+key,craft=craft,place=place)


def freeze(doc, context):
    r=doc["records"]
    world=doc["world"]
    catalog_rows=catalog.inventory()
    # Capture every realised building, including a second building in the same zone.
    for zid,zone in world["zones"].items():
        templates=["place."+v["pattern"] for v in zone["infrastructure"]["places"] if v.get("pattern")]
        target="zones."+zid
        context["bindings"][target]=union(context["bindings"].get(target,[])+templates)
    for refs in context["bindings"].values():
        for ref in refs:
            if ref.startswith(("effect.","place.")):
                context["profiles"][ref]=catalog_rows[ref]
    used={}
    displaced={}
    context["trace"]={}
    objects={}
    for key,record in r.items():
        template=record.get("template")
        if isinstance(template,str) and template in context["profiles"]:
            objects.setdefault(template,[]).append(key)
        if "decision" not in record:
            continue
        d=r[record["decision"]]
        for prop,why in d["why"].items():
            prefix,sep,profile=why["via"].partition("/preset.")
            if sep and profile in context["profiles"]:
                used.setdefault(profile,{}).setdefault(prop,[]).append(key)
                context["trace"].setdefault(key,{})[prop]=profile
            for ref in why.get("inputs",[]):
                candidate=ref.partition("/preset.")[2]
                if candidate in context["profiles"] and candidate!=profile:
                    examples=displaced.setdefault(candidate,{}).setdefault(prop,{})
                    via=why["via"]
                    if via not in examples:
                        examples[via]=dict(example=key,count=0,reason="constraint" if "excluded" in why else "priority")
                    examples[via]["count"]+=1
    context["used"]=used
    context["objects"]=objects
    # Capture only visual vocabulary used in this scene so it can be opened without the installed catalog.
    roles=data.read("roles")
    visual={name:{} for name in roles}
    for id,record in r.items():
        prefix,_,name=id.partition(":")
        keys={}
        if prefix=="structure":
            keys=dict(place=record["template"].partition(".")[2],program=record["form"])
        elif prefix in ("room","connection"):
            keys["link" if prefix=="connection" else "room"]=record["kind"]
        elif prefix=="variant":
            keys["type"]=record["typeRef"].partition(":")[2]
        for group,item in keys.items():
            if item in roles[group]:
                visual[group][item]=roles[group][item]
    context["roles"]=visual
    # Keep the subset consulted for the actual records. No lookup against a newer
    # installation is needed to explain a room, threshold, property or object.
    active={}
    for target,record in r.items():
        ids=[record.get("template"),*record.get("precedents",[])]
        if target.startswith("structure:"):
            ids.append("program."+record["form"])
        if target.startswith("instance:"):
            ids.append(r[record["variant"]]["typeRef"].replace(":",".",1))
        if record.get("decision"):
            ids.extend("property."+field for field in r[record["decision"]]["values"])
        for ref in ids:
            if ref in catalog_rows:
                active.setdefault(ref,[]).append(target)
    for zid,outcome in context["selection"].items():
        cue=outcome.get("find",{})
        if cue.get("id"):
            active.setdefault(cue["rule"],[]).append(cue["id"])
    context["rules"]={key:catalog_rows[key] for key in active if key not in context["profiles"]}
    context["targets"]=active
    context["styles"]={key.partition(".")[2]:next((data.read("recipes")["styles"][k] for k in reversed(refs)
        if k in data.read("recipes")["styles"]), "medieval") for key,refs in context["bindings"].items() if key.startswith("eras.")}
    context["coverage"]={}
    for k,profile in context["profiles"].items():
        values=profile.get("values",{})
        absent=set(values)-used.get(k,{}).keys()
        replaced=displaced.get(k,{})
        context["coverage"][k]=dict(applied={f:len(targets) for f,targets in used.get(k,{}).items()},
                  overridden=sorted(absent & replaced.keys()),notApplicable=sorted(absent-replaced.keys()),
                  displaced=replaced,realized=len(objects.get(k,[])))
    ctx={}
    for zid,z in world["zones"].items():
        site=world["sites"][z["site"]]
        groups=[group+"."+ref for group,ref in layers_for(world,doc["profile"],zid)]
        groups.extend("events."+k for k in union(site.get("events",[])+[
            event for event,row in doc["profile"].get("events",{}).items() if zid in row.get("zones",[])]))
        ctx[zid]=union([id for loc in groups for id in context["bindings"].get(loc,[])])
    context["zones"]=ctx
    context["climate"]={}
    for zid in ctx:
        zone=r["zone:"+zid]
        name=r[zone["decision"]]["values"].get("climate")
        if name:
            context["climate"][zid]={"id":name,"colors":data.read("recipes")["climate"][name]}
    for zid,outcome in context["selection"].items():
        picked=[p["id"] for p in world["zones"][zid]["infrastructure"]["places"]]
        outcome["picked"]=picked
        for ident,meta in outcome["candidates"].items():
            meta["label"]=" / ".join(patterns.PLACES[ident].name)
            if ident in picked:
                meta["skip"]=[]
            elif not meta["skip"]:
                meta["skip"].append("rank-or-author")
    for zid in world["zones"]:
        if zid not in context["selection"]:
            continue
        selection=context["selection"][zid]
        chosen=world["planning"]["profiles"][zid].get("techniques",[])
        selection["skippedTechniques"]={k:"scope-or-existing-plan" for k in selection["techniques"] if k not in chosen}
    refs=sources()
    records=[*context["profiles"].values(),*context["rules"].values()]
    context["sources"]={k:refs[k] for k in sorted({k for v in records for k in v.get("sources",[])})}
    doc["knowledge"]=plain(context)


def check(doc):
    meta=doc["knowledge"]
    for target,binding in meta["trace"].items():
        need(target in doc["records"],"knowledge: orphan object "+target)
        for prop,key in binding.items():
            need(target in meta["used"].get(key,{}).get(prop,[]),"knowledge: invalid property link "+prop)
    need(set(meta["zones"])==set(doc["world"]["zones"]), "knowledge: zone coverage")
    for refs in list(meta["zones"].values())+list(meta["bindings"].values()):
        need(set(refs)<=meta["profiles"].keys(),"knowledge: dangling library reference")
    entries={**meta.get("rules",{}),**meta["profiles"]}
    for key,row in entries.items():
        need(set(row.get("sources",[]))<=meta["sources"].keys(),key+": missing source")
    for key,targets in meta.get("targets",{}).items():
        need(key in entries and targets,key+": missing frozen definition")
        for target in targets:
            need(target in doc["records"] or target in doc["design"]["finds"],key+": missing recipient "+target)
        group,_,name=key.partition(".")
        if group in meta["roles"] and entries[key].get("representationRole"):
            need(meta["roles"][group].get(name)==entries[key]["representationRole"],key+": inconsistent 3D role")
    for template,objects in meta.get("objects",{}).items():
        need(template in meta["profiles"],template+": unknown template")
        for key in objects:
            need(doc["records"].get(key,{}).get("template")==template,key+": wrong template")
    for k,props in meta["used"].items():
        need(k in meta["profiles"],"knowledge: unknown profile "+k)
        for name,targets in props.items():
            for target in targets:
                need(target in doc["records"] and meta["trace"].get(target,{}).get(name)==k,
                     target+": missing property trace for "+name)
                d=doc["records"][doc["records"][target]["decision"]]
                need(d["why"][name]["via"].endswith("/preset."+k),target+": wrong property source")
    need(set(meta["coverage"])==set(meta["profiles"]),"knowledge: incomplete coverage")
    for key,record in doc["records"].items():
        if "decision" in record:
            for name,why in doc["records"][record["decision"]]["why"].items():
                owner=why["via"].partition("/preset.")[2]
                if owner and owner in meta["profiles"]:
                    need(meta["trace"].get(key,{}).get(name)==owner,key+": missing trace "+name)
        template=record.get("template")
        if template in meta["profiles"] and template:
            need(key in meta["objects"].get(template,[]),key+": missing template reference")
