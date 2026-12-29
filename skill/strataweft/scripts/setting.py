"""Material culture for Strataweft. No topology, inventory or geometry required."""
from copy import deepcopy
from hashlib import sha256
import json
import re
from motifs import TYPES, LIBRARY, infer

SIDES = ("interior", "exterior")
GROUPS = ("eras", "cultures", "sites", "zones")
SOCIAL = ("authority", "faith", "rite", "technology", "craft", "memory", "silence", "motif", "architecture")
LOCAL = ("subtype", "region", "climate", "palette", "patron", "users", "condition", "layers")
FIELDS = ("name", "placement", "meaning", "why", "material", "state")
FACETS = ("materials", "tags", "remove", "forbid", "taboos", "assumptions")
EDITS = ("empty", "reject", "overrides", "additions")
RESOURCES = ("unknown", "frugal", "ordinary", "lavish")
CODE = re.compile(r"[a-z][a-z0-9_-]{0,63}")
ROLES = ("function", "identity", "optional")
STATUS = ("suggested", "authored")
KNOWN_TAGS = {t for r in LIBRARY.values() for t in r.requires} - (set(TYPES) - {"coast"}) - set(RESOURCES)
TRAITS = {t for r in LIBRARY.values() for t in r.traits}
TERM = {
    "cremation": ("прах", "ashes"), "burial": ("погребение тел", "burial"),
    "automation": ("автоматика", "automation"), "power": ("питание", "power"),
    "onsite": ("обряд на месте", "on-site rite"), "spring": ("источник", "spring"),
    "public": ("публичная память", "public memory"), "figures": ("фигуры допустимы", "figures permitted"),
    "lavish": ("щедрый заказ", "lavish commission"), "layered": ("слои", "layers"),
    "erased": ("стирание", "erasure"), "votive": ("обет", "votive rite"),
    "oil": ("масло", "oil"), "restricted": ("ограниченный доступ", "restricted access"),
    "arid": ("сухость", "aridity"), "snow": ("снег", "snow"), "rain": ("дождь", "rain"),
    "underground": ("под землёй", "underground"), "coast": ("побережье", "coast"),
    "flood": ("затопление", "flood"), "tombs": ("место памяти", "memorial site"),
}
LABELS = dict(zip(SOCIAL + LOCAL, zip(
    ("Власть","Вера","Обряд и быт","Технологии","Ремесло","Публичная память","Умолчания","Знак",
     "Архитектура","Тип места","Регион","Среда","Палитра","Заказчик","Пользователи","Состояние","Следы перемен"),
    ("Authority","Belief","Rite and practice","Technology","Craft","Public memory","Omissions","Mark",
     "Architecture","Local type","Region","Environment","Palette","Patron","Users","Condition","Changes"))))


def _text(v):
    return isinstance(v, str) and bool(v.strip())


def _strings(v):
    return isinstance(v, list) and all(_text(x) for x in v) and len(set(v)) == len(v)


def _keys(obj, allowed, where):
    if not isinstance(obj, dict):
        raise ValueError(f"{where}: expected object")
    unknown = sorted(set(obj) - set(allowed))
    if unknown:
        raise ValueError(f"{where}: unknown {unknown}")


