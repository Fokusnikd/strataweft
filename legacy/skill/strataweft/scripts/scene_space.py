"""Compose the existing graph with the object layer. All calculations use copies."""
from collections import defaultdict
from copy import deepcopy
from math import ceil
import model
import layouts
import planning
import setting
import stock
from inheritance import need, Rules, union
from scene_catalog import EVENTS, precedents
from registry import Registry, plain, digest


def require_clean(report):
    need(not report["errors"],"scene: "+" / ".join(report["errors"][:4]))
    return report


def prepare(source, profile, limit, *, resolve_access=False, local=None, suggestions=None):
    """Stable order for maps. Keep authored arrays, existing plans and intentional absences."""
    w=plain(source)
    initial=require_clean(model.analyze(w,limit))
    for k in ("planning","heritage"):
        if k in profile and k in w:
            need(profile[k]==w[k], k+": duplicate source, keep the world's authored record")
    w=setting.compose(w, profile.get("heritage"))
    if "objects" not in w:
        w=stock.populate(w,initial)
    engine=Rules(w,profile,local)
    engine.resolve_access=resolve_access
    planning_data=deepcopy(profile.get("planning",w.get("planning",dict(version=1,profiles={},plans={}))))
    # Do not change existing gameplay to satisfy a proposed mechanic.
    authored=set(planning_data["plans"])
    notices=[]
    proposed=defaultdict(list)
    for i,z in w["zones"].items():
        cfg=planning_data["profiles"].setdefault(i,{})
        for eid,row in engine.events(i):
            effect=row.get("effect")
            if not effect:
                continue
            technique=EVENTS[effect][2]
            explicit="techniques" in cfg
            blocked={"drain":{"switches"},"key":{"keys","doors"},"return":{"doors"}}.get(technique,set())
            plan=i not in authored and not explicit and not blocked.intersection(z["review"]["empty"])
            if plan:
                proposed[i].append(technique)
            elif i not in authored and technique not in cfg.get("techniques",[]):
                notices.append(f"{i}.{eid}: {technique} held for author review")
        if proposed[i]:
            cfg["techniques"]=union(proposed[i])
    # Source profiles are copied and augmented only inside the derived snapshot.
    w["planning"]=planning_data
    w,_=planning.compose(w)
    engine.w=w
    drafts=w["planning"]["plans"]
    for zid in w["zones"]:
        if zid in drafts:
            continue
        values=engine.resolve("zone",list(engine.zone_layers(zid)))["values"]
        variant=values.get("route")
        cfg=w["planning"]["profiles"][zid]
        suggested=(suggestions or {}).get(zid,{})
        if "techniques" not in cfg and suggested.get("eligible"):
            opts=list(suggested["eligible"])
            if variant=="loop" and "doors" not in w["zones"][zid]["review"]["empty"]:
                opts.append("return")
            if variant=="rise":
                opts=[t for t in opts if t!="return"]
            if opts:
                cfg["techniques"]=union(opts)
                suggested["decisions"].extend("motif:"+t for t in cfg["techniques"] if t in suggested["eligible"])
        if variant=="rise" and "return" in cfg.get("techniques",[]):
            if "return" in proposed[zid]:
                cfg["techniques"]=[t for t in cfg["techniques"] if t!="return"]
                notices.append(zid+": cross-floor return needs author review")
            else:
                raise ValueError(zid+": incompatible mandatory rise and same-floor release")
        access = engine.resolve("street",list(engine.zone_layers(zid)))["values"]["access"] if resolve_access else None
        drafts[zid]=layouts.draft(w,zid,variant,access=access)
    report=require_clean(model.analyze(w,limit))
    return w,engine,report,notices


def space_key(typ,zid,local):
    return typ+":"+zid+"."+local


def zone_refs(w,zid):
    site=w["sites"][w["zones"][zid]["site"]]
    refs=["sites."+w["zones"][zid]["site"],"places."+site["place"],"eras."+site["era"]]
    if site.get("builder"):
        refs.append("cultures."+site["builder"])
    return refs+["events."+e for e in site.get("events",[])]


