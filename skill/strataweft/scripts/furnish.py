"""Attach each fixture once. Hints, reusable designs, items and gameplay points stay distinct."""
from collections import defaultdict
from copy import deepcopy
from inheritance import need, fields, finite, ident, union
import library_data
from scene_catalog import FURNITURE, FITS, CLEAR, DETAILS, SURFACES
from registry import digest, vec
from scene_space import space_key, rsize


def validate_components(parts,allowed,world):
    need(isinstance(parts,dict) and set(parts)<=set(allowed),"unsupported capability")
    for name,v in parts.items():
        need(isinstance(v,dict),"component must be a record")
        if name=="container":
            need(type(v.get("slots")) is int and v["slots"]>0,"container slots")
        if name=="lock":
            need("container" in parts and v.get("initial") in ("open","locked","closed"),"lock requires container and initial state")
        if name=="conceals":
            need(v.get("route") in world["routes"],"unknown hidden route")
        if "needs" in v:
            need(set(v["needs"])<=world["flags"].keys(),"unknown required flag")
        if "point" in v:
            need(v["point"] in world.get("objects",{}),"missing interaction point")


def origin_record(w,sid):
    site=w["sites"][sid]
    return dict(site=sid,era=site["era"],culture=site.get("builder"),year=site["year"])


