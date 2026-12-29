"""Resolve scoped facts without executing world-authored code."""
from copy import deepcopy
from collections import defaultdict
import re
import json
from math import isfinite
from scene_catalog import PROPERTIES, PRESETS, EVENTS, DEFAULTS, SCOPE


def need(ok, msg):
    if not ok:
        raise ValueError(msg)


def ident(key):
    return isinstance(key, str) and re.fullmatch("[a-z][a-z0-9_-]{0,63}",key)


def fields(row, allowed, at):
    need(isinstance(row,dict), at+": expected an object")
    unknown = set(row)-set(allowed.split())
    need(not unknown, at+": unexpected "+", ".join(sorted(unknown)))


def mapping(obj, at):
    need(isinstance(obj,dict) and all(ident(k) for k in obj),at+": expected IDs")
    return obj


def finite(v):
    return type(v) in (int,float) and isfinite(v)


def scalar(v):
    return (isinstance(v,str) and bool(v.strip())) or isinstance(v,bool) or finite(v)


def plural(v):
    return v if isinstance(v,list) else [v]


def union(items):
    return list(dict.fromkeys(items))


def material_rules(tags, banned):
    """Translate prior catalog facts only when there is direct evidence."""
    facts = {}
    if "oil" in tags:
        facts["lighting"]="oil"
    if {"automation","power"} <= tags:
        facts.update(lighting="electric",storage="sealed",craft="modular")
    if "votive" in tags:
        facts["ritual"]="vigil"
    if {"public","figures","lavish"} <= tags:
        facts["display"]="statue"
    prohibited=[]
    if "figure" in banned or "statue" in banned:
        prohibited.append("statue")
    if "figure" in banned or "relief" in banned:
        prohibited.append("relief")
    if "pattern" in banned:
        prohibited.append("mark")
    if prohibited:
        facts["display"]={"prefer":[facts["display"]] if "display" in facts else [],"ban":prohibited}
    if "flame" in banned:
        facts["lighting"]={"ban":["oil","lantern"]}
    return facts


