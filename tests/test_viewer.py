"""Packaging and integration checks for the offline spatial viewer."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/"skill"/"strataweft"/"scripts"))
import scene
import scene_catalog
import viewer


class TestViewer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = viewer.bundle()
        sources = cls.html.split('id="sources" type="application/json">', 1)[1].split("</script>", 1)[0]
        cls.worlds = {k: json.loads(v) for k, v in json.loads(sources).items()}

    def test_standalone(self):
        self.assertIn((ROOT/"LICENSE").read_text(encoding="utf8"), self.html)
        self.assertIn("connect-src 'none'", self.html)
        self.assertNotIn("<script src=", self.html)
        self.assertNotIn("/*CODE*/", self.html)
        self.assertNotIn("/*STYLE*/", self.html)
        self.assertEqual(self.html.count("</script>"), 3)
        rules = self.html.split('id="rules" type="application/json">',1)[1].split("</script>",1)[0]
        self.assertEqual(set(json.loads(rules)),set(scene_catalog.inventory()))
        self.assertEqual(set(self.worlds), {"echo","postal","procession","tide","procession16","dispatch","institute","permit","systems","cups17"})

    def test_snapshot_integrity(self):
        for doc in self.worlds.values():
            self.assertEqual(scene.load_scene(doc).check(),doc["counts"])

    @unittest.skipUnless(shutil.which("node"), "Install Node.js 18+ for the JS integration checks")
    def test_spatial(self):
        result = subprocess.run(["node", str(ROOT/"tests"/"spatial.test.js")],
            input=json.dumps(dict(worlds={k:v for k,v in self.worlds.items() if "design" not in v},inventory=scene_catalog.inventory())),
            encoding="utf-8",capture_output=True,timeout=60)
        self.assertEqual(result.returncode,0,result.stderr[-1350:])
        report=json.loads(result.stdout)
        self.assertEqual(set(report["rules"]),set(scene_catalog.inventory()))
        self.assertEqual(report["coverage"],dict(place=120,program=16,room=50,link=30,type=60))
        self.assertGreater(report["walks"],150)
        self.assertEqual(report["states"],4)
        if __name__ == "__main__":
            print(json.dumps(report,ensure_ascii=True,indent=2))


if __name__ == "__main__":
    unittest.main()
