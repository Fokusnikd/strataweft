import io
import json
import re
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/"skill"/"strataweft"
sys.path[:0]=[str(BASE/"scripts"),str(ROOT)]
import install
from contents import LABELS
from model import analyze, check, impact
from stock import populate
from world import read, main, build, dump


def sample(name="tide"):
    w=read(BASE/"assets"/(name+".json"))
    return populate(w,analyze(w))


def cli(*argv):
    with redirect_stdout(io.StringIO()) as log:
        code=main(list(map(str,argv)))
    return code,log.getvalue()


class ContentChecks(unittest.TestCase):
    def test_demos_and_cards(self):
        for name in ("tide","postal","echo"):
            w=sample(name)
            r=analyze(w)
            self.assertEqual(r["errors"],[])
            self.assertEqual(r["contents"]["reachable"],len(w["objects"]))
            self.assertTrue(w["quests"])
            self.assertEqual(populate(w,r),w)
            with TemporaryDirectory() as tmp:
                folder=build(Path(tmp),w,r)
                html=(folder/"contents.html").read_text(encoding="utf8")
                db=json.loads(html.split('id="db">')[1].split("</script>")[0])
                self.assertEqual(db["world"],w)
                self.assertIn("contents.html",(folder/"world.md").read_text(encoding="utf8"))
                for md in folder.rglob("*.md"):
                    data=md.read_text(encoding="utf8")
                    if md.parent.name=="zones":
                        self.assertIn("[]",data)
                    for link in re.findall(r"\]\(([^)]+)\)",data):
                        self.assertTrue((md.parent/link).exists(),link)

    def test_cli_no_overwrite(self):
        with TemporaryDirectory() as tmp:
            cli("demo",tmp,"tide")
            src=Path(tmp)/"world.json"
            original=src.read_bytes()
            self.assertEqual(cli("stock",tmp)[0],0)
            self.assertEqual(src.read_bytes(),original)
            saved=json.loads(cli("stock",tmp,"--apply")[1])
            self.assertEqual(Path(saved["backup"]).read_bytes(),original)
            w=read(src)
            w["objects"]["beacon_trace"].update(name="Автор",source="author")
            r=w["zones"]["beacon"]["review"]
            r["open"].remove("chests")
            r["empty"]["chests"]="Тихая зона"
            r["approved"].append("lore")
            src.write_text(dump(w),encoding="utf8")
            self.assertFalse(json.loads(cli("stock",tmp,"--apply")[1])["applied"])
            self.assertEqual(read(src),w)
            self.assertEqual(cli("validate",tmp)[0],0)
            self.assertIn("objects.beacon_trace",cli("impact",tmp,"zones.beacon")[1])
            self.assertEqual(len(list(Path(tmp).glob("world.before*"))),1)

    def test_empty_slots_required(self):
        w=sample()
        z=w["zones"]["beacon"]
        self.assertEqual(set(z["contents"]),set(LABELS))
        del z["contents"]["chests"]
        self.assertIn("chests",str(check(w)))

    def test_invalid_references_and_locations(self):
        for k,v in (("xyz",[1,2]),("stand",[1,True,3]),("zone","absent"),
                    ("anchor",""),("passage","gate"),("after",["absent"]),
                    ("event","void"),("blocks",[[]]),("kind",{}),("reward","")):
            w=sample()
            w["objects"]["beacon_trace"][k]=v
            self.assertTrue(analyze(w)["errors"],k)

    def test_cross_branch_sequence(self):
        base=read(BASE/"assets"/"postal.json")
        base["links"]={}
        w=populate(base,analyze(base))
        # Each clue works in isolation. Low tide cannot follow high tide after removing ebb.
        del w["routes"]["ebb"]
        o=w["objects"].pop("office_act_ebb")
        w["zones"]["office"]["contents"][o["kind"]].remove("office_act_ebb")
        w["objects"]["office_trace"]["needs"]=["tide"]
        w["objects"]["archive_trace"]["blocks"]=["tide"]
        r=analyze(w)
        self.assertIn("NO_CHAIN quests.",str(r["errors"]))
        self.assertEqual(r["contents"]["reachable"],len(w["objects"]))

    def test_cycles_and_conflicts(self):
        w=sample()
        w["objects"]["beacon_trace"]["after"]=["kiln_trace"]
        w["objects"]["kiln_trace"]["after"]=["beacon_trace"]
        self.assertIn("CYCLE",str(analyze(w)["errors"]))
        w=sample()
        w["zones"]["kiln"]["review"]["empty"]["lore"]="empty"
        self.assertIn("contradictory",str(check(w)))

    def test_effects_and_control(self):
        w=sample("postal")
        item=w["objects"]["office_act_wait"]
        self.assertEqual(item["opens"],["boat"])
        self.assertIn("objects.office_act_wait",impact(w,["routes.boat"]))
        item["opens"]=[]
        self.assertIn("stale route effects",str(check(w)))
        item["opens"]=["boat"]
        item["after"]=["archive_trace"]
        self.assertIn("nonlocal gate",str(check(w)))

    def test_gated_clue_and_limit(self):
        w=sample("postal")
        w["objects"]["recipient_trace"]["blocks"]=["tide"]
        self.assertIn("INACCESSIBLE",str(analyze(w)["errors"]))
        self.assertIn("INCOMPLETE",str(analyze(w,1)["errors"]))

    def test_existing_evidence_and_wall(self):
        w=sample("postal")
        q=next(iter(w["quests"].values()))
        self.assertEqual(q["effect"],w["links"]["stamp"]["evidence"])
        self.assertEqual(q["stages"][-1]["object"],"recipient_trace")
        w=sample()
        self.assertEqual(w["objects"]["gallery_cache"]["after"],["gallery_seam"])
        self.assertIn("place.wall",cli("find","тайная стена")[1])

    def test_planned_socket(self):
        with TemporaryDirectory() as tmp:
            cli("demo",tmp,"tide")
            f=Path(tmp)/"slots.json"
            socket=dict(kinds=["lore"],spot="На площадке",anchor="lens",mount="floor",
                        xyz=[23.1,14,3],stand=[23.9,14,3])
            f.write_text(dump({"beacon":[socket]}),encoding="utf8")
            self.assertEqual(cli("stock",tmp,"--slots",f,"--apply")[0],0)
            w=read(Path(tmp)/"world.json")
            self.assertEqual(w["objects"]["beacon_trace"]["stand"],socket["stand"])
            self.assertEqual(w["objects"]["beacon_trace"]["accuracy"],"plan")
            self.assertEqual(w["objects"]["kiln_trace"]["accuracy"],"sketch")
            socket["stand"]=[0,1]
            self.assertRaises(ValueError,populate,w,analyze(w),{"beacon":[socket]})

    def test_known_update_and_local_edit_protection(self):
        with TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            dirs=[Path(tmp)/k/"skills"/"strataweft" for k in ("codex","claude")]
            for folder in dirs:
                folder.mkdir(parents=True)
                (folder/"SKILL.md").write_bytes(b"old")
            key=install.digest(install.snapshot(dirs[0]))
            with patch.dict(install.PREVIOUS,{key:"fixture"}):
                (dirs[1]/"SKILL.md").write_bytes(b"custom")
                self.assertRaises(ValueError,install.install,dirs,update=True)
                self.assertEqual((dirs[0]/"SKILL.md").read_bytes(),b"old")
                (dirs[1]/"SKILL.md").write_bytes(b"old")
                install.install(dirs,update=True)
                install.install(dirs,verify=True)
                for folder in dirs:
                    backups=list((folder.parent.parent/"strataweft-backups").glob("*/SKILL.md"))
                    self.assertEqual([f.read_bytes() for f in backups],[b"old"])
