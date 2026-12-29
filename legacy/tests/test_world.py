import io
import json
import re
import sys
import unittest
import xml.etree.ElementTree as ET
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT/"skill"/"strataweft"
sys.path[:0] = [str(ROOT), str(BASE/"scripts")]
from install import install
from model import analyze, check, impact
from world import build, main, read


def sample(name="tide"):
    return read(BASE/"assets"/(name+".json"))


def cli(*argv):
    with redirect_stdout(io.StringIO()) as log:
        code = main(list(map(str,argv)))
        return code,log.getvalue()


class Routes(unittest.TestCase):
    def test_actual_paths(self):
        for name,ids in [("tide","steps gate lift bridge"),("echo","mirror path path sow bridge final"),
                         ("postal","stairs stairs wait boat")]:
            r=analyze(sample(name))
            self.assertEqual(r["errors"]+r["warnings"],[])
            self.assertEqual([t.split()[0] for t in r["path"][1:]],ids.split())

    def test_key_behind_gate(self):
        w=sample()
        w["zones"]["pump"]["gives"]+=w["zones"]["kiln"].pop("gives")
        r=analyze(w)
        self.assertIn("NO_FINISH",str(r["errors"]))
        self.assertIn("gate needs seal",str(r["errors"]))

    def test_early_drop_with_other_valid_path(self):
        w=sample()
        w["routes"]["branch"]["both"]=False
        result=analyze(w)
        self.assertTrue(result["path"])
        self.assertIn("TRAP",str(result["errors"]))
        self.assertEqual(result["witness"],["beacon","branch -> gallery"])

    def test_irreversible_change(self):
        w=sample("postal")
        w["routes"]["stairs"]["blocks"]=["tide"]
        self.assertFalse(analyze(w)["errors"]) # can always reverse the tide
        del w["routes"]["ebb"]
        r=analyze(w)
        self.assertIn("TRAP",str(r["errors"]))
        self.assertEqual(r["witness"][-1],"wait -> office")

    def test_no_union_of_incompatible_branches(self):
        w=sample()
        w["required"].append("gallery")
        w["flags"]["quiet"]={"name":"Quiet","kind":"state"}
        w["routes"]["branch"].update(sets=["quiet"],blocks=["steam"])
        w["routes"]["gate"]["blocks"]=["quiet"]
        r=analyze(w)
        self.assertIn("NO_FINISH",str(r["errors"]))
        self.assertNotIn("UNREACHABLE",str(r["errors"]))

    def test_limit(self):
        self.assertIn("INCOMPLETE",str(analyze(sample(),1)["errors"]))

    def test_missed_optional_zone(self):
        w=sample()
        del w["routes"]["branch"]
        r=analyze(w)
        self.assertFalse(r["errors"])
        self.assertIn("gallery",str(r["warnings"]))

    def test_chronology_and_cycle(self):
        w=sample()
        w["sites"]["ruin"]["builder"]="guild"
        w["events"]["treaty"]["after"]=["crack"]
        w["sites"]["light"]["events"]=["crack"]
        errors=str(check(w))
        for key in ("builder guild inactive","must follow crack","future cause"):
            self.assertIn(key,errors)

    def test_deleted_zone_and_bad_flag(self):
        w=sample()
        del w["zones"]["pump"]
        w["routes"]["lift"]["sets"]=["absent"]
        errors=str(check(w))
        self.assertIn("missing zones.pump",errors)
        self.assertIn("missing flags.absent",errors)

    def test_malformed(self):
        for key,val in [("src",[]),("needs",[{}]),("both","no"),("extra",True)]:
            w=sample()
            w["routes"]["lift"][key]=val
            self.assertTrue(analyze(w)["errors"])
        for name in ["../escape","CON","nul","lpt1","a/b"]:
            w=sample()
            w["places"][name]=w["places"]["cape"]
            self.assertTrue(check(w))

    def test_dependencies(self):
        w=sample()
        self.assertIn("routes.lift",impact(w,["events.treaty"]))
        self.assertNotIn("events.treaty",impact(w,["events.crack"]))


class Files(unittest.TestCase):
    def test_draft_and_protect(self):
        with TemporaryDirectory() as d:
            cli("init",d,"--title","Река","--lang","ru")
            self.assertIn("Река",cli("resume",d)[1])
            self.assertRaises(FileExistsError,cli,"demo",d,"tide")
            self.assertEqual(cli("build",d)[0],1)
            self.assertFalse((Path(d)/"atlas").exists())

    def test_duplicate_json(self):
        with TemporaryDirectory() as d:
            f=Path(d)/"duplicate.json"
            f.write_text('{"a":1,"a":2}')
            self.assertRaises(ValueError,read,f)

    def test_versions_and_links(self):
        for name in ("tide","echo","postal"):
            with TemporaryDirectory() as d:
                self.assertEqual(cli("demo",d,name)[0],0)
                self.assertEqual(cli("validate",d)[0],0)
                self.assertEqual(cli("build",d)[0],0)
                w=sample(name)
                p=build(Path(d),w,analyze(w))
                self.assertEqual(read(p/"snapshot.json"),w)
                if name=="tide":
                    matrix=(p/"world.md").read_text(encoding="utf8").split("## Место × эпоха")[1].split("###")[0]
                    self.assertIn("только след",matrix)
                    self.assertIn("zones/beacon.md",matrix)
                    self.assertIn("sites/light.md",matrix)
                for svg in p.glob("*.svg"):
                    ET.parse(svg)
                for md in p.rglob("*.md"):
                    for link in re.findall(r"\]\(([^)]+)\)",md.read_text(encoding="utf8")):
                        self.assertTrue((md.parent/link).exists(),link)
                w["title"]+=" & <test>"
                (Path(d)/"world.json").write_text(json.dumps(w),encoding="utf8")
                self.assertEqual(json.loads(cli("impact",d,"--since",p/"snapshot.json")[1])["changed"],["title"])
                self.assertNotEqual(build(Path(d),w,analyze(w)),p)

    def test_installation(self):
        with TemporaryDirectory() as d, redirect_stdout(io.StringIO()):
            dirs=[Path(d)/a/"strataweft" for a in ("codex","claude")]
            install(dirs)
            install(dirs)
            install(dirs,verify=True)
            (dirs[0]/"SKILL.md").write_text("custom")
            self.assertRaises(ValueError,install,dirs)
            self.assertEqual((dirs[0]/"SKILL.md").read_text(),"custom")

    def test_find(self):
        self.assertIn("site.forge",cli("find","кузница")[1])
        self.assertIn("site.forge",cli("find","forge")[1])
