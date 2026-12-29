"""Bilingual author interview. A saved choice is never inferred again on resume."""
from copy import deepcopy
import re
from foundation import (explicit, access_facts, SITE_TEXT, IMPACTS, address, base_key,
                        connections, drafts, suggest_beliefs)
import unicodedata
import library_data as data
from inheritance import need, fields, ident, union
import patterns
import motifs
import scene_catalog as catalog
from registry import digest

QUESTIONS = {
    "truth": ("Что произошло в действительности, а что осталось преданием?",
              "Which part really happened, and which is a tradition?"),
    "era": ("Какие эпохи оставили постройки и инструменты?", "Which eras left buildings and tools?"),
    "culture": ("Кто строит, оплачивает и обслуживает это место?", "Who builds, pays for and maintains the site?"),
    "belief": ("Какие верования, обряды или светские правила влияют на быт?", "Which beliefs, rites or civic rules shape everyday life?"),
    "myth": ("Какой след рассказа должен встретиться игроку?", "What trace of the story should the player find?"),
    "event": ("Что изменило назначение, сохранность или доступ?", "What changed the use, condition or access?"),
    "land": ("Что ограничивает застройку и подходы?", "Which terrain constrains construction and approaches?"),
    "place": ("Какие места станут игровыми зонами и почему?", "Which sites should become playable zones and why?"),
    "access": ("Кому доступно боковое крыло?", "Who can enter the side wing?"),
    "movement": ("Как перемещается герой и чего от него нельзя требовать?", "How does the protagonist move, and what must never be required?"),
    "goal": ("Что игрок должен узнать или изменить в конце пути?", "What should the player learn or change at the destination?")
}
DEFAULTS = dict(era="era.medieval",culture="culture.council",belief="belief.secular",myth="myth.echo",
                land="land.plain",event="none",place="place.forum",access="shared")
ACCESS = {"shared":"Open to visitors / Открыто для посетителей","guarded":"Permit for the side wing / Крыло по пропуску",
          "service":"Staff circulation / Служебный проход","procession":"Procession / Шествие"}
EVENT_WORDS = {
    "flood":"flood затоп наводнен", "collapse":"collapse обруш обвал", "frost":"freeze мороз замёрз",
    "occupation":"occupation invasion вторжен оккупац", "restoration":"restoration реставрац",
    "abandonment":"abandon заброш", "fire":"fire пожар", "resettlement":"resettle переселен",
    "blackout":"blackout обесточ", "diversion":"diversion отведен отвели", "partition":"partition раздел",
    "subsidence":"subsidence просадк", "reform":"reform реформ", "quarantine":"quarantine карантин",
    "excavation":"excavation раскоп", "vigil":"vigil бдение"
}
IMPACT = dict(era="construction materials light equipment", culture="sponsor court furnishing",
              belief="ritual symbol thresholds", myth="trace landmark", land="surface network relief",
              event="condition obstacle controls", place="buildings rooms connections",
              access="permission doorway detour", truth="recorded history", movement="route constraints",goal="destination")
TEXT={"truth","goal","movement"}
OPTIONAL={"belief","myth","event"}
SINGLE={"access","land"}


def translated(s,lang):
    parts=s.split(" / ",1)
    return parts[-1] if lang=="ru" else parts[0]


def tokens(s):
    return re.findall(r"[^\W\d_]+",unicodedata.normalize("NFC",s.casefold()).replace("ё","е"))


def matches(words,cues):
    return sorted({w for w in words if any(w.startswith(c.casefold().replace("ё","е")) for c in cues)})


