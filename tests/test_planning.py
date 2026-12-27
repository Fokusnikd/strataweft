"""End-to-end layout acceptance, including deliberate counterexamples."""
import io
import json
from contextlib import redirect_stdout
from copy import deepcopy
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

BASE=Path(__file__).resolve().parents[1]/"skill"/"strataweft"
sys.path.insert(0,str(BASE/"scripts"))
import layouts
import model
import patterns
import planning
import stock
import world


def sample(name="tide"):
    return world.read(BASE/"assets"/(name+".json"))


def source(**cfg):
    return {"version":1,"profiles":{"beacon":cfg},"plans":{}}


def diagram(**cfg):
    w,_=planning.compose(sample(),source(**cfg),"beacon","loop")
    return w,w["planning"]["plans"]["beacon"]


def cli(*argv):
    with redirect_stdout(io.StringIO()) as buf:
        status=world.main(list(map(str,argv)))
    return status,buf.getvalue()


class Choice(unittest.TestCase):
    def test_catalog(self):
        for p in patterns.PLACES.values():
            self.assertIn(p.form,patterns.PROGRAMS)
            self.assertIn(p.depth,planning.DEPTHS)
            for pair in (p.name,p.survival,p.reading):
                self.assertTrue(all(pair))
        for form,group in patterns.PROGRAMS.items():
            self.assertTrue(set(group.split())<=patterns.ROOMS.keys(),form)
        self.assertTrue(patterns.SUBJECTS.keys()<=patterns.PLACES.keys())
        for q,key in [("усыпальница","place.crypt"),("ledge","room.ledge"),("лестница","link.stairs"),
                      ("technique.drain","technique.drain")]:
            self.assertIn(key,cli("find",q)[1])

    def test_right_place_and_author_exception(self):
        def first(**cfg):
            w,alt=planning.compose(sample(),source(**cfg))
            return w["zones"]["beacon"]["infrastructure"]["places"],alt
        p,_=first(types=["tombs"],tags=["burial","underground"])
        self.assertEqual(p[0]["pattern"],"crypt")
        p,_=first(types=["market"],tags=["burial","public"])
        self.assertNotEqual(p[0]["id"],"crypt")
        p,_=first(types=["market"],tags=["burial"],pin=["crypt"],edits={"crypt":{"name":"Family crypt"}})
        self.assertEqual((p[0]["name"],p[0]["status"]),("Family crypt","pinned"))
        p,alt=first(types=["tombs"],tags=["automation"])
        self.assertFalse({r["id"] for r in p+alt["beacon"]}&{"urns","crypt","pyre"})
        p,_=first(types=["tombs"],tags=["cremation","automation"])
        self.assertEqual(p[0]["id"],"pyre")
        with self.assertRaisesRegex(ValueError,"pin conflicts"):
            first(types=["tombs"],tags=["automation"],pin=["pyre"])
        p,_=first(types=["tombs"],tags=["burial"],reject={"crypt":"Slabs lost"})
        self.assertFalse(any(i["id"]=="crypt" for i in p))
        p,_=first(empty="The storm erased everything.")
        self.assertEqual(p,[])

    def test_pin_respects_prohibitions(self):
        w=sample()
        w["zones"]["beacon"]["setting"]={"context":{"types":["forge"],"tags":["automation"],"forbid":["machine"]}}
        with self.assertRaisesRegex(ValueError,"machine"):
            planning.compose(w,source(pin=["assembly"]))

    def test_generic_family_does_not_invent_a_building(self):
        w,_=planning.compose(sample("postal"))
        self.assertEqual([z["infrastructure"]["places"][0]["id"] for z in w["zones"].values()],
                         ["post","chart","kiosk"])
        blank,_=planning.compose(sample("echo"))
        self.assertTrue(blank["zones"]["ice"]["infrastructure"]["empty"])
        self.assertEqual(blank["zones"]["ice"]["infrastructure"]["places"],[])

    def test_custom_place_and_background(self):
        extra={"signal":dict(name="Signal",trace="A notch",reading="Fired once",survival="High up",
                             reason="Witness",depth="facade")}
        w,p=diagram(add=extra)
        self.assertTrue(all(r["place"] is None for r in p["rooms"].values()))
        self.assertFalse(model.check(w))
        bad=deepcopy(w)
        bad["zones"]["beacon"]["infrastructure"]["places"][0]["trace"]="Untracked edit"
        self.assertIn("stale",str(model.check(bad)))
        with self.assertRaisesRegex(ValueError,"edited infrastructure"):
            planning.compose(bad)
        with self.assertRaisesRegex(ValueError,"conflicting"):
            diagram(add=extra,empty="Nothing")

    def test_bookkeeping_and_locality(self):
        w,p=diagram(types=["tombs"],tags=["burial"])
        self.assertIn("plans.beacon",model.impact(w,["profiles.beacon"]))
        self.assertIn("plans.beacon",model.records(w))
        v=deepcopy(w)
        v["planning"]["profiles"]["beacon"]["edits"]={"crypt":{"name":"Keeper's vault"}}
        revised,_=planning.compose(v)
        self.assertEqual([k for k in w["zones"] if revised["zones"][k]!=w["zones"][k]],["beacon"])
        self.assertEqual(revised["planning"]["plans"]["beacon"],p)
        v["planning"]["profiles"]["beacon"]["reject"]={"crypt":"Burial banned"}
        with self.assertRaisesRegex(ValueError,"review edits"):
            planning.compose(v)


