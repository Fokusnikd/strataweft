"""Author-facing contract. Exercise the same entry point used by either agent."""
import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"skill/strataweft/scripts"))
import interview
import knowledge
import scene
import world

ORACLE="После гибели машин уцелевшие построили город вокруг вычислительного центра. Они называют его Оракулом."
INSTITUTE="В эпоху Просвещения учёные основали исследовательский институт. Религии нет. Доступ по пропуску."


class TestInterview(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base=Path(tmp.name)
        self.home=self.base/"author"
        self.path=self.home/"foundation.json"

    def cli(self,*args):
        with contextlib.redirect_stdout(io.StringIO()) as s:
            self.assertEqual(world.main(["interview",str(self.home),*map(str,args)]),0)
        return json.loads(s.getvalue())

    def approve(self,report,name="new"):
        self.assertFalse(report["issues"])
        self.assertFalse(report["questions"])
        self.assertTrue(report["approval"])
        target=self.base/name
        result=self.cli("--approve",report["approval"],"--export",target)
        self.assertTrue(result["approved"])
        doc=world.read(Path(result["scene"]))
        scene.load_scene(doc)
        return doc

    def test_ambiguous_oracle_is_a_proposal(self):
        r=self.cli("--story",ORACLE)
        self.assertFalse(r["approval"])
        self.assertNotIn("belief",r["summary"]["answers"])
        q={q["key"]:q for q in r["questions"]}
        self.assertIn("оракул",q["belief"]["question"])
        self.assertIn("belief.revelation",[a["id"] for a in q["belief"]["choices"]])
        self.assertIn("belief.secular",[a["id"] for a in q["belief"]["choices"]])
        self.assertEqual(q["place"]["propose"],["place.compute"])
        self.assertFalse((self.home/"scene.json").exists())
        with self.assertRaisesRegex(ValueError,"approve"):
            self.cli("--export",self.base/"bad")
        self.assertFalse((self.base/"bad").exists())

    def test_suggest_by_function_and_reject(self):
        r=self.cli("--story","Учёные спорят","--answer","place=place.institute")
        question=next(q for q in r["questions"] if q["key"]=="belief")
        self.assertEqual(question["choices"][0]["id"],"belief.witness")
        self.assertEqual(question["choices"][0]["via"],["place.institute"])
        r=self.cli("--reject","belief.witness=Нет общины свидетелей")
        self.assertFalse(any(c["id"]=="belief.witness" for q in r["questions"] for c in q["choices"]))
        saved=self.path.read_bytes()
        with self.assertRaisesRegex(ValueError,"restore"):
            self.cli("--answer","belief=belief.witness")
        self.assertEqual(saved,self.path.read_bytes())
        r=self.cli("--restore","belief.witness","--answer","belief=belief.witness")
        self.assertNotIn("belief",[q["key"] for q in r["questions"]])

    def test_complete_story_english_and_derived_rules(self):
        r=self.cli("--story","During the Enlightenment the academy opened a research institute. No religion. "
                   "Open to all. Truth: The clock lost seven minutes. Player goal: Find the clock. Movement: Stairs.",
                   "--lang","en","--title","Minute hand","--fact","place=place.institute",
                   "--fact","culture=culture.academics","--answer","event=none","--answer","myth=none",
                   "--answer","land=land.plain")
        self.assertFalse(r["questions"])
        self.assertEqual(r["summary"]["answers"]["truth"]["values"],["The clock lost seven minutes"])
        d=self.approve(r)
        self.assertEqual(d["world"]["language"],"en")
        self.assertEqual(d["knowledge"]["zones"]["institute"][0],"era.enlightenment")
        self.assertIn("structure:institute.institute",d["records"])
        self.assertFalse(d["design"]["issues"])

    def test_none_is_different_from_secular_or_unanswered(self):
        r=self.cli("--story",INSTITUTE,"--delegate","all","--answer","myth=myth.gift")
        self.assertEqual(r["summary"]["answers"]["belief"]["values"],["none"])
        d=self.approve(r)
        self.assertFalse(any(k.startswith("belief.") for k in d["knowledge"]["profiles"]))
        self.assertFalse(any(v.get("values",{}).get("ritual")=="offering" for v in d["records"].values()))
        self.assertNotIn("votive",d["world"]["zones"]["institute"]["setting"]["context"]["tags"])
        self.assertFalse(self.cli("--answer","belief=belief.water")["approval"])
        r=self.cli("--answer","belief=belief.water","--reason","Речь о другой общине.")
        self.assertTrue(r["approval"])
        self.assertFalse(r["approved"])

    def test_mixed_access_repeated_template_and_shared_period(self):
        r=self.cli("--story","Институт открыт для всех. Второй институт по пропуску.",
                   "--answer","place=place.institute@west,place.institute@east",
                   "--answer","access=shared","--delegate","all")
        self.assertTrue(r["issues"])
        r=self.cli("--site","east.name=Восточная обсерватория","--site","east.access=guarded",
                   "--site","east.belief=belief.water,belief.ancestors","--site","west.belief=none")
        d=self.approve(r)
        self.assertEqual(len(d["world"]["eras"]),1)
        self.assertEqual(len(d["world"]["cultures"]),1)
        self.assertEqual(d["world"]["zones"]["east"]["name"],"Восточная обсерватория")
        self.assertIn("action:east.permit",d["records"])
        self.assertNotIn("action:west.permit",d["records"])
        self.assertIn("belief.water",d["knowledge"]["zones"]["east"])
        self.assertNotIn("belief.water",d["knowledge"]["zones"]["west"])
        self.assertIn("belief.ancestors",d["knowledge"]["zones"]["east"])
        self.assertEqual(r["summary"]["links"][0]["src"],"west")
        self.assertEqual(d["world"]["routes"]["path1"]["dst"],"east")

    def test_temple_on_churchyard(self):
        r=self.cli("--story","У погоста колокол","--answer","place=place.graveyard",
                   "--site","graveyard.contains=place.sanctum","--delegate","all")
        d=self.approve(r)
        self.assertEqual(len(d["world"]["zones"]),1)
        self.assertIn("structure:graveyard.graveyard",d["records"])
        self.assertIn("structure:graveyard.sanctum",d["records"])

    def test_resume_reopen_backup(self):
        r=self.cli("--story",INSTITUTE,"--answer","place=place.institute")
        self.assertNotIn("era",[q["key"] for q in r["questions"]])
        before=self.path.read_bytes()
        self.cli()
        self.assertEqual(before,self.path.read_bytes())
        r=self.cli("--reopen","access")
        self.assertEqual(Path(r["backup"]).read_bytes(),before)
        r=self.cli("--answer","goal=Выяснить правду")
        self.assertIn("access",[q["key"] for q in r["questions"]])
        self.assertNotIn("place",[q["key"] for q in r["questions"]])
        self.assertNotIn("goal",[q["key"] for q in self.cli()["questions"]])

    def test_revise_only_one_choice(self):
        a=self.cli("--story",INSTITUTE,"--delegate","all","--seed","17")
        old=self.approve(a)
        b=self.cli("--answer","access=shared","--reason","Коллекция открылась для публики")
        self.assertFalse(b["approved"])
        self.assertNotEqual(a["approval"],b["approval"])
        self.assertEqual(a["summary"]["seed"],b["summary"]["seed"])
        self.assertIn("doorway",b["summary"]["changes"][-1]["impact"])
        with self.assertRaisesRegex(ValueError,"expired"):
            self.cli("--approve",a["approval"])
        new=self.approve(b,"revised")
        self.assertIn("action:institute.permit",old["records"])
        self.assertNotIn("action:institute.permit",new["records"])
        self.assertEqual(old,world.read(self.base/"new"/"scene.json"))
        with self.assertRaisesRegex(ValueError,"new directory"):
            self.cli("--export",self.base/"new")

    def test_unconfirmed_assumption_and_empty_subject(self):
        r=self.cli("--story","A buried stone","--lang","en","--answer","place=place.crypt","--delegate","all")
        self.assertTrue(any("burial" in s for s in r["issues"]))
        self.assertIsNone(r["approval"])
        self.assertTrue(self.cli("--site","crypt.tags=burial")["approval"])
        with self.assertRaisesRegex(ValueError,"unknown key"):
            self.cli("--answer","place=place.does_not_exist")
        with self.assertRaisesRegex(ValueError,"distinct"):
            self.cli("--answer","place=place.crypt,place.crypt")

    def test_unknown_local_profile_explicit_consent_and_no_global_change(self):
        r=self.cli("--story","Дети ловят стеклянные тени.")
        defs=r["localProposals"]["definitions"]
        key=next(k for k in defs if k.startswith("era.local_"))
        self.assertNotIn(key,world.read(self.path)["local"])
        defs[key].update(label="Glass age / Стеклянный век",values={"material":"glass","bayWidth":4.5,"local_glint":"ice"})
        declaration=self.base/"definition.json"
        declaration.write_text(json.dumps({key:defs[key]}),encoding="utf8")
        before=knowledge.signature()
        r=self.cli("--define",declaration,"--answer","era="+key,"--answer","place=place.institute",
                   "--site","institute.eraName=Век теней","--delegate","all")
        d=self.approve(r)
        self.assertEqual(knowledge.signature(),before)
        self.assertEqual(d["knowledge"]["profiles"][key]["status"],"world-local")
        self.assertIn("structure:institute.institute",d["knowledge"]["used"][key]["material"])
        self.assertTrue(d["knowledge"]["used"][key]["local_glint"])
        self.assertEqual(d["world"]["eras"]["period0"]["name"],"Век теней")

    def test_library_change_invalidates_token_without_rewriting_history(self):
        r=self.cli("--story",INSTITUTE,"--delegate","all")
        self.approve(r)
        before=self.path.read_bytes()
        with patch.object(knowledge,"signature",return_value="updated"):
            draft=self.cli()
            self.assertFalse(draft["approved"])
            self.assertNotEqual(draft["approval"],r["approval"])
            self.assertEqual(before,self.path.read_bytes())
            with self.assertRaises(ValueError):
                self.cli("--export",self.base/"second")

    def test_rejections_survive_defaults_and_answers_retarget_places(self):
        r=self.cli("--story","The sea remembers","--lang","en","--reject","era.medieval","--reject","place.forum")
        for row in r["questions"]:
            self.assertFalse(set(row["propose"]) & {"era.medieval","place.forum"})
        r=self.cli("--answer","era=era.enlightenment")
        choices=next(q["choices"] for q in r["questions"] if q["key"]=="place")
        self.assertIn("place.institute",[row["id"] for row in choices])
        self.assertFalse(any(row["id"]=="place.forum" for row in choices))
        r=self.cli("--reject","place.institute","--delegate","all")
        self.assertNotIn("place.institute",r["summary"]["answers"]["place"]["values"])

    def test_delegated_site_needs_compatible_technology(self):
        r=self.cli("--story","Лаборатория вымерла.","--answer","era=era.medieval",
                   "--answer","culture=culture.council","--answer","belief=none")
        q=next(v for v in r["questions"] if v["key"]=="place")
        self.assertNotEqual(q["propose"],["place.lab"])
        self.assertFalse(any(s["id"]=="place.lab" and not s["missing"] for s in q["choices"]))
        self.assertTrue(self.cli("--answer","place=place.lab")["issues"])

    def test_different_types_from_actual_names(self):
        for word,key in [("погост","graveyard"),("кладбище","cemetery"),("храм","sanctum"),
                         ("исследовательский институт","institute"),("лаборатория","lab")]:
            with self.subTest(word=word):
                self.assertEqual(interview.propose(word)["place"][0]["id"],"place."+key)