def propose(story,lang="ru",rejected=(),local=None):
    """Candidate sources are explicit. A word match alone does not grant an ability or adopt a belief."""
    words=set(tokens(story))
    results={k:[] for k in DEFAULTS}
    defs={**data.read("profiles"),**(local or {})}
    def offer(key,score,label,reason,matched,source):
        group=key.partition(".")[0]
        if score>0 and key not in rejected:
            results[group].append(dict(id=key,score=score,label=translated(label,lang),reason=translated(reason,lang),
                                       matched=matched,via=source))
    recommendations={}
    for key,rule in defs.items():
        hit=matches(words,rule.get("cues",[]))
        if hit and key not in rejected:
            offer(key,4*len(hit),rule["label"],rule["trace"],hit,"story")
            for place in rule.get("suggest",[]):
                recommendations.setdefault(place,[]).append(key)
    families=motifs.infer(story,"")
    for key,p in patterns.PLACES.items():
        hit=matches(words,patterns.SUBJECTS.get(key,"").split())
        # Explicit nouns outrank related programmes. A broad family alone is never enough.
        via=recommendations.get(key,[])
        if not (hit or via):
            continue
        score=(12 if hit else 0)+len(hit)*2+len(via)+3*bool(set(families)&set(p.families))
        offer("place."+key,score," / ".join(p.name)," / ".join(p.reading),hit,via or ["story"])
    for key,cues in EVENT_WORDS.items():
        hit=matches(words,cues.split())
        row=catalog.EVENTS[key]
        offer("event."+key,4*len(hit),row[3],row[4],hit,"story")
    # Offer a secular alternative even when the story sounds like a pilgrimage.
    for key in ("belief.secular","belief.witness","belief.hospitality"):
        if not any(r["id"]==key for r in results["belief"]):
            rule=defs[key]
            offer(key,1,rule["label"],rule["trace"],[],"alternative")
    for k,v in ACCESS.items():
        if k not in rejected:
            results["access"].append(dict(id=k,label=translated(v,lang),score=1,matched=[],via="alternative",
                                      reason=translated({"guarded":"Collect a pass at entry / Допуск выдают у входа",
                                      "shared":"Visit without a pass / Пропуск не нужен",
                                      "service":"Use the service passage / Ведёт служебный проход",
                                      "procession":"Keep the central lane open / Центр остаётся свободным"}[k],lang)))
    return {k:sorted(rows,key=lambda r:-r["score"]) for k,rows in results.items()}


def new(story,lang="ru",title=None):
    need(lang in ("en","ru") and isinstance(story,str) and story.strip(), "story and language required")
    return dict(version=1,language=lang,title=title or ("Новый мир" if lang=="ru" else "New world"),
                story=story.strip(),seed=int(digest([story.strip(),lang,title])[:7],16),reopened=[],answers={},local={},rejected={},sites={},changes=[],approved=None)


def validate_choice(k,values,local):
    need(k in QUESTIONS,k+": unknown subject")
    need(isinstance(values,list) and values and all(isinstance(v,str) and v.strip() for v in values)
         and len(set(values))==len(values),k+": expected non-empty distinct choices")
    if k in SINGLE|TEXT:
        need(len(values)==1,k+": only one value")
    if k in TEXT:
        return
    if k in OPTIONAL and values==["none"]:
        return
    allowed={"access":ACCESS,"event":{"event."+a for a in catalog.EVENTS},
             "place":{"place."+a for a in patterns.PLACES}}.get(k)
    if k=="place":
        need(len({address(v)[1] for v in values})==len(values), "place: give each zone a distinct @id")
    for val in values:
        if k=="place":
            val=base_key(val)
        known=val in allowed if allowed is not None else (
            val.startswith(k+".") and (val in data.read("profiles") or val in local))
        need(known,k+": unknown key "+val)
    if k=="belief":
        need("belief.secular" not in values or len(values)==1,"belief: use separate communities for incompatible choices")


def decide(state,k,values,by="author",reason=""):
    validate_choice(k,values,state["local"])
    need(by in ("author","delegated","story"), "unknown author")
    need(not ({base_key(v) for v in values}&state["rejected"].keys()),k+": restore rejected decision first")
    if k in state.get("reopened",[]):
        state["reopened"].remove(k)
    old=state["answers"].get(k)
    entry=dict(values=values,by=by,reason=reason)
    if old==entry:
        return
    if old:
        state["changes"].append(dict(field=k,before=old,after=entry,impact=IMPACT[k].split()))
    state["answers"][k]=entry
    state["approved"]=None