def _valid(row, where, local):
    _keys(row, SOCIAL + FACETS + ("resources",) + (LOCAL + EDITS + ("types",) if local else ()), where)
    for k in SOCIAL + LOCAL:
        if row.get(k) is not None and not _text(row[k]):
            raise ValueError(f"{where}.{k}: expected text or null")
    if row.get("resources", "unknown") not in RESOURCES:
        raise ValueError(f"{where}.resources: expected one of {RESOURCES}")
    for k in FACETS + ("types",):
        if not _strings(row.get(k, [])):
            raise ValueError(f"{where}.{k}: expected distinct nonempty strings")
    if "types" in row and (not row["types"] or set(row["types"]) - set(TYPES) - {"other"}):
        raise ValueError(f"{where}.types: unknown or empty")
    for k in ("tags", "remove", "forbid"):
        possible = KNOWN_TAGS | (TRAITS | set(LIBRARY) if k == "forbid" else set())
        for value in row.get(k, []):
            if value not in possible and not (CODE.fullmatch(value) and value.startswith("local_")):
                raise ValueError(f"{where}.{k}: unknown {value}")
    if set(row.get("tags", [])) & set(row.get("remove", [])):
        raise ValueError(f"{where}: a tag cannot be added and removed together")
    for k in EDITS:
        obj = row.get(k, {})
        if not isinstance(obj, dict):
            raise ValueError(f"{where}.{k}: expected object")
        for code, change in obj.items():
            at = f"{where}.{k}.{code}"
            if k == "empty":
                if code not in SIDES or not _text(change):
                    raise ValueError(f"{at}: give a side and a reason")
                continue
            custom = bool(CODE.fullmatch(code) and code.startswith("local_"))
            if not custom and code not in LIBRARY:
                raise ValueError(f"{at}: unknown pattern")
            if k == "reject":
                if not _text(change):
                    raise ValueError(f"{at}: explain the refusal")
                continue
            if k == "additions":
                _keys(change, FIELDS + ("status","role","side","requires","traits"), at)
                if (not custom or change.get("side") not in SIDES or change.get("role") not in ROLES
                        or not all(_text(change.get(field)) for field in FIELDS)):
                    raise ValueError(f"{at}: local_ ID, side, role and all description fields required")
                for attr, allowed in (("requires",KNOWN_TAGS | set(TYPES) | set(RESOURCES)), ("traits",TRAITS)):
                    if not _strings(change.get(attr, [])):
                        raise ValueError(f"{at}.{attr}: invalid list")
                    for flag in change.get(attr, []):
                        if flag not in allowed and not (CODE.fullmatch(flag) and flag.startswith("local_")):
                            raise ValueError(f"{at}.{attr}: unknown {flag}")
            else:
                _keys(change, FIELDS + ("status",), at)
                if not change or any(not _text(v) for v in change.values()):
                    raise ValueError(f"{at}: expected an edit")
            if change.get("status", "suggested") not in STATUS:
                raise ValueError(f"{at}.status: expected suggested or authored")


def prepare(w, profile=None):
    """Create an editable source, leaving unsupported historical claims explicitly unknown."""
    if not isinstance(w, dict) or w.get("language") not in ("ru", "en"):
        raise ValueError("world: language ru or en required")
    data = deepcopy(profile if profile is not None else w.get("heritage", {"version":1}))
    _keys(data, ("version",) + GROUPS, "heritage")
    if type(data.get("version")) is not int or data["version"] != 1:
        raise ValueError("heritage.version must be 1")
    for group in GROUPS:
        records = w.get(group, {})
        if not isinstance(records, dict) or not isinstance(data.setdefault(group, {}), dict):
            raise ValueError(f"{group}: expected records")
        for key, obj in records.items():
            if not CODE.fullmatch(key) or not isinstance(obj,dict) or not _text(obj.get("name")):
                raise ValueError(f"{group}.{key}: valid ID and name required")
            if group in ("eras","cultures"):
                row = data[group].setdefault(key, {})
                if isinstance(row,dict):
                    for attr in SOCIAL:
                        row.setdefault(attr, None)
                    for attr in ("materials","tags","forbid","taboos","assumptions"):
                        row.setdefault(attr, [])
        for key, row in data[group].items():
            at = f"heritage.{group}.{key}"
            if key not in records:
                raise ValueError(f"{at}: missing target")
            _valid(row, at, group in ("sites","zones"))
    return data