class Furnisher:
    def __init__(self,builder):
        self.b=builder
        self.r=builder.r
        self.rules=builder.rules
        self.w=builder.w
        self.notices=builder.notices
        self.claimed=defaultdict(set)
        self.stands=defaultdict(list)
        for k in self.r.of_kind["point"]:
            pt=self.r.resolve(k).data
            if pt["precision"]=="plan":
                room=self.r.resolve(pt["approach"])
                self.stands[room.id].append([a-b for a,b in zip(pt["stand"],room.data["originH"])])
        self.matched=set()

    def fill(self,after_rooms=None):
        for name,(label,size,shape,allowed) in FURNITURE.items():
            self.r.add("type:"+name,parent="world:root",label=label,sizeH=list(size),shape=shape,capabilities=allowed.split())
        # Explicit objects first. One user's addition cannot steal an authored position.
        for key,row in sorted(self.rules.data.get("items",{}).items()):
            zid=row["zone"]
            room=space_key("room",zid,row.get("room",self.b.plans[zid]["entry"]))
            self.r.resolve(room)
            self.item("author."+key,zid,room,row["type"],"items."+key,row,required=True)
        for i,z in self.w["zones"].items():
            self.details(i,z)
            self.rooms(i)
            self.outdoor(i)
        if after_rooms:
            after_rooms()
        patches=self.rules.data.get("patches",{})
        need(set(patches)<=self.matched, "conflict: missing authored targets "+str(sorted(set(patches)-self.matched)))
        for link,row in self.rules.data.get("reuse",{}).items():
            fields(row,"from to kept","reuse."+link)
            fact=self.w["links"].get(link)
            need(fact and fact["kind"] in ("time","heritage"),link+": expected historical connection")
            a,b=[self.r.resolve(row[k]) for k in ("from","to")]
            need(a.kind==b.kind=="instance" and a.id!=b.id and "predecessor" not in b.data,link+": bad lineage")
            for item,direction in ((a,"src"),(b,"dst")):
                need(self.w["zones"][item.data["zone"]]["site"]==fact[direction],link+": wrong historical site")
            need(a.data["variant"]==b.data["variant"] and a.data["origin"]==b.data["origin"],link+": lost identity")
            parts=a.data["local"].get("parts",{})
            need(isinstance(row["kept"],list) and row["kept"],link+": missing preserved detail")
            for part in row["kept"]:
                need(part in parts and part not in b.data["local"].get("parts",{}),link+": missing or overwritten part")
                b.data["local"].setdefault("parts",{})[part]=deepcopy(parts[part])
            b.data.update(predecessor=a.id,continuity=link,kept=row["kept"])

    def position(self,ref,host,size,clearance,manual):
        width,depth,height=rsize(self.r,host)
        w,d,h=size
        fields(manual,"offsetH frontH","placement "+ref)
        front=manual.get("frontH",clearance)
        need(finite(front) and front>=0,ref+": clearance")
        explicit=manual.get("offsetH")
        def free(x,y,z):
            if min(x-w/2,y-d/2,z)<-1e-7 or x+w/2>width+1e-7 or y+d/2+front>depth+1e-7 or z+h>height:
                return False
            a=(x-w/2,y-d/2,z,x+w/2,y+d/2+front,z+h)
            if any(a[0]<u<a[3] and a[1]<v<a[4] for u,v,_ in self.stands[host]):
                return False
            for k in self.r.at[host]:
                other=self.r.resolve(k).area()
                if all(a[n+3]>other[n]+1e-6 and other[n+3]>a[n]+1e-6 for n in range(3)):
                    return False
            return True
        if explicit is None:
            # Preserve the middle as a circulation strip. Try north edge, then side bays.
            found=None
            for back in [0.08,depth-(d+front)-0.08]:
                for index in range(min(int(width*4)+1,100)):
                    left=0.08+index*0.25
                    x=left+w/2
                    if abs(x-width/2)<w/2+0.45:
                        continue
                    y=back+d/2
                    if free(x,y,0):
                        found=[x,y,0]
                        break
                if found:
                    break
            if not found:
                return None
        else:
            need(vec(explicit) and free(*explicit),ref+": placement conflict, outside owner or overlapping an approach")
            found=explicit
        x,y,z=found
        return dict(parent=host,host=host,offsetH=[round(n,6) for n in found],
                    sizeH=list(size),frontH=front,standH=[round(x,6),round(y+d/2+front/2,6),0],
                    facing=[0,1,0],frame="host-min-H",precision="approximate",
                    anchor=host,method="author" if explicit else "wall-bay")

    def item(self,key,i,host,kind,source,row=None,required=False,appearance=None):
        row=deepcopy(row or {})
        ref="instance:"+key
        patch=self.rules.data.get("patches",{}).get(ref)
        if patch is not None:
            self.matched.add(ref)
            fields(patch,"omit condition label components placement sample values",ref)
            if patch.get("omit"):
                need(not required, ref+": remove the authored source instead")
                return None
            row.update(patch)
            self.rules._validate_layer(row,ref,"type zone room origin history components condition placement label sample")
        owner=self.b.rooms_by_place.get(host)
        sid=(self.r.resolve(space_key("structure",i,owner)).data["site"] if owner else self.w["zones"][i]["site"])
        origin=row.get("origin",sid)
        layers=self.b.building_layers.get((i,owner),self.b.layers[i]) if "origin" not in row else list(self.rules.zone_layers(i,origin))
        sample=row.get("sample")
        definition=self.rules.data.get("samples",{}).get(sample)
        if definition is not None:
            need(definition["type"]==kind,key+": wrong sample type")
            layers=layers+[("samples."+sample,definition)]
        layers=layers+[(source,row)]
        rooms=[self.r.resolve(host).data["slot"]] if host.startswith("room:") else []
        initial=self.rules.resolve("instance",layers,rooms)
        history=[]
        parts={}
        for n,ch in enumerate(row.get("history",[])):
            scope=ch.get("part","whole")
            need(ident(scope),ref+": invalid part")
            node=list(layers)
            if ch.get("culture"):
                culture=ch["culture"]
                node.append(("cultures."+culture,self.rules.data.get("cultures",{}).get(culture,{})))
            node.append((source+".history."+str(n),dict(ch,year=self.rules.history_entry(ch))))
            resolved=self.rules.resolve("instance",node,rooms)
            history.append(dict(**ch,at=self.rules.history_entry(ch),decision=self.r.decision(resolved)))
            if scope=="whole":
                layers=node
            else:
                old=parts.setdefault(scope,{})
                props=set(ch.get("values",{}))
                if ch.get("culture") or ch.get("preset"):
                    props.update(k for k,v in resolved["values"].items() if v!=initial["values"].get(k))
                old.update({k:resolved["values"][k] for k in props if k in resolved["values"]})
        if "condition" in row:
            layers=layers+[(source+".condition",{"values":{"condition":{"must":row["condition"]}}})]
        now=self.rules.resolve("instance",layers,rooms)
        properties=initial["values"]
        form=self.b.values(i,"room",owner)
        if "origin" in row:
            form=self.rules.resolve("room",list(self.rules.zone_layers(i,origin)))["values"]
        need(isinstance(kind,str) and kind,ref+": missing type")
        unknown=kind not in FURNITURE
        if unknown:
            self.notices.append(ref+": unknown type "+kind+"; labelled placeholder")
        typ="marker" if unknown else kind
        type_ref="type:"+typ
        label,size,shape,allowed=FURNITURE[typ]
        if typ=="cabinet":
            shape+="."+form["storage"]
        if typ=="lamp":
            shape+="."+form["lighting"]
        if typ in ("statue","relief","mark"):
            side="interior" if host.startswith("room:") else "exterior"
            try:
                self.rules.resolve(side,self.b.building_layers.get((i,owner),self.b.layers[i])+[
                    ("item."+key,{"values":{"display":{"must":typ}}})])
            except ValueError:
                need(not required,ref+": forbidden representation")
                return None
        value={k:v for k,v in properties.items() if k!="condition"}
        if unknown:
            value["unknownType"]=kind
        if sample is not None:
            need(ident(sample),ref+": invalid sample ID")
        design=dict(typeRef=type_ref,shape=shape,properties=value,sizeH=list(size),fallback=unknown,sample=sample)
        variant="variant:"+typ+"."+(sample or digest(design)[:16])
        if variant in self.r.records:
            need(self.r.resolve(variant).data==dict(design,parent=type_ref),ref+": incompatible shared sample "+variant)
        components=row.get("components",{})
        validate_components(components,allowed.split(),self.w)
        host_values=self.r.resolve(host).values(self.r)
        front=0.12 if typ in ("relief","mark","lamp","board") and not components else (
            host_values.get("clearance",self.b.values(i,"room",owner)["clearance"]))
        placement=self.position(ref,host,size,front,row.get("placement",{}))
        if placement is None:
            need(not required and patch is None,ref+": no safe space, adjust placement")
            self.notices.append(ref+": no safe free bay, review proposal")
            return None
        if variant not in self.r.records:
            self.r.add(variant,parent=type_ref,**design)
        local={k:v for k,v in now["values"].items() if value.get(k)!=v}
        if "condition" in row:
            self.rules._validate_choice("condition",row["condition"])
        local["condition"]=now["values"].get("condition","intact")
        if parts:
            local["parts"]=parts
        self.r.add(ref,parent="world:root",zone=i,variant=variant,decision=self.r.decision(now),
            original=self.r.decision(initial),origin=origin_record(self.w,origin),local=local,
            name=row.get("label",kind if unknown else label),components=components,
            template=source,history=history,appearance=appearance,authored=required or patch is not None)
        self.r.add("placement:"+key,instance=ref,**placement)
        self.claimed[host].add(typ)
        return ref

    def details(self,i,z):
        places=z["infrastructure"]["places"]
        plan=self.b.plans[i]
        for side in ("interior","exterior"):
            for detail in sorted(z["setting"][side]["elements"],key=lambda d:d["id"]):
                code=detail["id"]
                ref=space_key("annotation",i,side+"."+code)
                family=code.removesuffix("_interior").removesuffix("_exterior")
                def score(p):
                    from patterns import PLACES
                    rule=PLACES.get(p["pattern"])
                    if rule and family in rule.families:
                        return 0
                    if p["appearance"][side]==code:
                        return 1
                    return 2
                eligible=[s for s in places if side=="exterior" or s["depth"] in ("full","partial")]
                eligible.sort(key=lambda x:(score(x),x["id"]))
                owner=eligible[0] if eligible and (len(eligible)==1 or score(eligible[0])<score(eligible[1])) else None
                host=None
                if owner:
                    k=owner["id"]
                    if side=="interior":
                        candidates=[(n,r) for n,r in plan["rooms"].items() if r.get("place")==k and r["kind"] not in CLEAR]
                        candidates.sort(key=lambda pair:(DETAILS.get(code) not in FITS.get(pair[1]["kind"],"").split(),pair[0]!="heart",pair[0]))
                        if candidates:
                            host=space_key("room",i,candidates[0][0])
                    else:
                        host=space_key("surface",i,k+".trace") if owner["depth"]=="trace" else space_key("facade",i,k)
                info=dict(parent=host or "zone:"+i,template="detail."+code,side=side,
                          placement=detail["placement"],name=detail["name"],evidence=detail["evidence"],
                          status="suggested" if host else "unresolved",surface=SURFACES.get(code))
                self.r.add(ref,**info)
                if not host:
                    self.notices.append(ref+": ambiguous or missing host; kept as a cue")
                    continue
                typ=DETAILS.get(code)
                if typ=="orrery" and self.b.values(i,"room",k)["craft"]=="modular":
                    typ="console"
                    detail={**detail,"name":"Пульт демонстрации" if self.w["language"]=="ru" else "Demonstration console"}
                    self.r.resolve(ref).data["name"]=detail["name"]
                if typ:
                    if typ in ("statue","relief","mark"):
                        display=self.b.values(i,side,k)["display"]
                        if display!="none":
                            typ=display
                    if typ not in self.claimed[host]:
                        self.item(i+".detail."+side+"."+code,i,host,typ,"detail."+code,
                                  row={"label":detail["name"]},appearance=ref)

    def rooms(self,i):
        p=self.b.plans[i]
        for k,r in sorted(p["rooms"].items()):
            typ=r["kind"]
            host=space_key("room",i,k)
            values=self.r.resolve(host).values(self.r)
            if typ in CLEAR:
                continue
            choices=FITS.get(typ,"").split()
            if values["craft"]=="modular":
                choices=[{"orrery":"console","microscope":"console","vitrine":"rack"}.get(n,n) for n in choices]
            if typ=="votive":
                choices=[{"reading":"lectern","washing":"basin","assembly":"bench"}.get(values["ritual"],"bowl")]
            if typ=="vault" and "cremation" in self.w["zones"][i]["setting"]["context"]["tags"]:
                choices=["urn"]
            if typ=="bay" and values["craft"]=="modular":
                choices=["console"]
            if typ=="control" and values["craft"]!="modular":
                choices=["winch"]
            if self.b.resolve_access and k=="heart":
                programme=library_data.read("recipes")["items"].get(r.get("place"),[])
                choices=programme+choices
            if values["density"]=="sparse":
                choices=choices[:1]
            if typ in ("hall","reading","nave","votive","records") and values["lighting"]!="daylight":
                choices.append("lamp")
            if values["density"]=="abundant" and typ in ("reading","records","hall","stage"):
                choices.append("cabinet")
            for name in union(choices):
                if name=="bench":
                    name=values["seating"]
                if name=="none" or name in self.claimed[host]:
                    continue
                if name=="chest" and "chests" in self.w["zones"][i].get("review",{}).get("empty",{}):
                    continue
                self.item(i+".room."+k+"."+name,i,host,name,"room."+typ)

    def outdoor(self,i):
        court="court:"+i
        values=self.b.values(i,"court")
        if values["access"]=="procession":
            self.item(i+".court.rite",i,court,"bowl","property.ritual")
        if values["seating"]!="none" and values["density"]!="sparse":
            self.item(i+".court.seat",i,court,values["seating"],"property.seating")
        show=self.b.values(i,"exterior")["display"]
        if show!="none" and not any(show in types for key,types in self.claimed.items()
                                      if key.startswith(("facade:"+i+".","room:"+i+"."))):
            self.item(i+".court.memorial",i,court,show,"property.display")
        if self.b.values(i,"street")["lighting"]!="daylight":
            self.item(i+".street.light",i,"street:"+i,"lamp","property.lighting")