def shortlist(state):
    lang=state["language"]
    rows=propose(state["story"],lang,state["rejected"],state["local"])
    chosen=state["answers"]
    definitions={**data.read("profiles"),**state["local"]}
    # Answers can change which places are a fit even if their names were never spoken.
    active={v for topic,ans in chosen.items() if topic in ("era","culture","belief","land","myth")
            for v in ans["values"] if v in definitions}
    candidates={row["id"][6:]:row for row in rows["place"]}
    for key in sorted(active):
        for place in definitions[key].get("suggest",[]):
            if "place."+place in state["rejected"]:
                continue
            rule=patterns.PLACES[place]
            row=candidates.setdefault(place,dict(id="place."+place,score=0,matched=[],via=[],
                label=patterns.label(rule.name,lang=="ru"),reason=patterns.label(rule.reading,lang=="ru")))
            row["score"]+=3
            row["via"]=union(row["via"]+[key])
    capabilities={v for key in active for v in definitions[key].get("tags",[])}
    for topic in ("era","culture","belief","land","myth"):
        if topic not in chosen and rows[topic]:
            capabilities.update(definitions[rows[topic][0]["id"]].get("tags",[]))
    for place,row in candidates.items():
        row["missing"]=sorted(set(patterns.PLACES[place].requires)-capabilities-set(state["sites"].get(place,{}).get("tags",[])))
    rows["place"]=sorted(candidates.values(),key=lambda r:(bool(r["missing"]),-r["score"]))
    values=chosen.get("place",{}).get("values",[])
    places=[address(k)[0] for k in values] or [address(r["id"])[0] for r in rows["place"] if r["matched"]][:3]
    if not places and rows["place"]:
        places=[address(rows["place"][0]["id"])[0]]
    for key,place in suggest_beliefs(places):
        if key in state["rejected"]:
            continue
        rule=data.read("profiles")[key]
        previous=next((r for r in rows["belief"] if r["id"]==key),None)
        if previous and previous["score"]>1:
            continue
        if previous:
            rows["belief"].remove(previous)
        rows["belief"].append(dict(id=key,label=translated(rule["label"],lang),score=3,matched=[],
            via=["place."+place],reason=patterns.label(patterns.PLACES[place].name,lang=="ru")+" — "+translated(rule["trace"],lang)))
    rows["belief"].sort(key=lambda r:-r["score"])
    return rows


def defaults(state,rows):
    ru=state["language"]=="ru"
    fallback={**DEFAULTS,"truth":"Истина пока неизвестна" if ru else "Truth still unknown",
              "movement":"Ходьба и ступени, без обязательных прыжков" if ru else "Walk and climb stairs without required jumps",
              "goal":"Сверить два свидетельства" if ru else "Compare two accounts"}
    result={}
    rejected=state["rejected"]
    for k,v in fallback.items():
        permitted=[row["id"] for row in rows.get(k,[]) if not row.get("missing")]
        if not permitted and v not in rejected:
            permitted=[v]
        if not permitted and k in OPTIONAL:
            permitted=["none"]
        result[k]=permitted[:1]
    known=explicit(state["story"])
    result.update({k:v for k,v in known.items() if k not in state.get("reopened",[]) and not set(v)&rejected.keys()})
    result.update({k:v["values"] for k,v in state["answers"].items()})
    if "access" not in known and "access" not in state["answers"]:
        for k in result["culture"]+result["belief"]+result["myth"]:
            v=catalog.PRESETS.get(k,{}).get("access")
            if v and v not in state["rejected"]:
                result["access"]=[v]
    return result


def delegate(state,keys):
    """Freeze delegated choices. A later change in the library cannot re-decide them."""
    rows=shortlist(state)
    proposed=defaults(state,rows)
    for k in QUESTIONS:
        if k in state["answers"] or k not in keys:
            continue
        candidate=proposed[k]
        if not candidate or set(candidate)&state["rejected"].keys():
            continue
        decide(state,k,candidate,"delegated","Strataweft "+data.VERSION)