def _merge(layers):
    """Facts become more specific. Taboos and recorded decisions survive inheritance."""
    values, tags, forbidden = {}, set(), set()
    for row in layers:
        for k in SOCIAL + LOCAL + ("resources","types","materials"):
            if row.get(k):
                values[k] = row[k]
        for k in EDITS:
            dst = values.setdefault(k,{})
            for code, value in row.get(k,{}).items():
                if k == "overrides":
                    dst.setdefault(code,{}).update(value)
                else:
                    dst[code] = value
        tags.difference_update(row.get("remove",[]))
        tags.update(row.get("tags",[]))
        forbidden.update(row.get("forbid",[]))
        for k in ("assumptions","taboos"):
            values.setdefault(k,[]).extend(s for s in row.get(k,[]) if s not in values[k])
    values["tags"] = sorted(tags)
    values["forbid"] = sorted(forbidden)
    return values


def _record(w, group, key):
    records = w.get(group,{})
    if not isinstance(records,dict) or not isinstance(key,str) or not isinstance(records.get(key),dict):
        raise ValueError(f"missing {group}.{key}")
    return records[key]


def _context(w, profile, site_id, zone_id, ru):
    site = _record(w, "sites", site_id)
    zone = _record(w, "zones", zone_id) if zone_id else {}
    name = zone.get("name",site["name"])
    era, builder = site.get("era"), site.get("builder")
    refs, layers = [f"sites.{site_id}"], []
    for g, k in (("eras",era), ("cultures",builder)):
        if k is not None:
            entry = _record(w, g, k)
            if all(type(n) is int for n in (site.get("year"),entry.get("start"),entry.get("end"))):
                if not entry["start"] <= site["year"] <= entry["end"]:
                    raise ValueError(f"sites.{site_id}: year outside {g}.{k}")
            refs.append(f"{g}.{k}")
            layers.append(profile[g].get(k,{}))
    place = _record(w,"places",site["place"]) if "place" in site else {}
    if place:
        refs.append("places."+site["place"])
    if not _strings(site.get("events",[])):
        raise ValueError(f"sites.{site_id}.events: expected distinct IDs")
    for k in site.get("events",[]):
        event = _record(w,"events",k)
        if type(event.get("year")) is int and type(site.get("year")) is int and event["year"] > site["year"]:
            raise ValueError(f"sites.{site_id}: future event {k}")
        refs.append(f"events.{k}")
    layers.append(profile["sites"].get(site_id,{}))
    if zone_id:
        layers.append(profile["zones"].get(zone_id,{}))
    ctx = _merge(layers)
    use = site.get("use") or zone.get("purpose") or ""
    if not isinstance(use,str):
        raise ValueError(f"sites.{site_id}.use: expected text")
    if "types" not in ctx:
        ctx["types"] = infer(ctx.get("subtype") or site["name"], use)
        if ctx["types"] == ["other"] and ctx.get("subtype"):
            ctx["types"] = infer(site["name"], use)
        if ctx["types"] == ["other"] and zone_id:
            ctx["types"] = infer(name, zone.get("purpose") or "")
        ctx["assumptions"].append("Тип предложен по названию и назначению." if ru else
                                  "Type inferred from the name and use.")
    if "tombs" in ctx["types"] and not {"burial","cremation"} & set(ctx["tags"]):
        ctx["assumptions"].append("Обряд погребения неизвестен." if ru else "Burial rite unknown.")
    if "materials" not in ctx:
        ctx["materials"] = []
        ctx["assumptions"].append("Материал нужно уточнить." if ru else "Material needs confirmation.")
    ctx.setdefault("resources","unknown")
    for k in SOCIAL + LOCAL:
        ctx.setdefault(k,None)
    ctx.update(name=name, site=site_id, era=era, year=site.get("year"), builder=builder,
               use=use, terrain=place.get("terrain"), trace=site.get("trace"),
               present=zone.get("state"), evidence=refs)
    return ctx

