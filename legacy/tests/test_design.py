"""Strataweft 1.6. All inputs are copied before mutation."""
from copy import deepcopy
from pathlib import Path
import json
import shutil
import subprocess
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"skill"/"strataweft"/"scripts"))
import design
import scene


def scenarios():
    source,profile=design.example("procession16")
    doc=scene.compile_scene(source,profile)
    old=deepcopy(profile)
    old.pop("design")
    flat=deepcopy(source)
    flat["places"]["hill"]["terrain"]="Плоская равнина"
    p=deepcopy(profile)
    p["zones"]["city"].pop("preset")
    p["zones"]["city"]["layers"]=[]
    gift=deepcopy(profile)
    gift["design"]["motifs"].remove("myth.gift")
    other=deepcopy(profile)
    other["cultures"]["order"]["preset"]="scribes"
    upgrades={}
    for key in ("tide","postal","echo"):
        folder=design.ROOT/"assets"
        story=json.loads((folder/(key+".json")).read_bytes())
        path=folder/"scene"/(key+".json")
        original=json.loads(path.read_bytes()) if path.exists() else {"version":1}
        upgrades[key]=scene.compile_scene(story,dict(original,design={"version":1}))
    return dict(upgrades=upgrades,procession16=doc,procession=scene.compile_scene(source,old),
                dispatch=scene.compile_scene(*design.example("dispatch")),
                flat=scene.compile_scene(flat,p),noGift=scene.compile_scene(source,gift),
                wording=scene.compile_scene(dict(source,title="Другая надпись"),profile),
                scribes=scene.compile_scene(source,other))


class Design(unittest.TestCase):
    def setUp(self):
        self.world,self.profile=design.example("procession16")

    def compile(self):
        return scene.compile_scene(self.world,self.profile)

    def test_versioned_and_deterministic(self):
        a,b=deepcopy(self.world),deepcopy(self.profile)
        doc=self.compile()
        self.assertEqual(doc,self.compile())
        self.assertEqual((a,b),(self.world,self.profile))
        self.assertEqual(doc["schema"],"strataweft.scene/2")
        self.assertEqual(scene.load_scene(doc).check(),doc["counts"])
        self.assertFalse(doc["design"]["issues"])

    def test_library(self):
        ev=design.library()
        for row in ev["rules"].values():
            self.assertTrue(row["sources"] and set(row["sources"])<=ev["sources"].keys())
            self.assertTrue(all(row[k] for k in ("label","when","effect","reject","mode","check","confidence","fallback","version")))
        for areas in ev["area"].values():
            for a in areas:
                self.assertIn(a["source"],ev["sources"])
        self.assertIn("myth.return",design.suggest("The return of the waters"))
        self.assertIn("myth.debt",design.suggest("долг общины"))

    def test_conflict_and_reinterpretation(self):
        self.world["myth"]="Запрет нарушен, и дождь исчез."
        self.world["places"]["hill"]["terrain"]="Плоская равнина"
        doc=self.compile()["design"]
        self.assertEqual({o["reason"] for o in doc["issues"]},{"terrain-conflict","interpretation-stale"})
        self.assertIn("myth.limit",doc["story"]["proposals"])
        self.assertNotIn("myth.limit",doc["story"]["approved"])

    def test_refuse_unknown_or_dangerous_parameters(self):
        for extra in (dict(motion={"reach":-1}),dict(motion={"margin":1.2}),dict(seed=-1),dict(implicit=3)):
            with self.assertRaises(ValueError):
                scene.compile_scene(self.world,dict(self.profile,design={**self.profile["design"],**extra}))

    def test_missing_part_and_cycle(self):
        c=self.profile["design"]
        c["bindings"]["city_trace"]["part"]="tail"
        with self.assertRaisesRegex(ValueError,"part missing"):
            self.compile()
        c["bindings"]["city_trace"]["part"]="door"
        c["discoveries"]["seam"]["requires"]=["find:chest"]
        with self.assertRaisesRegex(ValueError,"cyclic"):
            self.compile()

    def test_event_and_bypass(self):
        self.world["routes"]["bridge"]["both"]=False
        with self.assertRaisesRegex(ValueError,"bypass"):
            self.compile()
        self.world["routes"]["bridge"]["both"]=True
        self.profile.pop("events")
        with self.assertRaisesRegex(ValueError,"missing active effect"):
            self.compile()

    def test_removal_requires_review(self):
        doc=self.compile()
        del self.profile["design"]["discoveries"]["chest"]
        diff=scene.preview(doc,self.compile())
        self.assertIn("find:chest",diff["review"])
        self.assertIn("finds",diff["designChanged"])

    @unittest.skipUnless(shutil.which("node"),"Node.js 18+ for physical probes")
    def test_walking_and_obligations(self):
        data=scenarios()
        result=subprocess.run(["node",str(ROOT/"tests"/"design.test.js")],input=json.dumps(data),
                              encoding="utf8",capture_output=True,timeout=120)
        self.assertEqual(result.returncode,0,result.stderr[:1100])
        result=json.loads(result.stdout)
        self.assertEqual(len(result["mutations"]),14)
        if __name__=="__main__":
            print(json.dumps(result,ensure_ascii=True,indent=2))


if __name__=="__main__":
    unittest.main()