def check_local(key, row):
    group,_,name=key.partition(".")
    need(group in {"era","land","culture","belief","myth"} and ident(name) and name.startswith("local_"),
         "definition: use era.local_name, culture.local_name, land.local_name, myth.local_name or belief.local_name")
    fields(row,"label trace cues values suggest sources tags",key)
    need(all(isinstance(row.get(k),str) and row[k].strip() for k in ("label","trace")),key+": name and trace required")
    need(isinstance(row.get("values"),dict) and row["values"],key+": properties required")
    for field in ("cues","suggest","sources","tags"):
        need(isinstance(row.get(field,[]),list) and all(isinstance(x,str) and x for x in row.get(field,[])),key+": "+field)
    need(set(row.get("suggest",[]))<=patterns.PLACES.keys(),key+": unknown place")
    import knowledge
    need(not set(row.get("sources",[]))-knowledge.sources().keys(),key+": unknown source, use an empty list for an original author choice")
    from inheritance import Rules
    from model import blank
    Rules(blank("local","en"),{"version":1})._validate_layer({"values":row["values"]},key,"")


def review(state):
    import knowledge
    fields(state,"version language title story answers local rejected sites changes approved reopened seed", "foundation")
    need(state["version"]==1 and state["language"] in ("ru","en"), "foundation: version or language")
    lang=state["language"]
    seed=state.get("seed",int(digest(state["story"])[:7],16))
    need(type(seed) is int and 0<=seed<2**31, "foundation: invalid seed")
    ru=lang=="ru"
    def tr(a,b):
        return a if ru else b
    need(isinstance(state["story"],str) and state["story"].strip() and isinstance(state["title"],str) and state["title"].strip(),"foundation: story and title required")
    for key,row in state["local"].items():
        check_local(key,row)
    for k,v in state["answers"].items():
        validate_choice(k,v["values"],state["local"])
        need(v["by"] in ("story","delegated","author"),k+": unknown decision source")
        need(not {base_key(value) for value in v["values"]}&state["rejected"].keys(),k+": both rejected and selected")
    choices=shortlist(state)
    proposal=defaults(state,choices)
    profiles={**data.read("profiles"),**state["local"]}
    questions=[]
    issues=[]
    for k,labels in QUESTIONS.items():
        if k in state["answers"]:
            continue
        options=choices.get(k,[])
        question=labels[0 if ru else 1]
        if k=="access" and len(access_facts(state["story"]))>1:
            question=tr("Где свободный вход, а какое крыло требует пропуск?","Where is access free and which wing needs a permit?")
        if k=="belief":
            if not any(r["id"]=="belief.secular" for r in options[:3]):
                options=options[:2]+[r for r in options if r["id"]=="belief.secular"]
            if options and options[0]["matched"]:
                top=options[0]
                cues=profiles[top["id"]].get("cues",[])
                noun=next((w for cue in cues for w in top["matched"] if w.startswith(cue)),top["matched"][0])
                question=tr("Что означает упоминание «","What does “")+noun+tr(
                    "» для жителей? Есть ли связанный обряд или это местное название?",
                    "” mean to residents? Is there an associated rite or is it a local name?")
        if k=="event" and "era" in state["answers"] and len(state["answers"]["era"]["values"])>1:
            question=tr("Что пережило смену эпох и что перестроили?","What survived the change of eras and what was rebuilt?")
        if k=="place" and options:
            if not any(not o.get("missing") for o in options):
                options=options[:2]
            question=tr("Что из перечисленного станет самостоятельной зоной, а что войдёт в её состав?",
                        "Which places should be zones and which should be buildings inside them?")
        questions.append(dict(key=k,question=question,propose=proposal[k],choices=options[:3],
                       impact=IMPACT[k].split(),consequence=IMPACTS[k] if ru else IMPACT[k],optional=k in OPTIONAL))
    for k,values in explicit(state["story"]).items():
        decision=state["answers"].get(k)
        if decision and decision["values"]!=values and (not decision.get("reason") or decision["by"]!="author"):
            issues.append(k+tr(" — ответ расходится с текстом. Запишите причину исключения.",
                              " conflicts with the story. Give a reason for the exception."))
    sites={}
    addresses=[address(key) for key in proposal["place"]]
    for key in state["sites"]:
        need(key in [alias for _,alias in addresses],key+": local override has no selected site")
    for name,zid in addresses:
        row=state["sites"].get(zid,{})
        resolved={k:proposal[k] for k in ("land","era","culture","belief","access","myth","event")}
        for k,values in row.items():
            if k in SITE_TEXT:
                need(len(values)==1 and isinstance(values[0],str) and values[0].strip(),zid+": expected text")
                continue
            if k=="tags":
                need(isinstance(values,list) and all(ident(x) for x in values),"site tags")
                continue
            need(k in resolved or k=="contains",zid+": unknown site override "+k)
            validate_choice("place" if k=="contains" else k,values,state["local"])
            need(not {base_key(v) for v in values}&state["rejected"].keys(),zid+": rejected assignment")
            if k!="contains":
                resolved[k]=values
        inner=row.get("contains",[])
        need(all("@" not in k and k!="place."+name for k in inner),zid+": use distinct contained building types")
        place=patterns.PLACES[name]
        used=[a for vs in resolved.values() for a in vs if a in profiles]
        available=set(row.get("tags",[]))|{q for a in used for q in profiles[a].get("tags",[])}
        for building in [name]+[address(k)[0] for k in inner]:
            missing=sorted(set(patterns.PLACES[building].requires)-available)
            if missing and "place" in state["answers"]:
                issues.append(zid+" / "+building+tr(" — подтвердите условия места или замените его. ",
                                   " requires confirmation or a different place. ")+", ".join(missing))
        if resolved["belief"]==["none"] and "culture.pilgrims" in resolved["culture"]:
            issues.append(zid+tr(" — религия исключена, а уклад паломников требует обряда. Уточните общину.",
                                " — pilgrimage presumes a rite. Choose a community consistent with no religion."))
        sites[zid]=dict(place=name,contains=inner,name=patterns.label(place.name,ru),why=patterns.label(place.reading,ru),
                         survives=patterns.label(place.survival,ru),program=place.form,
                         tags=row.get("tags",[]),**resolved)
        sites[zid].update({k:row[k][0] for k in SITE_TEXT if k in row})
    if len(access_facts(state["story"]))>1 and "access" in state["answers"]:
        if len({r["access"][0] for r in sites.values() if r["access"]})<2 and not (
                state["answers"]["access"]["by"]=="author" and state["answers"]["access"].get("reason")):
            issues.append(tr("Сохраните оба режима доступа в разных местах или поясните исключение.",
                             "Preserve both access modes at different sites or explain the exception."))
    used=union([x for row in sites.values() for k in ("era","culture","land","belief","myth")
                for x in row[k] if x in profiles])
    traces={k:dict(label=translated(profiles[k]["label"],lang),effect=translated(profiles[k]["trace"],lang),
                   sources=profiles[k].get("sources",[])) for k in used}
    for k in used:
        if k in state["rejected"]:
            issues.append("rejected: "+k)
    pending=[k for k in state["answers"] if state["answers"][k]["by"]=="delegated"]
    summary=dict(title=state["title"],seed=seed,story=state["story"],answers=state["answers"],sites=sites,profiles=traces,
                 rejected=state["rejected"],delegated=pending,changes=state["changes"],links=connections(sites,ru),
                 assumptions=[tr("Даты и расположение черновые. Зоны идут в порядке выбора мест.",
                                 "Dates and location are provisional. Sites follow selection order.")])
    stamp=digest([summary,state["local"],knowledge.signature()])[:20] if not questions and not issues else None
    return dict(summary=summary,questions=questions,issues=issues,approval=stamp,
                localProposals=drafts(state,choices),
                approved=bool(stamp and stamp==state.get("approved")),library=data.VERSION)