def _stamp(result):
    # Detect accidental edits to derived prose before replacing it.
    body = {k:v for k,v in result.items() if k != "generated"}
    return sha256(json.dumps(body,ensure_ascii=False,sort_keys=True).encode()).hexdigest()


SUBSTANCES = {
    "metal": ("steel","iron","metal","copper","brass","bronze","alloy","сталь","стальн","желез","металл","медь","медн","латун","бронз","сплав"),
    "mineral": ("stone","brick","rock","ceramic","clay","concrete","marble","tuff","кам","кирпич","скал","керами","глин","бетон","мрамор","туф","известня"),
    "clear": ("crystal","glass","стекл","хрустал"),
    "wood": ("wood","cedar","oak","pine","дерев","древес","дуб","сосн","кедр"),
}


def _material(rule, palette, ru):
    """Choose only from attested materials. Do not infer a machine from metal."""
    priority = ()
    if rule.code == "service_light":
        priority = ("clear","metal")
    elif "machine" in rule.traits:
        priority = ("metal",)
    elif "furnace" in rule.traits or rule.code in ("forge_interior","forge_exterior","votive_lights"):
        priority = ("mineral","metal")
    elif "urn" in rule.traits or rule.code in ("spring_basin","burial_slabs","memory_frieze"):
        priority = ("mineral","metal","clear")
    elif rule.code in ("archive_interior","mine_interior","garden_interior","market_interior"):
        priority = ("wood","metal","mineral")
    for kind in priority:
        for value in palette:
            if any(root in value.casefold() for root in SUBSTANCES[kind]):
                return value
    if palette and not priority:
        return palette[0]
    return "уточнить" if ru else "unspecified"


def _compose(ctx, lang):
    ru = lang == "ru"
    def label(ru_text, en_text):
        return ru_text if ru else en_text

    edits = {k:ctx.pop(k) for k in EDITS}
    forbidden = set(ctx["forbid"])
    have = set(ctx["tags"]) | set(ctx["types"]) | {ctx["resources"]}
    result = {"context":ctx, "rejected":edits["reject"], "review":[]}
    used = set()
    chosen = set()
    for side in SIDES:
        reason = edits["empty"].get(side)
        result[side] = {"status":"not_applicable" if reason else "proposed",
                        "reason":reason, "elements":[]}

    def consider(code, slot, side, role, needs, traits, text, origin):
        if side in edits["empty"] or code in edits["reject"] or slot in chosen:
            return
        if not set(needs) <= have or forbidden.intersection([code,*traits,*needs]):
            return
        if code == "memory_frieze" and "frugal" in have:
            return
        chosen.add(slot)
        used.add(code)
        edited = edits["overrides"].get(code,{})
        entry = dict(id=code,side=side,role=role,source=origin,
                     status="suggested",requires=list(needs),traits=list(traits),
                     evidence=ctx["evidence"][:])
        entry.update(text)
        entry.update(edited)
        if edited:
            entry["source"] = "override"
        if entry["material"] == label("уточнить","unspecified") and ctx["materials"]:
            result["review"].append(code + label(" — уточнить материал детали.", " — check material."))
        result[side]["elements"].append(entry)

    for code,r in LIBRARY.items():
        if r.slot.endswith(("_interior","_exterior")) and r.slot.rsplit("_",1)[0] not in ctx["types"]:
            continue
        name, where, meaning, why = r.describe(lang)
        material = _material(r,ctx["materials"],ru)
        if r.slot=="display" and ctx["motif"]:
            meaning = meaning.rstrip(".") + label(". Знак — ", ". Mark — ") + ctx["motif"]
        state = ctx["condition"] or ctx["present"] or label("состояние неизвестно","condition unknown")
        consider(code,r.slot,r.side,r.role,r.requires,r.traits,
                 dict(name=name,placement=where,meaning=meaning,why=why,
                      material=material,state=state), "catalog")
    for code,item in edits["additions"].items():
        consider(code,code,item["side"],item["role"],item.get("requires",[]),item.get("traits",[]),
                 {k:v for k,v in item.items() if k in FIELDS+("status",)}, "local")
    for code in sorted((set(edits["overrides"]) | set(edits["additions"])) - used - set(edits["reject"])):
        result["review"].append(code + label(
            " — сохранено в источнике. Проверьте обряд, доступность, запреты и выбранный вариант.",
            " — retained in source. Review the rite, availability, exclusions and selected alternative."))
    for side in SIDES:
        view = result[side]
        # A single readable cue for a sparse concept. Keep the remaining options editable.
        cue = next((item for role in ("identity","function","optional")
                    for item in view["elements"] if item["role"] == role), None)
        view["focus"] = cue["id"] if cue else None
        if not view["elements"] and not view["reason"]:
            view.update(status="review",reason=label(
                "Нет подходящего варианта. Уточнить назначение или подтвердить отсутствие.",
                "No compatible choice. Clarify the use or confirm the absence."))
            result["review"].append(side + " — " + view["reason"])
    result["generated"] = _stamp(result)
    return result


