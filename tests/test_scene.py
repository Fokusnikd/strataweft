"""End-to-end contract. The fixtures are small original worlds, never client projects."""
import copy
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]/"skill"/"strataweft"
sys.path.insert(0,str(ROOT/"scripts"))
import scene
import scene_catalog as cat
import patterns
import motifs
import world
from registry import Registry, World, Instance, Placement, Variant, Space, canonical
from inheritance import Rules


def sample(name):
    return world.read(ROOT/"assets"/(name+".json"))


def call(*args):
    out=StringIO()
    with redirect_stdout(out):
        result=world.main(list(map(str,args)))
    return result,out.getvalue()


def reverse(value):
    if isinstance(value,dict):
        return {k:reverse(v) for k,v in reversed(value.items())}
    return [reverse(x) for x in value] if isinstance(value,list) else value


class TestScene(unittest.TestCase):
    def setUp(self):
        self.src=sample("procession")
        self.p=sample("scene/procession")

    def compile(self):
        return scene.compile_scene(self.src,self.p)

    def graph(self):
        return scene.load_scene(self.compile())

    def test_complete_catalog(self):
        lib=cat.inventory()
        self.assertEqual(66,sum(r.get("mode")=="prompt" for r in lib.values()))
        for prefix,size in (("place",120),("detail",80),("program",16),("room",50),("link",30),
                            ("technique",6),("effect",16),("precedent",4)):
            self.assertEqual(size,sum(k.startswith(prefix+".") for k in lib),prefix)
        self.assertEqual(set(motifs.LIBRARY),cat.DETAILS.keys()|cat.SURFACES.keys())
        self.assertEqual(set(patterns.ROOMS),cat.FITS.keys()|cat.CLEAR)
        for row in lib.values():
            self.assertTrue(row["consumer"])
            if "related" in row:
                self.assertIn(row["related"],lib)
            for thing in row.get("furniture",[]):
                self.assertIn("type."+thing,lib)
            for room in row.get("rooms",[]):
                self.assertIn("room."+room,lib)

    def test_ownership_and_samples(self):
        g=self.graph()
        self.assertIsInstance(g.resolve("zone:city"),Space)
        self.assertIsInstance(g.resolve("placement:author.left"),Placement)
        self.assertIsInstance(g.resolve("instance:author.old"),Instance)
        self.assertIsInstance(g.resolve("variant:cabinet.oak"),Variant)
        self.assertEqual(len(g.instances_of("type:cabinet")),3)
        self.assertEqual(len(g.instances_of("variant:statue.sister")),2)
        old=g.inspect("instance:author.old")
        self.assertEqual(old["record"]["origin"]["era"],"foundry")
        self.assertEqual(old["effective"]["material"],"ceramic")
        self.assertEqual(old["effective"]["parts"]["door"]["material"],"timber")
        self.assertEqual(old["record"]["history"][0]["at"],151)
        self.assertTrue(g.resolve("instance:author.left").capabilities())
        self.assertFalse(g.resolve("instance:author.left").can_use("container"))
        self.assertTrue(g.resolve("instance:author.left").can_use("container",unlocked=True))
        self.assertFalse(g.resolve("instance:author.right").capabilities())
        binding={"variant:cabinet.oak":"replacement"}
        self.assertEqual([g.representation(i.id,binding)["form"] for i in g.instances_of("variant:cabinet.oak")],
                         ["replacement"]*2)
        self.assertEqual(g.representation("instance:author.old",binding)["source"],"snapshot")
        host=g.resolve("placement:author.left")
        path=[]
        while host.kind!="world":
            path.append(host.kind)
            host=g.resolve(host.data["parent"])
        self.assertEqual(path,"placement room level interior structure zone region".split())
        self.assertFalse(g.document["notices"])

    def test_series_and_local_diffs(self):
        a=self.compile()
        self.p["samples"]["oak"]["values"]["material"]="iron"
        b=self.compile()
        preview=scene.preview(a,b)
        touched=set(preview["changed"])|set(preview["dependent"])
        self.assertIn("instance:author.left",touched)
        self.assertIn("instance:author.right",touched)
        self.assertNotIn("instance:author.old",touched)
        self.assertEqual(b["records"]["instance:author.right"]["local"]["condition"],"worn")
        self.p["items"]["left"]["components"]["lock"]["initial"]="open"
        c=self.compile()
        self.assertEqual(list(scene.preview(b,c)["changed"]),["instance:author.left"])

    def test_era_and_culture_isolation(self):
        def values():
            g=self.graph()
            return {k:g.resolve(k).values(g) for k in ("street:city","room:city.heart","facade:city.sanctum")}
        a=values()
        self.p["eras"]["vigil"]["preset"]="technological"
        b=values()
        self.assertEqual(b["street:city"]["streetWidth"],6)
        self.assertEqual(b["street:city"]["grid"],"contour")
        self.assertEqual(a["room:city.heart"]["ritual"],b["room:city.heart"]["ritual"])
        self.assertNotEqual(a["facade:city.sanctum"]["openings"],b["facade:city.sanctum"]["openings"])
        self.p["cultures"]["order"]["preset"]="scribes"
        c=values()
        self.assertEqual(c["street:city"]["streetWidth"],6)
        self.assertEqual(c["room:city.heart"]["ritual"],"reading")
        self.assertEqual(c["street:city"]["access"],"guarded")
        self.p["eras"]["vigil"]["preset"]="renaissance"
        self.assertEqual(values()["room:city.heart"]["storage"],"carved")

    def test_own_building_age(self):
        self.p["buildings"]={"city.sanctum":{"origin":"works","cultures":["order"]}}
        g=self.graph()
        self.assertEqual(g.resolve("street:city").values(g)["lighting"],"oil")
        self.assertEqual(g.resolve("room:city.turn").values(g)["lighting"],"electric")
        self.assertEqual(g.resolve("room:city.turn").values(g)["ritual"],"offering")
        self.assertEqual(g.resolve("structure:city.sanctum").data["site"],"works")

    def test_heritage_ban_bilingual(self):
        decisions=[]
        for lang in ("ru","en"):
            w=sample("heritage/"+lang+"/world")
            w["zones"]={"a":{"site":"vault"}}
            p=dict(version=1,cultures={"keepers":{"preset":"pilgrims"}})
            rules=Rules(w,p)
            answer=rules.resolve("exterior",rules.zone_layers("a"))
            self.assertEqual(answer["values"]["display"],"mark")
            self.assertIn("statue",answer["why"]["display"]["excluded"])
            decisions.append(answer)
        self.assertEqual(*decisions)

    def test_prohibitions(self):
        self.p["zones"]["city"]["values"]={"display":{"ban":["statue","relief"]}}
        with self.assertRaisesRegex(ValueError,"forbidden representation"):
            self.compile()
        del self.p["items"]["east"]
        g=self.graph()
        self.assertEqual(g.resolve("exterior:city.sanctum").values(g)["display"],"mark")
        self.p["cultures"]["order"]["values"]={"display":{"must":"statue"}}
        with self.assertRaisesRegex(ValueError,"conflict"):
            self.compile()

    def test_extensions(self):
        self.p["properties"]={"salt":{"aliases":["brine","солёность"],"choices":["high","low"],
           "targets":["facade"],"effects":{"high":{"finish":"glazed"}}}}
        self.p["zones"]["city"]["values"]={"солёность":"high","local_patina":3}
        g=self.graph()
        v=g.resolve("facade:city.sanctum").values(g)
        self.assertEqual(v["finish"],"glazed")
        self.assertEqual(v["salt"],"high")
        self.assertEqual(g.document["extensions"]["properties"]["local_patina"]["valueType"],"number")
        self.assertNotIn("local_patina",cat.PROPERTIES)
        self.p["zones"]["city"]["values"]["salt"]="high"
        with self.assertRaisesRegex(ValueError,"repeated alias"):
            self.compile()

    def test_flood_and_return(self):
        g=self.graph()
        event=g.resolve("effect:yard.breach").data
        self.assertEqual(event["status"],"local")
        self.assertEqual(event["links"],["connection:yard.spill"])
        self.assertEqual(event["controls"],["action:yard.sluice"])
        self.assertEqual(g.resolve("room:yard.spill").values(g)["condition"],"flooded")
        change=g.inspect("room:yard.spill")["resolution"]["chronology"][0]
        self.assertEqual(change["year"],229)
        self.assertEqual(change["before"]["condition"],"intact")
        edge=g.resolve("connection:yard.spill")
        self.assertEqual(edge.state(g)["obstacle"],"water")
        self.assertEqual(edge.state(g,local=["sluice"])["obstacle"],"none")
        self.assertEqual(edge.state(g,local=["sluice"])["history"],"flooded")
        self.assertEqual(g.resolve("room:yard.entry").values(g)["condition"],"intact")
        self.assertEqual(g.resolve("street:city").values(g)["condition"],"intact")
        for key,flag in [("yard.spill","sluice"),("city.back","unbar")]:
            e=g.resolve("connection:"+key)
            self.assertFalse(e.available())
            self.assertTrue(e.available(local=[flag],reverse=True))
        self.assertIn("precedent.latch",g.resolve("connection:city.back").data["precedents"])
        self.assertEqual(len(g.routes_from("port:world.bridge.b")),1)
        audit=g.document["checks"]["planning"]
        self.assertEqual(audit["traps"],0)
        self.assertTrue(audit["contents"]["chains"])
        self.assertEqual(audit["contents"]["objects"],audit["contents"]["reachable"])
        self.p["events"]["breach"]["rooms"]=["missing"]
        with self.assertRaisesRegex(ValueError,"affected rooms"):
            self.compile()

    def test_echo(self):
        g=scene.load_scene(scene.compile_scene(sample("echo"),sample("scene/echo")))
        now=g.resolve("instance:author.mirror")
        self.assertEqual(now.data["predecessor"],"instance:author.bath")
        self.assertEqual(now.effective(g)["parts"]["rim"]["condition"],"damaged")
        self.assertEqual(now.effective(g)["condition"],"frozen")
        self.assertEqual(g.resolve(now.data["predecessor"]).effective(g)["condition"],"intact")
        self.assertTrue(any("host" in s for s in g.document["notices"]))

    def test_old_worlds(self):
        for name in ("tide","postal","echo"):
            w=sample(name)
            d=scene.compile_scene(w)
            self.assertEqual(w,sample(name))
            g=scene.load_scene(d)
            self.assertEqual(d["records"],scene.compile_scene(d["world"])["records"])
            self.assertFalse(d["checks"]["errors"])
            if name=="tide":
                lift=g.resolve("connection:world.lift")
                self.assertFalse(lift.available())
                self.assertTrue(lift.available(flags=["steam"]))
                self.assertFalse(g.resolve("connection:world.bridge").available(flags=["steam"],reverse=True))
                self.assertIn("precedent.lift",lift.data["precedents"])
                self.assertTrue(g.resolve("connection:gallery.panel3").data["precedents"])
                self.assertEqual(d["checks"]["traps"],0)
            if name=="postal":
                b=scene.compile_scene(w,{"version":1,"zones":{"office":{"values":{"lighting":"electric"}}}})
                self.assertEqual(d["records"]["room:archive.entry"],b["records"]["room:archive.entry"])
                self.assertNotEqual(d["records"]["room:office.entry"],b["records"]["room:office.entry"])

    def test_determinism_and_saved_version(self):
        a=self.compile()
        self.assertEqual(canonical(a),canonical(scene.compile_scene(reverse(self.src),reverse(self.p))))
        self.src["language"]="en"
        translated=self.compile()
        for key,data in a["records"].items():
            self.assertIn(key,translated["records"])
            if key.startswith(("decision:","variant:","placement:")):
                self.assertEqual(data,translated["records"][key])
        self.src["language"]="ru"
        with patch.dict(cat.PRESETS,extra={"lighting":"oil"}):
            b=self.compile()
            self.assertTrue(scene.preview(a,b)["catalogChanged"])
            self.assertEqual(a["records"],b["records"])
        with patch.dict(cat.PRESETS["medieval"],lighting="electric"):
            g=scene.load_scene(a)
            self.assertEqual(g.resolve("room:city.heart").values(g)["lighting"],"oil")
            self.assertTrue(scene.preview(a,self.compile())["changed"])

    def test_manual_edit_and_placeholder(self):
        self.p["items"]["star"]=dict(zone="city",type="unknown-relic",room="out",label="Star")
        self.p["patches"]={"instance:city.street.light":{"condition":"damaged"}}
        g=self.graph()
        self.assertTrue(g.representation("instance:author.star")["approximate"])
        self.assertTrue(any("placeholder" in n for n in g.document["notices"]))
        self.assertEqual(g.resolve("instance:city.street.light").effective(g)["condition"],"damaged")
        self.p["zones"]["city"]["values"]={"lighting":"daylight"}
        with self.assertRaisesRegex(ValueError,"missing authored targets"):
            self.compile()

    def test_bad_data(self):
        for change,detail in [
            ({"placement":{"offsetH":[-2,0,0]}},"outside owner"),
            ({"placement":{"frontH":0}},"use space"),
            ({"placement":{"offsetH":[0.455,0.405,0]}},"overlapping"),
            ({"history":[{"year":4,"reason":"invalid"}]},"predates"),
            ({"components":{"lock":{"initial":"open"}}},"container"),
            ({"components":{"fly":{}}},"capability"),
            ({"values":{"typo":"timber"}},"declare")]:
            with self.subTest(change=change):
                self.p=sample("scene/procession")
                self.p["items"]["left"].update(change)
                with self.assertRaisesRegex(ValueError,detail):
                    self.compile()

    def test_surveyed_interaction(self):
        self.src=self.compile()["world"]
        self.p.pop("planning")
        # A survey replaces a sketch. A movable fixture yields to the reserved stand.
        item=self.src["objects"]["city_pause"]
        item.update(accuracy="plan",xyz=[-1.26,5.33,4],stand=[-1.26,5.33,4])
        g=self.graph()
        self.assertNotEqual(g.resolve("placement:author.left").data["standH"],[1.24,0.83,0])
        item["stand"]=[-400,0,4]
        with self.assertRaisesRegex(ValueError,"outside stand"):
            self.compile()

    def test_effect_catalog(self):
        for effect in cat.EVENTS:
            self.p["events"]["breach"]={"effect":effect,"zones":["yard"]}
            g=self.graph()
            self.assertEqual(g.document["checks"]["planning"]["traps"],0)
            self.assertEqual(g.resolve("effect:yard.breach").data["status"],
                             "local" if effect in ("occupation","collapse","flood","fire","diversion","partition","quarantine","excavation") else "proposal")

    def test_approved_plan_takes_precedence(self):
        original=self.compile()["world"]
        altered={"version":1,"events":{"breach":{"effect":"occupation","zones":["yard"]}}}
        g=scene.load_scene(scene.compile_scene(original,altered))
        self.assertEqual(original["planning"]["plans"],g.document["world"]["planning"]["plans"])
        self.assertEqual(g.resolve("effect:yard.breach").data["status"],"proposal")

    def test_corrupt_graph(self):
        d=self.compile()
        for ref,field,value in [
            ("port:world.bridge.a","connection","connection:city.back"),
            ("placement:author.left","anchor","room:yard.heart"),
            ("placement:author.left","standH",[0,0,0]),
            ("room:city.heart","parent","world:root"),
            ("instance:author.left","variant","room:city.heart"),
            ("connection:yard.spill","requires",[])]:
            bad=copy.deepcopy(d)
            bad["records"][ref][field]=value
            with self.assertRaises(ValueError):
                scene.audit(World(bad))
            with self.assertRaisesRegex(ValueError,"edited"):
                scene.load_scene(bad)

    def test_cli(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            call("demo",root,"procession")
            original=(root/"world.json").read_bytes()
            f=root/"scene.json"
            self.assertFalse(json.loads(call("scene",root)[1])["applied"])
            self.assertFalse(f.exists())
            call("scene",root,"--apply")
            self.assertEqual(call("scene",root,"--check")[0],0)
            self.assertEqual(len(json.loads(call("scene",root,"--instances","variant:cabinet.oak")[1])),2)
            self.assertIn("resolution",json.loads(call("scene",root,"--inspect","instance:author.left")[1]))
            previous=f.read_bytes()
            self.assertFalse(json.loads(call("scene",root,"--apply")[1])["changed"])
            self.p["items"]["right"]["condition"]="repaired"
            (root/"scene-profile.json").write_text(world.dump(self.p),encoding="utf8")
            self.assertEqual(call("scene",root,"--check")[0],1)
            self.assertEqual(list(json.loads(call("scene",root,"--diff")[1])["diff"]["changed"]),
                             ["instance:author.right"])
            self.assertEqual(previous,f.read_bytes())
            update=json.loads(call("scene",root,"--apply")[1])
            self.assertEqual(Path(update["backup"]).read_bytes(),previous)
            self.assertEqual((root/"world.json").read_bytes(),original)
            data=world.read(f)
            data["records"]["instance:author.left"]["name"]="Author"
            f.write_text(world.dump(data),encoding="utf8")
            with self.assertRaisesRegex(ValueError,"edited"):
                call("scene",root,"--apply")
            self.assertEqual(world.read(f),data)

    def test_catalog_query(self):
        status,text=call("catalog","Шкаф")
        self.assertEqual(status,0)
        self.assertIn("type.cabinet",json.loads(text))