def seed(state):
    """Export editable defaults only for a reviewed foundation. No source or existing scene is replaced."""
    from model import blank
    summary=review(state)
    need(summary["approved"],"review the current foundation and approve its token before export")
    s=summary["summary"]
    lang=state["language"]
    ru=lang=="ru"
    def tr(r,e):
        return r if ru else e
    def first(key):
        return s["answers"][key]["values"][0]
    w=blank(s["title"],lang)
    ids=list(s["sites"])
    w.update(premise=state["story"],myth=state["story"],movement=first("movement"),
             laws=first("truth"),start=ids[0],goal=ids[-1],next=first("goal"),
             decisions=s["assumptions"]+[r["effect"] for r in s["profiles"].values()])
    knowledge=dict(version=1,foundation={"approval":summary["approval"],**s},eras={},cultures={},zones={},
                   local=state["local"],events={})
    profile=dict(version=1,knowledge=knowledge,design=dict(version=1,seed=s["seed"],
                 belief=state["story"],truth=first("truth")),planning=dict(version=1,profiles={},plans={}))
    profiles={**data.read("profiles"),**state["local"]}
    def label(k):
        return translated(profiles[k]["label"],lang)
    periods,communities={},{}
    for i,(key,site) in enumerate(s["sites"].items()):
        era=site["era"]
        cultures=site["culture"]
        e=periods.setdefault((tuple(era),site.get("eraName")), "period"+str(len(periods)))
        c=communities.setdefault((tuple(cultures),site.get("community")), "community"+str(len(communities)))
        knowledge["eras"][e]={"use":era}
        knowledge["cultures"][c]={"use":cultures}
        w["eras"][e]=dict(name=site.get("eraName") or " + ".join(map(label,era)),start=0,end=500)
        w["cultures"][c]=dict(name=site.get("community") or " + ".join(map(label,cultures)),start=0,end=500,motive=s["profiles"][cultures[0]]["effect"])
        selected=[k for k in site["myth"]+site["belief"]+site["land"] if k!="none"]
        knowledge["zones"][key]=dict(use=selected,place=site["place"],access=site["access"][0])
        plan=profile["planning"]["profiles"].setdefault(key,{})
        if site["tags"]:
            plan["tags"]=site["tags"]
        if site["contains"]:
            plan["pin"]=[address(k)[0] for k in site["contains"]]
        if site["belief"]==["none"]:
            profile.setdefault("heritage",{"version":1}).setdefault("zones",{})[key]={"remove":["votive"],"forbid":["votive"]}
            profile.setdefault("zones",{})[key]={"values":{"ritual":{"ban":"offering"}}}
        land=site["land"][0]
        terrain=label(land)
        w["places"][key]=dict(name=site["name"],x=24*i,y=(i%2)*18,terrain=terrain)
        cause=[]
        for j,event in enumerate(site["event"]):
            if event=="none":
                continue
            eid=key[:47]+"_event"+str(j)
            code=event.partition(".")[2]
            effect=catalog.EVENTS[code]
            w["events"][eid]=dict(name=translated(effect[3],lang),year=10+j,cause=first("truth"),
                                  effects=translated(effect[4],lang),actors=[c])
            knowledge["events"][eid]=code
            profile.setdefault("events",{})[eid]={"zones":[key]}
            cause.append(eid)
        w["sites"][key]=dict(name=site["name"],era=e,builder=c,place=key,year=100+i,
                            use=site["why"],trace=site["survives"],events=cause)
        w["zones"][key]=dict(name=site["name"],site=key,state=site["survives"],z=(i%2)*3,
                             purpose=site.get("purpose") or (first("goal") if key==ids[-1] else site["why"]),layout=site["why"],
                             landmark=site["name"],rest=tr("Место перед входом","Before the entrance"),
                             secret=s["profiles"][site["myth"][0]]["effect"] if site["myth"]!=["none"] else site["survives"],
                             return_reason=tr("Сверить следы после обхода","Compare traces on return"))
    w["routes"]={row["id"]:{k:v for k,v in row.items() if k!="id"} for row in s["links"]}
    if not w["events"]:
        w["events"]["foundation"]=dict(name=tr("Основание","Foundation"),year=1,cause=w["premise"],
                                       effects=s["sites"][ids[0]]["survives"])
        w["sites"][ids[0]]["events"].append("foundation")
    return w,profile