def enabled(w):
    return "heritage" in w or any("setting" in row for group in ("sites","zones")
                                  for row in w.get(group,{}).values())


def compose(w, profile=None):
    """Produce all playable settings and any historical places without a playable zone."""
    data = prepare(w, profile)
    result = deepcopy(w)
    result["heritage"] = data
    covered = set()
    for group in ("zones","sites"):
        for key, record in result.get(group,{}).items():
            if "setting" in record:
                previous = record.pop("setting")
                if not isinstance(previous,dict) or previous.get("generated") != _stamp(previous):
                    raise ValueError(f"{group}.{key}.setting: edited output, preserve changes in "
                                     f"heritage.{group}.{key} overrides/reject before regeneration")
            if group == "zones":
                site_id,zone_id = record.get("site"),key
                if not isinstance(site_id,str):
                    raise ValueError(f"zones.{key}.site: a site is required")
                covered.add(site_id)
            elif key in covered:
                continue
            else:
                site_id,zone_id = key,None
            ctx = _context(w,data,site_id,zone_id,w["language"]=="ru")
            record["setting"] = _compose(ctx,w["language"])
    return result


def entries(w):
    for group in ("zones","sites"):
        for key,record in w.get(group,{}).items():
            if "setting" in record:
                yield group,key,record["setting"]


def check(w):
    if not enabled(w):
        return []
    if "heritage" not in w:
        return ["heritage: missing source for settings"]
    try:
        expected = compose(w)
    except ValueError as e:
        return [str(e)]
    issues = []
    for group in ("zones","sites"):
        for key, row in expected[group].items():
            if row.get("setting") != w[group][key].get("setting") or (
                    "setting" in w[group][key] and "setting" not in row):
                issues.append(f"{group}.{key}.setting: stale or missing, run dress")
    return issues


def statistics(w):
    rows = list(entries(w))
    return {"zones":sum(g=="zones" for g,_,_ in rows),
            "unmapped_sites":sum(g=="sites" for g,_,_ in rows),
            **{s:sum(len(r[s]["elements"]) for _,_,r in rows) for s in SIDES},
            "not_applicable":sum(r[s]["status"]=="not_applicable" for _,_,r in rows for s in SIDES),
            "review":{f"{g}.{i}":r["review"] for g,i,r in rows if r["review"]}}


def records(w):
    return {f"heritage.{group}.{key}":row for group in GROUPS
            for key,row in w.get("heritage",{}).get(group,{}).items()}


def dependencies(w):
    for key in records(w):
        yield key.removeprefix("heritage."),key
    # A change to the myth is a reason to review its derived profiles.
    for key in records(w):
        if key.startswith(("heritage.eras.","heritage.cultures.")):
            yield key,"myth"


def _md(value):
    value = " ".join(str(value).split())
    return re.sub(r"([\\|\[\]*_<>])",r"\\\1",value)


