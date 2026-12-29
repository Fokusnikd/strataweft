"""Typed access to the portable scene graph. No rendering or global mutable registry."""
from collections import defaultdict
from copy import deepcopy
from dataclasses import dataclass
from hashlib import sha256
import json
from inheritance import need, finite
from scene_catalog import SCOPE

SCHEMA="strataweft.scene/1"


def canonical(value):
    return json.dumps(value,ensure_ascii=False,allow_nan=False,sort_keys=True,separators=(",",":"))


def digest(value):
    return sha256(canonical(value).encode()).hexdigest()


def plain(value):
    return json.loads(canonical(value))


def vec(v,n=3):
    return isinstance(v,(list,tuple)) and len(v)==n and all(finite(x) for x in v)


@dataclass(frozen=True)
class Record:
    id: str
    data: dict

    @property
    def kind(self):
        return self.id.split(":",1)[0]

    def values(self,world):
        return world.resolve(self.data["decision"]).data["values"] if self.data.get("decision") else {}


class Space(Record):
    def children(self,world):
        return world.children(self.id)


class Variant(Record):
    def instances(self,world):
        return world.instances_of(self.id)


class Instance(Record):
    def can_use(self,capability,flags=(),unlocked=False):
        config=self.data["components"].get(capability)
        lock=self.data["components"].get("lock",{})
        if capability=="container" and lock.get("initial")=="locked" and not unlocked:
            return False
        return config is not None and set(config.get("needs",()))<=set(flags)

    def effective(self,world):
        variant=world.resolve(self.data["variant"]).data
        return dict(variant["properties"],**self.data.get("local",{}))

    def capabilities(self):
        return tuple(sorted(self.data["components"]))


class Placement(Record):
    def area(self):
        d=self.data
        if "offsetH" not in d:
            return None
        x,y,z=d["offsetH"]
        w,l,h=d["sizeH"]
        return (x-w/2,y-l/2,z,x+w/2,y+l/2+d["frontH"],z+h)


class Connection(Record):
    def state(self,world,flags=(),local=(),reverse=False):
        active=self.available(flags,local,reverse)
        values=self.values(world)
        effects=[world.resolve(e).data for e in self.data["effects"]]
        # The lifted obstacle is a view of play state. History stays frozen.
        resolved=[e["event"] for e in effects if active and self.id in e["links"] and e["status"]=="local"]
        return dict(available=active,history=values.get("condition"),resolved=resolved,
                    obstacle="none" if resolved else values.get("obstacle","none"))

    def available(self, flags=(), local=(), reverse=False):
        d=self.data
        return (not reverse or d["both"]) and set(d["needs"])<=set(flags) and not set(d["blocks"])&set(flags) and (
                set(d["requires"])<=set(local) and not set(d["unless"])&set(local))


CLASSES={k:Space for k in SCOPE}
CLASSES.update(variant=Variant,instance=Instance,placement=Placement,connection=Connection)
KINDS=set(CLASSES)|{"type","world","decision","port","point","action","effect","annotation","sample","history"}
REFS={"decision":("decision",),"variant":("variant",),"typeRef":("type",),"instance":("instance",),
      "host":("surface","room","court","facade","street","exterior"),"room":("room",),
      "a":("port",),"b":("port",),"approach":("room",),"point":("point",),
      "appearance":("annotation",),"predecessor":("instance",),"original":("decision",),
      "anchor":("room","street","surface","court","exterior","facade"),"connection":("connection",)}
PARENTS={
    "region":{"world"},"zone":{"region"},"street":{"zone"},"court":{"zone"},
    "structure":{"zone"},"exterior":{"structure"},"interior":{"structure"},
    "facade":{"exterior"},"surface":{"street","court","facade","room","exterior"},
    "level":{"interior","zone"},"room":{"level"},"placement":{"surface","room","court","facade","street","exterior"},
    "port":{"room","street","court","exterior","zone"},"instance":{"world"},"variant":{"type"},
    "connection":{"world","zone"},"point":{"room"},"action":{"room"},"effect":{"zone"},
    "annotation":{"zone","structure","street","court","room","surface","facade","exterior"},
    "type":{"world"},"decision":{"world"},"history":{"world"},"sample":{"world"},
}