class Rules:
    """Scoped preference lists, hard exclusions and authored local properties."""

    def __init__(self, world, profile, local=None):
        self.w = world
        self.data = deepcopy(profile)
        p=self.data
        fields(p,"version regions eras cultures sites zones events properties items patches planning heritage reuse buildings samples", "scene-profile")
        for k in ("buildings","patches","reuse"):
            need(isinstance(p.get(k,{}),dict),k+": expected an object")
        need(type(p.get("version")) is int and p["version"]==1,"scene-profile.version must be 1")
        self.specs={k:dict(targets=list(v.targets),choices=list(v.choices),unit=v.unit,owner=v.owner)
                    for k,v in PROPERTIES.items()}
        self.custom={}
        self.aliases={}
        self.decisions={}
        self.region={}
        self.consumed=set()
        self.presets = dict(PRESETS)
        for k,r in mapping(p.get("properties",{}),"properties").items():
            self.declare(k,r)
        for key,entry in (local or {}).items():
            need(key not in self.presets, key+": cannot replace a bundled definition")
            layer = {"values":deepcopy(entry["values"])}
            self._validate_layer(layer,key,"")
            self.presets[key]=layer["values"]
        for key,row in mapping(p.get("samples",{}),"samples").items():
            self._validate_layer(row,"samples."+key,"type")
            need(isinstance(row.get("type"),str) and row["type"],key+": sample needs type")
            for prop in row.get("values",{}):
                need("instance" in self.specs[prop]["targets"] and prop!="condition",
                     key+": only shared design properties belong to a sample")
        for r,row in mapping(p.get("regions",{}),"regions").items():
            fields(row,"name zones preset values","regions."+r)
            need(isinstance(row.get("zones"),list) and row["zones"],r+": region needs zones")
            for z in row["zones"]:
                need(z in world["zones"] and z not in self.region,z+": ambiguous or missing zone")
                self.region[z]=r
        for group in ("eras","cultures","sites","zones","regions","events"):
            records=mapping(p.get(group,{}),group)
            if group!="regions":
                missing=records.keys()-world.get(group,{}).keys()
                need(not missing,group+": unknown references "+str(sorted(missing)))
            for key,row in records.items():
                optional={"regions":"name zones", "events":"effect zones routes targets rooms",
                          "zones":"layers cultures terrain", "sites":"cultures"}.get(group,"")
                self._validate_layer(row,group+"."+key,optional)
                if group in ("sites","zones"):
                    for culture in row.get("cultures",[]):
                        need(culture in world["cultures"],key+": unknown culture")
                if group=="zones":
                    need("terrain" not in row or row["terrain"] in ("open","settled"),key+": terrain")
                    layers=row.get("layers",[])
                    need(isinstance(layers,list),key+": layers must be ordered")
                    for index,layer in enumerate(layers):
                        self._validate_layer(layer,f"{key}.layers.{index}","event year culture targets reason")
                        self.history_entry(layer)
                if group=="events":
                    if "rooms" in row:
                        need(isinstance(row["rooms"],list) and row["rooms"] and
                             all(ident(x) for x in row["rooms"]) and len(row.get("zones",[]))==1,
                             key+": room scope needs one zone and local room IDs")
                    need(row.get("effect") in EVENTS or "values" in row and "effect" not in row,key+": event needs effect or values")
                    for g in ("zones","routes"):
                        ids=row.get(g,[])
                        need(isinstance(ids,list) and set(ids)<=world[g].keys(),key+": unknown "+g)
                    if "zones" in row:
                        for route in row.get("routes",[]):
                            r=world["routes"][route]
                            need(set(row["zones"]) & {r["src"],r["dst"]},key+": unrelated route "+route)
        self._item_defs=mapping(p.get("items",{}),"items")
        for key,row in self._item_defs.items():
            self._validate_layer(row,"items."+key,"type zone room origin history components condition placement label sample")
            need(row.get("zone") in world["zones"],key+": item zone")
            need(row.get("origin",world["zones"][row["zone"]]["site"]) in world["sites"],key+": item origin")
            last=world["sites"][row.get("origin",world["zones"][row["zone"]]["site"])]["year"]
            for i,change in enumerate(row.get("history",[])):
                self._validate_layer(change,f"{key}.history.{i}","year event culture reason part")
                year=self.history_entry(change)
                need(year>=last,key+": history predates item or is unordered")
                last=year

    def declare(self,key,rule):
        fields(rule,"label targets choices effects aliases unit owner valueType", "properties."+key)
        need(ident(key) and key not in self.specs and key not in self.aliases,"duplicate property "+key)
        targets=rule.get("targets",["instance"])
        need(isinstance(targets,list) and targets and set(targets)<=set(SCOPE),key+": targets")
        choices=rule.get("choices",[])
        need(isinstance(choices,list) and all(scalar(v) for v in choices),key+": choices")
        value_type=rule.get("valueType",self.value_type(choices[0]) if choices else "scalar")
        need(value_type in ("text","boolean","number","scalar") and
             all(value_type in ("scalar",self.value_type(v)) for v in choices),key+": value type")
        spec=dict(label=rule.get("label",key), targets=targets, choices=choices, unit=rule.get("unit",""),
                  valueType=value_type,combination="ranked-intersection",representation="semantic-trait",
                  effects=rule.get("effects",{}),owner=rule.get("owner","world"))
        for value,effects in spec["effects"].items():
            need(not choices or value in [str(c) for c in choices],key+": unmapped choice")
            need(isinstance(effects,dict) and effects and effects.keys()<=PROPERTIES.keys(),key+": outputs must be base properties")
            for out,val in effects.items():
                self._validate_choice(out,val)
                need(set(targets)&set(self.specs[out]["targets"]),key+": effect has no matching target")
        need(isinstance(rule.get("aliases",[]),list),key+": aliases must be a list")
        for alias in rule.get("aliases",[]):
            need(isinstance(alias,str) and re.fullmatch(r"[^\W\d_][\w-]{0,63}",alias) and
                 alias!=key and alias not in self.specs and alias not in self.aliases,"invalid or duplicate alias")
            self.aliases[alias]=key
        self.specs[key]=self.custom[key]=spec

    @staticmethod
    def value_type(value):
        return "text" if isinstance(value,str) else "boolean" if isinstance(value,bool) else "number"

    def _validate_choice(self,key,value):
        v=self.specs[key]
        need(scalar(value), key+": scalar required")
        need(v.get("valueType","scalar") in ("scalar",self.value_type(value)),key+": wrong value type")
        if v["unit"]=="H":
            need(finite(value) and 0<value<=1000,key+": positive length in H")
        need(not v["choices"] or value in v["choices"],f"{key}: invalid value {value}")

    def _validate_layer(self,row,at,optional):
        fields(row,"preset values "+optional,at)
        for name in plural(row.get("preset",[])):
            need(name in self.presets,at+": unknown preset "+str(name))
        if "targets" in row:
            need(isinstance(row["targets"],list) and row["targets"] and set(row["targets"])<=set(SCOPE),at+": scope")
        values=row.get("values",{})
        need(isinstance(values,dict) and all(k in self.specs or ident(k) or k in self.aliases for k in values),
             at+".values: expected property IDs or aliases")
        normal={}
        for raw,spec in values.items():
            key=self.aliases.get(raw,raw)
            if key not in self.specs:
                # A conscious namespace prevents misspelled base properties from silently taking effect.
                need(key.startswith("local_"),at+": declare "+key+" or use local_ prefix")
                sample=next(iter(spec.values()),[]) if isinstance(spec,dict) else spec
                need(plural(sample),key+": no values")
                self.declare(key,{"targets":["facade","instance"],"owner":"local",
                                  "valueType":self.value_type(plural(sample)[0])})
            need(key not in normal,at+": repeated alias "+key)
            normal[key]=spec
            if isinstance(spec,dict):
                fields(spec,"prefer must allow ban",at+"."+key)
                need(spec and all(plural(v) for v in spec.values()),at+": empty rule")
                for v in spec.values():
                    for item in plural(v):
                        self._validate_choice(key,item)
            else:
                self._validate_choice(key,spec)
        if values:
            row["values"]=normal

    def history_entry(self,layer):
        k=layer.get("event")
        need(k is None or k in self.w["events"],"unknown event "+str(k))
        year=self.w["events"][k]["year"] if k else layer.get("year")
        need(type(year) is int and layer.get("year",year)==year,"history needs a consistent year")
        culture=layer.get("culture")
        need(culture is None or culture in self.w["cultures"],"unknown culture "+str(culture))
        if culture:
            c=self.w["cultures"][culture]
            need(c["start"]<=year<=c["end"],"inactive culture "+culture)
        need(k or layer.get("reason"),"a dated change needs a reason")
        return year

    def events(self,zid):
        site=self.w["sites"][self.w["zones"][zid]["site"]]
        for eid,cfg in sorted(self.data.get("events",{}).items(),key=lambda x:(self.w["events"][x[0]]["year"],x[0])):
            if zid in cfg["zones"] if "zones" in cfg else eid in site.get("events",[]):
                yield eid,cfg

    def zone_layers(self,zid,origin=None):
        z=self.w["zones"][zid]
        sid=origin or z["site"]
        site=self.w["sites"][sid]
        era=site["era"]
        rid=self.region.get(zid)
        data=self.data
        source=self.w.get("heritage",{})
        def layer(group,k):
            old=source.get(group,{}).get(k,{})
            tags,bans=set(old.get("tags",[])),set(old.get("forbid",[]))
            if tags or bans:
                yield "heritage."+group+"."+k,{"values":material_rules(tags,bans)}
            yield group+"."+k,data.get(group,{}).get(k,{})
        yield from layer("eras",era)
        if rid and not origin:
            yield from layer("regions",rid)
        cultures=([site["builder"]] if site.get("builder") else [])+data.get("sites",{}).get(sid,{}).get("cultures",[])
        if not origin:
            cultures+=data.get("zones",{}).get(zid,{}).get("cultures",[])
        for k in union(cultures):
            yield from layer("cultures",k)
        if not origin:
            ctx=z.get("setting",{}).get("context",{})
            if ctx:
                yield "heritage.zones."+zid,{"values":material_rules(set(ctx["tags"]),set(ctx["forbid"]))}
        yield from layer("sites",sid)
        if origin:
            return
        yield from layer("zones",zid)
        changes=[]
        for eid,row in self.events(zid):
            merged=dict(row.get("values",{}))
            if "effect" in row:
                condition,obstacle,*_=EVENTS[row["effect"]]
                merged.setdefault("condition",condition)
                merged.setdefault("obstacle",obstacle)
            changes.append((self.w["events"][eid]["year"],"events."+eid,dict(row,values=merged)))
        for i,l in enumerate(data.get("zones",{}).get(zid,{}).get("layers",[])):
            changes.append((self.history_entry(l),f"zones.{zid}.layers.{i}",l))
        for year,key,row in sorted(changes,key=lambda x:x[0]):
            row=dict(row,year=year)
            if row.get("culture"):
                yield key+".cultures."+row["culture"],dict(data.get("cultures",{}).get(row["culture"],{}),
                                                        targets=row.get("targets",SCOPE))
            yield key,row

    def resolve(self,target,layers,rooms=(),trace=True):
        need(target in SCOPE,"unknown target "+target)
        layers=list(layers)
        facts=defaultdict(list)
        chronology=[]
        sources=[]
        for offset,(source,row) in enumerate(layers):
            if target not in row.get("targets",SCOPE) or ("rooms" in row and not set(row["rooms"]).intersection(rooms)):
                continue
            sources.append(source)
            if trace and "year" in row:
                before=self.resolve(target,layers[:offset],rooms,False)["values"]
                chronology.append(dict(source=source,year=row["year"],before=before,reason=row.get("reason",row.get("event",source)),
                                       culture=row.get("culture")))
            values=[(source+"/preset."+p,self.presets[p]) for p in plural(row.get("preset",[]))]
            values.append((source,row.get("values",{})))
            for owner,fields_ in values:
                for key,v in sorted(fields_.items()):
                    if target in self.specs[key]["targets"]:
                        facts[key].append((owner,v if isinstance(v,dict) else {"prefer":[v]}))
        values,why={},{}
        def choose(key):
            banned,limited,prefs=set(),None,[]
            for source,s in facts[key]:
                for kind in ("allow","must"):
                    if kind in s:
                        option=set(plural(s[kind]))
                        limited=option if limited is None else limited & option
                banned.update(plural(s.get("ban",[])))
                prefs=[(v,source) for v in plural(s.get("prefer",[]))]+prefs
            if key=="display" and prefs and prefs[0][0] in ("statue","relief"):
                prefs.extend([("relief","fallback.relief"),("mark","fallback.mark")])
            if key in DEFAULTS:
                prefs.append((DEFAULTS[key],"fallback.default"))
            candidates=list(self.specs[key]["choices"])
            if limited is not None:
                candidates=sorted(limited,key=str)
            prefs.extend((v,"constraint") for v in candidates)
            rejected=[]
            for val,source in prefs:
                if val in banned or (limited is not None and val not in limited):
                    rejected.append(val)
                    continue
                values[key]=val
                why[key]={"via":source,"inputs":[s for s,_ in facts[key]],
                          "rules":[rule for _,rule in facts[key]]}
                if rejected:
                    why[key]["excluded"]=union(rejected)
                break
            else:
                raise ValueError(f"conflict {target}.{key} in {[s for s,_ in facts[key]]}: no compatible value")
        for key in sorted(self.custom):
            if key in facts:
                choose(key)
                self.consumed.add(key)
                for out,val in self.custom[key]["effects"].get(str(values[key]),{}).items():
                    if target in self.specs[out]["targets"]:
                        facts[out].append(("properties."+key,{"prefer":[val]}))
        for key in sorted(PROPERTIES):
            if target in self.specs[key]["targets"] and (key in facts or key in DEFAULTS):
                choose(key)
        for index,step in enumerate(chronology):
            after=chronology[index+1]["before"] if index+1<len(chronology) else values
            step["changes"]={k:v for k,v in after.items() if v!=step["before"].get(k)}
        return dict(target=target,sources=sources,values=values,why=why,chronology=chronology)

    def summary(self):
        return dict(properties=self.custom, aliases=self.aliases,
                    unused=sorted(set(self.custom)-self.consumed))