class Assembler:
    def __init__(self, w, engine, notices):
        self.w=w
        self.rules=engine
        self.resolve_access=getattr(engine,"resolve_access",False)
        self.r=Registry()
        self.r.add("world:root",name=w["title"],start="zone:"+w["start"],goal="zone:"+w["goal"])
        self.notices=notices
        self.layers={z:list(engine.zone_layers(z)) for z in w["zones"]}
        self.resolved={}
        self.plans=w["planning"]["plans"]
        self.route_effects=defaultdict(list)
        self.local_effects=defaultdict(list)
        self.building_layers={}
        self.rooms_by_place={}

    def decision(self,zid,kind,owner=None,rooms=()):
        layers=self.building_layers.get((zid,owner),self.layers[zid])
        key=(zid,kind,owner,tuple(rooms))
        if key not in self.resolved:
            self.resolved[key]=self.r.decision(self.rules.resolve(kind,layers,rooms))
        return self.resolved[key]

    def values(self,zid,kind,owner=None):
        return self.r.resolve(self.decision(zid,kind,owner)).data["values"]

    def space(self,ref,parent,zid,template,owner=None,**kwargs):
        kind=ref.split(":")[0]
        if owner is None:
            owner=self.rooms_by_place.get(parent)
        if owner is not None:
            self.rooms_by_place[ref]=owner
        rooms=[kwargs["slot"]] if kind=="room" else (
            [self.r.resolve(parent).data["slot"]] if parent.startswith("room:") else [])
        return self.r.add(ref,parent=parent,decision=self.decision(zid,kind,owner,rooms),
                          template=template,precision="approximate",zone=zid,**kwargs)

    def assemble(self):
        r=self.r
        for zid,z in self.w["zones"].items():
            sid=z["site"]
            site=self.w["sites"][sid]
            place=self.w["places"][site["place"]]
            region=self.rules.region.get(zid)
            rid="region:"+(region if region else "place."+site["place"])
            if rid not in r.records:
                cfg=self.rules.data.get("regions",{}).get(region,{})
                member_ids=cfg["zones"] if region else [
                    k for k,z in self.w["zones"].items() if k not in self.rules.region and
                    self.w["sites"][z["site"]]["place"]==site["place"]]
                creators=[self.w["sites"][self.w["zones"][k]["site"]] for k in member_ids]
                shared=[]
                for group,field in (("eras","era"),("cultures","builder")):
                    keys={s.get(field) for s in creators}
                    if len(keys)==1 and None not in keys:
                        k=next(iter(keys))
                        shared.append((group+"."+k,self.rules.data.get(group,{}).get(k,{})))
                d=self.rules.resolve("region",shared+([("regions."+region,cfg)] if region else []))
                r.add(rid,parent="world:root",name=cfg.get("name",region or place["name"]),
                      decision=r.decision(d),derived=not bool(region))
            zone=self.space("zone:"+zid,rid,zid,"zone",name=z["name"],site=sid,
                    source=zone_refs(self.w,zid),origin=[place["x"],place["y"],z["z"]],
                    frame="local-H",extent="topology",layers=self.rules.data.get("zones",{}).get(zid,{}).get("layers",[]))
            self.outdoors(zid,zone)
            self.buildings(zid,zone)
            self.rooms(zid,zone)
            self.effects(zid,zone)
        self.edges()
        need(set(self.rules.data.get("buildings",{}))=={
            z+"."+k for z,k in self.building_layers},"unknown building override")
        return r

    def outdoors(self,i,zone):
        p=self.values(i,"street")
        court=self.values(i,"court")
        structures=self.w["zones"][i]["infrastructure"]["places"]
        settled=self.rules.data.get("zones",{}).get(i,{}).get("terrain")
        walk=settled=="open" or (not settled and not any(s["form"]!="open" for s in structures))
        # Outlines are relative to the street's own local frame, not global XYZ.
        width=p["streetWidth"]
        path={"woven":[[0,0],[0,6],[3,6],[3,14]],"orthogonal":[[0,0],[0,8],[8,8]],
              "radial":[[0,0],[6,6],[12,6]],"contour":[[0,0],[4,3],[9,3],[13,6]]}[p["grid"]]
        if p["access"]=="procession":
            path=path+[[path[-1][0],path[-1][1]+4]]
        length=sum(((v[0]-u[0])**2+(v[1]-u[1])**2)**0.5 for u,v in zip(path,path[1:]))
        street=self.space("street:"+i,zone,i,"land.path" if walk else "street."+p["grid"],
            sizeH=[width,round(length,3),4],frame="unrolled-H",
            kind="path" if walk else "street",widthH=width,pathH=path,grade="steps" if p.get("ground")=="slope" else "level")
        self.space("surface:"+i+".road",street,i,"surface."+p["surface"],sizeH=[width,round(length,3),0.12])
        court_size={"square":[10,10,4],"stepped":[10,8,5],"ring":[14,14,5],"covered":[9,8,4]}
        c=self.space("court:"+i,zone,i,"land.clearing" if walk else "court."+court["court"],
                     kind="clearing" if walk else "court",sizeH=court_size[court["court"]])
        self.space("surface:"+i+".court",c,i,"surface."+self.values(i,"surface")["surface"],
                   sizeH=[*rsize(self.r,c)[:2],0.1])

    def buildings(self,i,zone):
        plan=self.plans[i]
        for s in self.w["zones"][i]["infrastructure"]["places"]:
            k=s["id"]
            parent=space_key("structure",i,k)
            rooms=[v["box"] for v in plan["rooms"].values() if v.get("place")==k]
            # The envelope is an estimate, never a new passable room.
            if rooms:
                x0,y0=(min(v[n]-v[n+2]/2 for v in rooms) for n in (0,1))
                width,depth=(max(v[n]+v[n+2]/2 for v in rooms)-lo for n,lo in ((0,x0),(1,y0)))
            else:
                width,depth=8,4
            spans=[(plan["levels"][v["level"]]["z"],v["box"][4])
                   for v in plan["rooms"].values() if v.get("place")==k]
            height=max((z+h for z,h in spans),default=3)-min((z for z,h in spans),default=0)
            loc=i+"."+k
            cfg=self.rules.data.get("buildings",{}).get(loc)
            if cfg is not None:
                self.rules._validate_layer(cfg,"buildings."+loc,"origin cultures")
                layers=self.layers[i]
                if "origin" in cfg:
                    need(cfg["origin"] in self.w["sites"],loc+": unknown site")
                    layers=list(self.rules.zone_layers(i,cfg["origin"]))+[
                        (ref,row) for ref,row in self.layers[i]
                        if ref.startswith(("events.","regions.","zones."))]
                for c in cfg.get("cultures",[]):
                    need(c in self.w["cultures"],loc+": unknown culture")
                    layers=layers+[("cultures."+c,self.rules.data.get("cultures",{}).get(c,{}))]
                self.building_layers[i,k]=layers+[("buildings."+loc,cfg)]
            self.space(parent,zone,i,("place."+s["pattern"] if s["pattern"] else "authored."+k),
                       owner=k,site=(cfg or {}).get("origin",self.w["zones"][i]["site"]),
                       place=k,name=s["name"],depth=s["depth"],sizeH=[width,depth,height],
                       form=s["form"],evidence=s["evidence"],match=s.get("match"),status=s["status"])
            e=self.space(space_key("exterior",i,k),parent,i,"exterior."+s["form"])
            if s["depth"]=="trace":
                self.space(space_key("surface",i,k+".trace"),e,i,"historical.trace",sizeH=[width,depth,0.12])
                continue
            f=self.values(i,"facade",k)
            front=self.space(space_key("facade",i,k),e,i,"facade."+f["openings"],sizeH=[width,1,height],
                             bays=ceil(width/f["bayWidth"]))
            self.space(space_key("surface",i,k+".wall"),front,i,"surface.wall",sizeH=[width,0.15,height])
            if s["depth"] in ("partial","full"):
                self.space(space_key("interior",i,k),parent,i,"program."+s["form"],status="planned" if rooms else "unknown")
                if not rooms:
                    self.notices.append(parent+": unknown interior, no rooms supplied")

    def rooms(self,i,zone):
        plan=self.plans[i]
        for name,b in sorted(plan["rooms"].items()):
            owner=b.get("place")
            host=space_key("interior",i,owner) if owner else zone
            tier=b["level"]
            level=space_key("level",i,(owner or "_")+"."+tier)
            z=plan["levels"][tier]["z"]
            if level not in self.r.records:
                self.space(level,host,i,"tier",level=tier,floorH=z)
            x,y,width,depth,height=b["box"]
            kind=b["kind"]
            room=self.space(space_key("room",i,name),level,i,"room."+kind,
                kind=kind,place=owner,name=b["name"],cue=b["cue"],use=b["use"],
                originH=[x-width/2,y-depth/2,z],sizeH=[width,depth,height],planSource=plan["source"],
                pattern=plan.get("variant"),slot=name)
            self.space(space_key("surface",i,"floor."+name),room,i,"surface.floor",sizeH=[width,depth,0.1])
        for k,v in sorted(plan["objects"].items()):
            obj=self.w["objects"][k]
            self.r.add("point:"+k,parent=space_key("room",i,v),source="objects."+k,
                       approach=space_key("room",i,plan.get("stands",{}).get(k,v)),precision=obj["accuracy"],
                       anchor=obj["anchor"],xyz=obj["xyz"],stand=obj["stand"])
        for k,a in sorted(plan["actions"].items()):
            self.r.add(space_key("action",i,k),parent=space_key("room",i,a["room"]),local=k,
                       point="point:"+a["object"] if a.get("object") else None,rule=a)

    def effects(self,i,zone):
        for eid,evt in self.rules.events(i):
            scope=evt.get("rooms",[])
            need(set(scope)<=self.plans[i]["rooms"].keys(),eid+": missing affected rooms")
            if "effect" not in evt:
                continue
            key=evt["effect"]
            condition,obstacle,technique,cue,action=EVENTS[key]
            required={"drain":"sluice","key":"seal","return":"unbar"}.get(technique)
            plan=self.plans[i]
            controls=[k for k in plan["actions"] if k==required]
            links=[k for k,v in plan["links"].items() if set(v.get("requires",[]))&set(controls)]
            links=[k for k in links if not scope or {plan["links"][k]["a"],plan["links"][k]["b"]}&set(scope)]
            effect=self.r.add(space_key("effect",i,eid),parent=zone,event=eid,template="effect."+key,
                    rooms=[space_key("room",i,k) for k in scope],
                    condition=condition,obstacle=obstacle,proposal=action,cue=cue,technique=technique,
                    controls=[space_key("action",i,k) for k in controls],links=[space_key("connection",i,k) for k in links],
                    status="local" if controls and links else "proposal",routes=evt.get("routes",[]))
            for k in links:
                self.local_effects[space_key("connection",i,k)].append(effect)
            for k in evt.get("routes",[]):
                if i in (self.w["routes"][k]["src"],self.w["routes"][k]["dst"]):
                    self.route_effects[k].append(effect)

    def edge(self,ref,i,a,b,data,source,endpoints=None,events=None):
        flags={k:list(data.get(k,[])) for k in ("needs","blocks","sets","clears","requires","unless","moves")}
        ends=[]
        for n,host in enumerate((a,b)):
            end="port:"+ref.split(":",1)[1]+(".a" if n==0 else ".b")
            xyz=(endpoints[n] if endpoints else {}).get("xyz")
            self.r.add(end,parent=host,connection=ref,xyz=xyz,precision="plan" if xyz is not None else "topology")
            ends.append(end)
        examples=[]
        if source!="approach":
            heights=[self.r.resolve(k).data["originH"][2] for k in (a,b)]
            examples=precedents(data["kind"],data,self.plans[i],*heights,self.w["zones"][i])
        self.r.add(ref,parent="world:root" if source=="route" else "zone:"+i,
            precedents=examples,
            a=ends[0],b=ends[1],both=data.get("both",source!="route"),kind=data["kind"],
            template=("link." if source=="plan" else source+".")+data["kind"],widthH=data.get("width",2),
            cue=data.get("cue"),via=data.get("via",[]),source=source,
            decision=self.decision(i,"connection",rooms=(data["a"],data["b"]) if source=="plan" else ()),
            effects=events or self.local_effects.get(ref,[]),optional=data.get("optional",False),**flags)

    def edges(self):
        for zid,p in self.plans.items():
            # These are leaf approaches to the entry. They never bypass a door or grant a flag.
            entrance=space_key("room",zid,p["entry"])
            self.edge("connection:"+zid+".__approach",zid,"street:"+zid,"court:"+zid,
                      dict(kind="path",width=self.values(zid,"street")["streetWidth"]),"approach")
            self.edge("connection:"+zid+".__entrance",zid,"court:"+zid,entrance,dict(kind="threshold"),"approach")
            for k,link in sorted(p["links"].items()):
                self.edge(space_key("connection",zid,k),zid,space_key("room",zid,link["a"]),
                          space_key("room",zid,link["b"]),link,"plan")
        for k,route in sorted(self.w["routes"].items()):
            z=route["src"]
            zones=(z,route["dst"])
            ports=[self.plans[x]["ports"][k] for x in zones]
            hosts=[space_key("room",i,v["room"]) for i,v in zip(zones,ports)]
            self.edge("connection:world."+k,z,*hosts,route,"route",ports,self.route_effects[k])


def rsize(reg,ref):
    return reg.resolve(ref).data["sizeH"]