class Registry:
    def __init__(self, records=None):
        self.records={}
        self.by_parent=defaultdict(list)
        self.by_variant=defaultdict(list)
        self.at=defaultdict(list)
        self.of_kind=defaultdict(list)
        if records is not None:
            for key,row in records.items():
                self.add(key,**row)

    def add(self,ref,**row):
        k,_,key=ref.partition(":")
        need(k in KINDS and key and ref not in self.records,"invalid or duplicate ID "+ref)
        record=CLASSES.get(k,Record)(ref,row)
        self.records[ref]=record
        self.of_kind[k].append(ref)
        if "parent" in row:
            self.by_parent[row["parent"]].append(ref)
        if k=="instance":
            self.by_variant[row["variant"]].append(ref)
        if k=="placement":
            self.at[row["host"]].append(ref)
        return ref

    def resolve(self,ref):
        need(ref in self.records,"missing reference "+str(ref))
        return self.records[ref]

    def children(self,ref):
        self.resolve(ref)
        return [self.resolve(k) for k in sorted(self.by_parent.get(ref,()))]

    def instances_of(self,ref):
        obj=self.resolve(ref)
        if obj.kind=="type":
            return [i for v in self.children(ref) if v.kind=="variant" for i in self.instances_of(v.id)]
        need(obj.kind=="variant", "expected a type or variant reference")
        return [self.resolve(k) for k in sorted(self.by_variant.get(ref,()))]

    def routes_from(self,port):
        need(self.resolve(port).kind=="port","expected a port")
        return [self.resolve(i) for i in sorted(self.of_kind["connection"])
                if port in (self.records[i].data["a"],self.records[i].data["b"])]

    def decision(self,result):
        key="decision:"+digest(result)[:24]
        if key not in self.records:
            self.add(key,parent="world:root",**result)
        return key

    def dump(self):
        return {k:v.data for k,v in sorted(self.records.items())}

    def inspect(self,ref):
        record=self.resolve(ref)
        data=record.data
        out=dict(id=ref,record=deepcopy(data),children=[r.id for r in self.children(ref)])
        if record.kind in ("type","variant"):
            out["instances"]=[v.id for v in self.instances_of(ref)]
        if record.kind=="instance":
            out["effective"]=record.effective(self)
            out["variant"]=self.resolve(data["variant"]).data
            out["placements"]=[i for i in self.of_kind["placement"] if self.records[i].data["instance"]==ref]
        if record.kind=="connection":
            out["endpoints"]=[self.resolve(data[k]).data for k in ("a","b")]
        if "decision" in data:
            out["resolution"]=self.resolve(data["decision"]).data
        if hasattr(self,"document") and "knowledge" in self.document:
            meta=self.document["knowledge"]
            keys=meta["trace"].get(ref,{})
            out["knowledge"]=dict(byProperty=keys,profiles={k:meta["profiles"][k] for k in sorted(set(keys.values()))})
        return out

    def check(self):
        need(self.of_kind["world"]==["world:root"],"one world root required")
        placements=defaultdict(list)
        for key,obj in self.records.items():
            d=obj.data
            if obj.kind!="world":
                parent=self.resolve(d["parent"])
                need(parent.kind in PARENTS[obj.kind],key+": wrong owner")
                seen={key}
                while parent.kind!="world":
                    need(parent.id not in seen,key+": cycle")
                    seen.add(parent.id)
                    parent=self.resolve(parent.data["parent"])
            for field,kinds in REFS.items():
                if d.get(field) is not None and not (obj.kind=="point" and field=="anchor"):
                    need(self.resolve(d[field]).kind in kinds,key+": wrong reference "+field)
            if d.get("decision"):
                need(self.resolve(d["decision"]).data["target"]==obj.kind,key+": decision scope")
            if "sizeH" in d:
                need(vec(d["sizeH"]) and min(d["sizeH"])>0,key+": invalid size")
            if obj.kind=="placement":
                placements[d["instance"]].append(obj)
                need(d["parent"]==d["host"],key+": placement owner")
                need(finite(d["frontH"]) and d["frontH"]>=0,key+": clearance")
                need(vec(d["offsetH"]) and vec(d["standH"]),key+": invalid point")
                host=self.resolve(d["host"]).data
                item=self.resolve(d["instance"]).data
                need(d["anchor"]==d["host"] and item["zone"]==host["zone"],key+": wrong support")
                need(d["sizeH"]==self.resolve(item["variant"]).data["sizeH"],key+": variant dimensions")
                need(d["facing"]==[0,1,0] and d["standH"][0]==d["offsetH"][0] and d["standH"][2]==0,
                     key+": invalid facing or approach")
                if item["components"]:
                    need(d["frontH"]>0,key+": missing use space")
                need("sizeH" in host,key+": host lacks boundaries")
                a=obj.area()
                need(all(a[i]>=-1e-6 and a[i+3]<=host["sizeH"][i]+1e-6 for i in range(3)),key+": outside host")
                need(all(0<=v<=h for v,h in zip(d["standH"],host["sizeH"])),key+": inaccessible approach")
                need(d["standH"][1]>=a[4]-d["frontH"]-1e-6 and d["standH"][1]<=a[4]+1e-6,key+": wrong use side")
            elif obj.kind=="instance":
                seen={key}
                current=obj
                while "predecessor" in current.data:
                    current=self.resolve(current.data["predecessor"])
                    need(current.id not in seen and current.data["variant"]==d["variant"],key+": broken lineage")
                    seen.add(current.id)
                for change in d["history"]:
                    need(self.resolve(change["decision"]).data["target"]=="instance",key+": bad history")
                variant=self.resolve(d["variant"]).data
                caps=self.resolve(variant["typeRef"]).data["capabilities"]
                need(set(d["components"])<=set(caps),key+": unsupported capability")
                need("lock" not in d["components"] or "container" in d["components"],key+": lock requires container")
            elif obj.kind=="variant":
                need(d["typeRef"]==d["parent"],key+": variant owner")
            elif obj.kind=="connection":
                for effect in d["effects"]:
                    need(self.resolve(effect).kind=="effect",key+": bad effect")
                need(d["a"]!=d["b"] and finite(d["widthH"]) and d["widthH"]>0,key+": invalid connection")
                for port in (d["a"],d["b"]):
                    need(self.resolve(port).data["connection"]==key,key+": endpoint not reciprocal")
            elif obj.kind=="port":
                edge=self.resolve(d["connection"]).data
                need(key in (edge["a"],edge["b"]),key+": unmatched port")
            elif obj.kind=="effect":
                for k in d["rooms"]:
                    need(self.resolve(k).kind=="room" and self.resolve(k).data["zone"]==d["parent"][5:],
                         key+": bad room scope")
                for k in d["controls"]:
                    need(self.resolve(k).kind=="action",key+": bad control")
                for k in d["links"]:
                    need(self.resolve(k).kind=="connection" and key in self.resolve(k).data["effects"],
                         key+": bad effect link")
            elif obj.kind=="decision":
                need(key=="decision:"+digest({k:v for k,v in d.items() if k!="parent"})[:24],key+": edited decision")
        for k in self.of_kind["instance"]:
            need(len(placements[k])==1,k+": expected one active placement")
        for host,keys in self.at.items():
            for i,key in enumerate(keys):
                area=self.resolve(key).area()
                for other in keys[:i]:
                    b=self.resolve(other).area()
                    need(any(area[j+3]<=b[j]+1e-6 or b[j+3]<=area[j]+1e-6 for j in range(3)),
                         f"{key}: clearance overlaps {other}")
        return dict(sorted((k,len(v)) for k,v in self.of_kind.items() if v))


class World(Registry):
    """Read the saved choices. Loading never runs today's templates."""
    def __init__(self,doc):
        need(doc["schema"] in (SCHEMA,"strataweft.scene/2"),"unsupported scene schema")
        self.document=doc
        super().__init__(doc["records"])

    def representation(self,ref,bindings=None):
        obj=self.resolve(ref)
        need(isinstance(obj,Instance),"expected instance")
        variant=self.resolve(obj.data["variant"])
        forms=bindings or {}
        for key in (ref,variant.id,variant.data["typeRef"]):
            if key in forms:
                return dict(source=key,form=forms[key],local=obj.data["local"])
        return dict(source="snapshot", form=variant.data["shape"],local=obj.data["local"],
                    approximate=variant.data.get("fallback",False))