def summary(w):
    """Portable Markdown. One section per setting, with no atlas dependencies."""
    ru = w["language"]=="ru"
    def t(a,b):
        return a if ru else b
    roles = dict(zip(ROLES, t(("назначение","примета","деталь"),("function","identity","detail"))))
    lines = ["# " + _md(w.get("title") or t("Мир","World")) + t(" · Облик мест"," · Places"),"",
             t("Предложения можно менять. Пометка «автор» означает закреплённое решение.",
               "Proposals are editable. “Author” marks a retained decision."),""]
    if w.get("myth"):
        lines += ["**"+t("Миф","Myth")+"** · "+_md(w["myth"]),""]
    groups = list(entries(w))
    if groups:
        lines += [t("| Место | Эпоха | Внутри | Снаружи |","| Place | Era | Inside | Outside |"),
                  "|---|---|---:|---:|"]
    for g,i,r in groups:
        ctx=r["context"]
        era=w.get("eras",{}).get(ctx["era"],{}).get("name","—")
        counts=[str(len(r[s]["elements"])) if r[s]["status"]!="not_applicable" else "—" for s in SIDES]
        lines.append(f"| {i.upper()} · {_md(ctx['name'])} | {_md(era)} | {' | '.join(counts)} |")
    for g,i,r in groups:
        c=r["context"]
        era=w.get("eras",{}).get(c["era"],{}).get("name","—")
        maker=w.get("cultures",{}).get(c["builder"],{}).get("name")
        lines += ["",f"## {i.upper()} · {_md(c['name'])}","",
                  " · ".join(_md(x) for x in (c["region"],era,c["year"],maker) if x is not None),""]
        for name,value in [(t("Назначение","Use"),c["use"]),(t("Сохранилось","Trace"),c["trace"]),
                           (t("Сейчас","Present"),c["present"])]:
            if value:
                lines.append(f"- **{name}** · {_md(value)}")
        for k,(a,b) in LABELS.items():
            if c[k]:
                lines.append(f"- **{t(a,b)}** · {_md(c[k])}")
        for key, name in [("materials",t("Материалы","Materials")),("taboos",t("Запреты","Taboos")),
                          ("assumptions",t("Допущения","Assumptions"))]:
            if c[key]:
                lines.append(f"- **{name}** · "+", ".join(map(_md,c[key])))
        sources=[w[ref.split(".")[0]][ref.split(".")[1]]["name"] for ref in c["evidence"]
                 if ref.startswith("events.") and w["events"][ref.split(".")[1]].get("name")]
        if sources:
            lines.append("- **"+t("События","Events")+"** · "+", ".join(map(_md,sources)))
        for side,caption in zip(SIDES,t(("Интерьер","Экстерьер"),("Interior","Exterior"))):
            part=r[side]
            lines+=["","### "+caption,""]
            if part["reason"]:
                lines.append(_md(part["reason"]))
            else:
                lines += [t("| Что и где | Материал и состояние | Смысл и обоснование |",
                            "| Element and position | Material and condition | Meaning and rationale |"),
                          "|---|---|---|"]
            for e in part["elements"]:
                status = roles[e["role"]]+(" · "+t("автор","author") if e["status"]=="authored" else "")
                if part["focus"]==e["id"]:
                    status += " · "+t("ориентир","key cue")
                lines.append("| **{}** · {}. {} | {} · {} | {} {} |".format(
                    _md(e["name"]),status,_md(e["placement"]),_md(e["material"]),_md(e["state"]),
                    _md(e["meaning"]).rstrip(".")+".",_md(e["why"])))
        for reason in r["rejected"].values():
            lines+=["",t("**Исключено**","**Excluded**")+" · "+_md(reason)]
        for note in r["review"]:
            lines+=["",t("**Проверить**","**Review**")+" · "+_md(note)]
    return "\n".join(lines).rstrip()+"\n"