class Progression(unittest.TestCase):
    def assert_bad(self,w,part):
        self.assertIn(part," ".join(model.analyze(w)["errors"]))

    def test_each_technique_and_incomplete_search(self):
        for key in planning.TECHNIQUES:
            w,p=diagram(techniques=[key])
            self.assertEqual(model.analyze(w)["errors"],[],key)
        w,p=diagram(techniques=list(planning.TECHNIQUES))
        r=model.analyze(w)
        self.assertFalse(r["errors"])
        self.assertGreater(r["planning"]["states"],r["states"])
        self.assertIn("INCOMPLETE",str(model.analyze(w,limit=r["states"])["errors"]))

    def test_key_behind_its_door(self):
        w,p=diagram(techniques=["key"])
        p["actions"]["seal"]["room"]="sealed"
        self.assert_bad(w,"LAYOUT_UNREACHABLE")

    def test_bad_height_overlap_and_dangling_edges(self):
        w,p=diagram()
        p["links"]["entry_heart"]["kind"]="stairs"
        self.assert_bad(w,"level change")
        p["links"]["entry_heart"]["kind"]="passage"
        p["rooms"]["heart"]["box"]=p["rooms"]["turn"]["box"]
        self.assert_bad(w,"overlaps")
        w,p=diagram()
        del p["ports"][next(iter(p["ports"]))]
        self.assert_bad(w,"world connection")
        w,p=diagram()
        p["links"]["entry_heart"]["needs"]=["phantom"]
        self.assert_bad(w,"unknown")
        w,p=diagram()
        p["rooms"]["entry"]["box"][1]=float("nan")
        self.assert_bad(w,"expected [cx")

    def test_drop_trap_and_water(self):
        w,p=diagram(techniques=["drop","drain"])
        del p["links"]["climb"]
        self.assert_bad(w,"LAYOUT_TRAP")
        w,p=diagram(techniques=["drain"])
        p["links"]["spill"]["unless"]=["sluice"]
        self.assert_bad(w,"incompatible")
        w,p=diagram(techniques=["drain"])
        # Draining makes the room reachable but destroys its only escape.
        p["links"]["spill"]["both"]=False
        self.assert_bad(w,"LAYOUT_TRAP")

    def test_direction_and_advanced_route(self):
        w,p=diagram(techniques=["return"])
        p["actions"]["unbar"]["room"]="entry"
        self.assert_bad(w,"far side")
        w,p=diagram(techniques=[])
        p["links"]["turn_spur"].update(kind="combo",needs=["steam","seal"],
            moves=["steam","seal","steam"],optional=True)
        self.assertEqual(model.analyze(w)["errors"],[])
        p["links"]["turn_spur"]["optional"]=False
        self.assert_bad(w,"advanced combo")

    def test_protected_changes(self):
        w,p=diagram(techniques=[])
        p["locks"]=["rooms.entry"]
        p["rooms"]["out"]["name"]="OUTLET"
        revised,_=planning.compose(w,zone="beacon",variant="fork")
        updated=revised["planning"]["plans"]["beacon"]
        self.assertEqual(updated["rooms"]["entry"],p["rooms"]["entry"])
        self.assertEqual(updated["rooms"]["out"]["name"],"OUTLET")
        self.assertNotEqual(updated["rooms"]["heart"],p["rooms"]["heart"])
        self.assertEqual(model.check(revised),[])
        updated["source"]="authored"
        with self.assertRaisesRegex(ValueError,"authored plan"):
            planning.compose(revised,zone="beacon",variant="loop")

    def test_all_legacy_worlds(self):
        for name in ["tide","postal","echo"]:
            w=sample(name)
            coarse=model.analyze(w)
            self.assertNotIn("planning",coarse)
            w=stock.populate(w,coarse)
            for i in w["zones"]:
                w,_=planning.compose(w,zone=i)
            report=model.analyze(w)
            self.assertFalse(report["errors"],name)
            self.assertEqual(report["planning"]["contents"]["reachable"],len(w["objects"]))
            self.assertEqual(report["path"],coarse["path"])
            self.assertEqual(planning.compose(w)[0],w)
            html=planning.viewer(w)
            self.assertNotIn("__LAYOUT__",html)
            self.assertIn('id="atlas-data"',html)

    def test_cli_roundtrip_and_escape(self):
        with TemporaryDirectory() as folder:
            cli("demo",folder,"tide")
            path=Path(folder)/"world.json"
            w=world.read(path)
            w["title"]="</script><em>name</em>"
            path.write_text(world.dump(w),encoding="utf8")
            raw=path.read_bytes()
            args=["plan",folder,"--zone","beacon"]
            status,preview=cli(*args,"--alternatives")
            self.assertEqual(status,0)
            self.assertIn("alternatives",json.loads(preview))
            self.assertEqual(path.read_bytes(),raw)
            backup=json.loads(cli(*args,"--apply")[1])["backup"]
            self.assertEqual(Path(backup).read_bytes(),raw)
            self.assertFalse(json.loads(cli(*args,"--apply")[1])["applied"])
            self.assertEqual(cli("stock",folder,"--apply")[0],0)
            self.assertEqual(cli("validate",folder)[0],0)
            status,log=cli("build",folder)
            self.assertEqual(status,0)
            atlas=Path(log.splitlines()[0]).parent
            page=(atlas/"layout.html").read_text(encoding="utf8")
            self.assertNotIn("</script><em>",page)
            self.assertIn("layout.html",(atlas/"world.md").read_text(encoding="utf8"))
            self.assertEqual(world.read(atlas/"snapshot.json"),world.read(path))

    def test_bilingual_examples(self):
        for lang,name,node,count in (("ru","tide","beacon",3),("en","postal","office",1)):
            with TemporaryDirectory() as folder:
                cli("demo",folder,name)
                self.assertEqual(cli("stock",folder,"--apply")[0],0)
                status,log=cli("plan",folder,"--profile",BASE/"assets"/"planning"/(lang+".json"),
                               "--zone",node,"--apply")
                self.assertEqual(status,0,log)
                w=world.read(Path(folder)/"world.json")
                self.assertEqual(len(w["planning"]["plans"][node]["levels"]),count)
                self.assertIn('<html lang="'+lang+'">',planning.viewer(w))
                self.assertEqual(cli("build",folder)[0],0)


if __name__=="__main__":
    unittest.main()
