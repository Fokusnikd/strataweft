"""Regression tests for the recorded knowledge, portable snapshot and consumer."""
import copy
import json
from pathlib import Path
import shutil
import sys
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(ROOT/"skill/strataweft/scripts"),str(ROOT/"tests")]
import audit_knowledge as evidence
import catalog_index
import design
import interview
import knowledge
import library_data
import patterns
from registry import digest
import scene
import scene_catalog
import showcase


def decision(doc,target):
    r=doc["records"]
    return r[r[target]["decision"]]["values"]


class TestKnowledge(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.docs={k:scene.compile_scene(*showcase.example(k)) for k in showcase.SAMPLES}

    def test_semantic_index_and_counts(self):
        stats=catalog_index.audit()
        self.assertEqual(stats["profiles"],{"era":12,"culture":16,"land":10,"myth":24,"belief":12})
        self.assertEqual(stats["prompts"],66)
        self.assertEqual(stats["roleCoverage"],dict(place=120,program=16,room=50,link=30,type=60))
        for key,total in dict(family=24,effect=16,detail=80,property=25).items():
            self.assertEqual(stats["groups"][key],total)
        book=scene_catalog.inventory()
        for k,v in book.items():
            self.assertIn("version",v)
            self.assertIn("provenance",v)
            if k.startswith("place."):
                self.assertTrue(v["neighbours"],k)
                self.assertTrue(v["name"][0] and v["name"][1])
                self.assertIn(v["related"],book)
            if k.startswith("property."):
                self.assertIn(v["valueType"],("number","enum"))
                self.assertIn("must",v["priority"])
                self.assertTrue(v["application"])
        self.assertIn("observatory",book["place.institute"]["neighbours"])
        self.assertIn("automation",book["place.lab"]["requires"])
        self.assertEqual(len(knowledge.sources()),stats["sources"])

    def test_profiles_have_effects_and_are_bilingual(self):
        for k,entry in library_data.read("profiles").items():
            self.assertTrue({"label","trace","sources","cues"}<=entry.keys())
            self.assertTrue(entry["sources"])
            self.assertTrue(scene_catalog.PRESETS[k],k)
            if k.startswith("belief."):
                self.assertTrue({"institution","focus","taboo"}<=entry["practice"].keys())
                for statement in entry["practice"].values():
                    self.assertIn(" / ",statement)
        self.assertEqual(set(library_data.read("recipes")["finds"]),set(__import__("motifs").TYPES))

    def test_only_permission_changes(self):
        a,b=[copy.deepcopy(showcase.example(k)) for k in ("institute","permit")]
        a[1]["knowledge"]["zones"]["school"]["access"]="guarded"
        self.assertEqual(a,b)
        opened,shut=self.docs["institute"],self.docs["permit"]
        self.assertEqual(opened["world"]["eras"],shut["world"]["eras"])
        self.assertEqual(decision(opened,"structure:school.institute"),decision(shut,"structure:school.institute"))
        self.assertNotIn("action:school.permit",opened["records"])
        self.assertEqual(shut["records"]["action:school.permit"]["parent"],"room:school.entry")
        self.assertEqual(shut["records"]["connection:school.heart_spur"]["requires"],["permit"])
        self.assertEqual(shut["design"]["finds"]["find:trace_school"]["requires"],["action:school.permit"])

    def test_only_period_changes(self):
        a,b=[copy.deepcopy(showcase.example(k)) for k in ("permit","systems")]
        a[1]["knowledge"]["eras"]["lens"]["use"]=["era.technological"]
        self.assertEqual(a,b)
        early,late=self.docs["permit"],self.docs["systems"]
        def types(d):
            return {v["typeRef"] for k,v in d["records"].items() if k.startswith("variant:")}
        self.assertIn("type:orrery",types(early)-types(late))
        self.assertIn("type:console",types(late)-types(early))
        for d in early,late:
            self.assertEqual(decision(d,"street:school")["access"],"guarded")
            self.assertEqual(d["records"]["structure:school.institute"]["form"],"institute")
            self.assertEqual(d["records"]["instance:author.old"]["origin"]["site"],"radio")
            self.assertEqual(d["records"]["instance:author.old"]["local"]["parts"]["door"]["material"],"timber")
            self.assertEqual(decision(d,"instance:author.old")["material"],"ceramic")
        for prop in ("material","roof","craft","structure","route"):
            self.assertNotEqual(decision(early,"structure:school.institute")[prop],
                                decision(late,"structure:school.institute")[prop])
        self.assertEqual(early["design"]["finds"]["find:trace_school"]["kind"],"collectibles")
        self.assertEqual(late["design"]["finds"]["find:trace_school"]["kind"],"devices")

    def test_resolved_usage_is_bidirectional(self):
        d=self.docs["permit"]
        meta=d["knowledge"]
        self.assertEqual(meta["trace"]["region:place.salt"]["grid"],"era.enlightenment")
        self.assertEqual(meta["trace"]["street:school"]["grid"],"land.hills")
        self.assertEqual(meta["trace"]["room:school.spur"]["material"],"era.enlightenment")
        self.assertEqual(meta["trace"]["instance:author.old"]["material"],"era.technological")
        self.assertIn("grid",meta["coverage"]["era.enlightenment"]["displaced"])
        self.assertIn("roof",meta["coverage"]["era.technological"]["notApplicable"])
        for key in self.docs:
            original=self.docs[key]
            baked=json.loads(json.dumps(original))
            self.assertEqual(scene.load_scene(baked).check(),original["counts"])
            self.assertEqual(baked,original)
            self.assertFalse(scene.preview(baked,original)["knowledgeChanged"])
            self.assertIn("room."+baked["records"][next(k for k in baked["records"] if k.startswith("room:"))]["kind"],baked["knowledge"]["rules"])
            self.assertEqual(original,scene.compile_scene(*showcase.example(key)))
            knowledge.check(baked)

    def test_no_shared_mutation_on_preview(self):
        bundle=self.docs["institute"]
        original=copy.deepcopy(bundle)
        w,p=showcase.example("institute")
        p["samples"]["oak"]["values"]["material"]="bronze"
        updated=scene.compile_scene(w,p)
        delta=scene.preview(bundle,updated)
        self.assertEqual({"instance:author.left","instance:author.right"},set(delta["properties"]))
        self.assertEqual(updated["records"]["instance:author.right"]["local"]["condition"],"worn")
        self.assertEqual(bundle["records"]["instance:author.old"],updated["records"]["instance:author.old"])
        self.assertEqual(bundle,original)

    def test_changed_library_proposes_revision_without_recompiling_the_scene(self):
        a=self.docs["institute"]
        key="era.enlightenment"
        newer={**scene_catalog.PRESETS[key],"material":"brick"}
        with patch.dict(scene_catalog.PRESETS,{key:newer}):
            saved=scene.load_scene(a)
            self.assertEqual(saved.check(),a["counts"])
            b=scene.compile_scene(*showcase.example("institute"))
            change=scene.preview(a,b)
            self.assertIn(key,change["knowledgeChanged"])
            self.assertTrue(change["catalogChanged"])
            self.assertEqual(change["properties"]["structure:school.institute"]["material"],["limestone","brick"])
            self.assertEqual(decision(a,"structure:school.institute")["material"],"limestone")
        self.assertEqual(scene.compile_scene(*showcase.example("institute")),a)

    def test_distinct_cultures_same_period(self):
        def run(culture):
            return scene.compile_scene(*interview.seed(evidence.foundation("institute",culture=culture,belief="none")))
        a,b=run("culture.academics"),run("culture.engineers")
        self.assertEqual(decision(a,"structure:institute.institute"),decision(b,"structure:institute.institute"))
        self.assertNotEqual(decision(a,"room:institute.heart")["density"],decision(b,"room:institute.heart")["density"])
        self.assertEqual(a["design"]["seed"],b["design"]["seed"])

    def test_local_rite_does_not_leak_between_communities(self):
        w,p=showcase.example("institute")
        k=p["knowledge"]
        k["zones"]["school"]["use"]+=["belief.procession","myth.gift"]
        k["zones"]["school"]["access"]="procession"
        k["cultures"]["board"]["use"]=["culture.academics"]
        with self.assertRaisesRegex(ValueError,"incompatible shared sample"):
            scene.compile_scene(w,p)
        # Keep the two shared cabinets neutral while the ritual applies in just one zone.
        p["samples"]["oak"]["values"]["symbol"]="none"
        d=scene.compile_scene(w,p)
        self.assertIn("rite.walk",d["knowledge"]["motifs"]["school"])
        self.assertNotIn("rite.walk",d["knowledge"]["motifs"]["tower"])
        self.assertEqual(d["design"]["zones"]["tower"]["access"],"shared")
        self.assertFalse(d["design"]["zones"]["tower"]["paired"])

    def test_unknown_and_incompatible_profiles_rejected(self):
        for profile in ("era.unverified","belief.water",None):
            w,p=showcase.example("institute")
            p["knowledge"]["eras"]["lens"]["use"]=[profile]
            with self.assertRaisesRegex(ValueError,"eras.lens"):
                scene.compile_scene(w,p)
        w,p=showcase.example("institute")
        p["zones"]={"school":{"values":{"access":{"must":"guarded"}}}}
        with self.assertRaisesRegex(ValueError,"conflicting access"):
            scene.compile_scene(w,p)
        w,p=showcase.example("institute")
        p["planning"]={"version":1,"profiles":{"school":{"reject":{"institute":"No academy"}}},"plans":{}}
        with self.assertRaisesRegex(ValueError,"rejected"):
            scene.compile_scene(w,p)

    def test_unknown_or_tampered_snapshot_link(self):
        for edit in ("source","template","trace"):
            d=copy.deepcopy(self.docs["permit"])
            if edit=="source":
                d["knowledge"]["sources"].pop("orrery")
            elif edit=="template":
                d["knowledge"]["objects"]["place.institute"]=["structure:tower.watch"]
            else:
                del d["knowledge"]["trace"]["instance:author.old"]["material"]
            d.pop("integrity")
            d["integrity"]=digest(d)
            with self.assertRaises(ValueError):
                scene.load_scene(d)

    def test_chest_requires_real_furniture_or_omission(self):
        w,p=interview.seed(evidence.foundation("caravan"))
        d=scene.compile_scene(w,p)
        key="instance:caravan.room.spur.chest"
        self.assertIn(key,d["records"])
        self.assertEqual(d["design"]["finds"]["find:trace_caravan"]["kind"],"chests")
        p["patches"]={key:{"omit":True}}
        revised=scene.compile_scene(w,p)
        self.assertNotIn(key,revised["records"])
        self.assertNotIn("find:trace_caravan",revised["design"]["finds"])
        self.assertEqual(revised["knowledge"]["selection"]["caravan"]["find"]["skip"],"omitted-or-no-clearance")

    def test_authored_copy_retains_gameplay(self):
        w,p=design.example("procession16")
        old=copy.deepcopy((w,p))
        revised=self.docs["cups17"]
        self.assertEqual(revised["world"]["routes"],w["routes"])
        self.assertEqual(set(revised["design"]["finds"]),{"find:chest","find:valve","find:seam"})
        self.assertIn("connection:city.back",revised["records"])
        self.assertEqual(revised["knowledge"]["objects"]["effect.flood"],["effect:yard.breach"])
        self.assertEqual(old,design.example("procession16"))

    @unittest.skipUnless(shutil.which("node"),"Node.js 18+ required for portable geometry")
    def test_walk_closed_and_open_routes(self):
        reports=evidence.demo_test(self.docs)
        for report in reports.values():
            self.assertTrue(report["repeated"])
            self.assertEqual(len(report["routes"]),2)
            self.assertGreater(report["items"],0)
            self.assertFalse(report["counts"].get("unsupported"))
            self.assertFalse(report["counts"].get("missing"))
        self.assertTrue(all(r["won"] for r in reports["cups17"]["routes"]))

    @unittest.skipUnless(shutil.which("node"),"Node.js 18+ required for all generated arrangements")
    def test_end_to_end_matrix(self):
        report=evidence.exercise()
        self.assertEqual(report["tested"],210)
        self.assertFalse(report["fieldStatus"].get("unsupported"))
        self.assertEqual(len({key for key in report["cases"] if key.startswith("place.")}),120)
        self.assertFalse(report["fieldStatus"].get("missing"))
