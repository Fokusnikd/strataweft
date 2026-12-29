"""Regression checks for the map-independent material culture pass."""
import io
import json
from contextlib import redirect_stdout
from copy import deepcopy
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

BASE = Path(__file__).resolve().parents[1] / "skill" / "strataweft"
sys.path.insert(0,str(BASE/"scripts"))
import setting, motifs, model, world
from stock import populate


def small(title="Family crypt", **source):
    return {"language":"en","myth":"The absent hand keeps the names of its makers.",
            "eras":{"oath":{"name":"Oaths","start":300,"end":450}},
            "cultures":{"guild":{"name":"Guild"}},
            "sites":{"hall":{"name":title,"era":"oath","builder":"guild","year":321}},
            "heritage":{"version":1,"eras":{"oath":{"materials":["stone","steel","glass"]}},
                        "sites":{"hall":source}}}


def hall(w):
    return setting.compose(w)["sites"]["hall"]["setting"]


def items(record):
    return {e["id"]:e for side in setting.SIDES for e in record[side]["elements"]}


def cli(*args):
    with redirect_stdout(io.StringIO()) as captured:
        code=world.main([str(x) for x in args])
        if code:
            raise AssertionError(captured.getvalue()[:220])
    return captured.getvalue()


class Choices(unittest.TestCase):
    def test_every_type_and_each_catalog_rule(self):
        self.assertEqual(len(motifs.TYPES),24)
        for key in motifs.TYPES:
            result=hall(small(types=[key]))
            for side in setting.SIDES:
                self.assertIn(key+"_"+side,items(result))
                self.assertIn(result[side]["focus"],[e["id"] for e in result[side]["elements"]])
        for r in motifs.LIBRARY.values():
            tags=set(r.requires)
            kinds=tags & set(motifs.TYPES)
            if r.slot.endswith(("_interior","_exterior")):
                kinds={r.slot.split("_")[0]}
            profile=small(types=sorted(kinds) or ["other"],
                          tags=sorted(tags - set(motifs.TYPES) - set(setting.RESOURCES)),
                          resources="lavish" if "lavish" in tags else "ordinary")
            for language in ("ru","en"):
                profile["language"]=language
                result=items(hall(profile))
                self.assertIn(r.code,result)
                self.assertTrue(all(result[r.code][k].strip() for k in setting.FIELDS))

    def test_pre_map_inference_bilingual_and_multiple(self):
        for name,types in [("Семейный склеп",["tombs"]),("crypt",["tombs"]),("Храм",["shrine"]),
                           ("Garden temple",["shrine","garden"]),("Unmarked",["other"])]:
            w=small(name)
            before=deepcopy(w)
            self.assertEqual(hall(w)["context"]["types"],types)
            self.assertEqual(w,before)
        w=small("The fourth city")
        w["sites"]["hall"]["use"]="Усыпальница рода"
        self.assertIn("tombs",hall(w)["context"]["types"])

    def test_technology_is_not_a_rite(self):
        for tags, expected, absent in [
            (["power","automation"],["tombs_interior"],["urn_index","urn_cells","cremator_auto"]),
            (["burial"],["burial_slabs"],["urn_cells","cremation_hearth"]),
            (["cremation","automation"],["urn_cells"],["urn_index","cremator_auto"]),
            (["cremation","power","automation"],["urn_index"],["cremation_hearth","cremator_auto"]),
            (["cremation","onsite"],["urn_cells","cremation_hearth"],["cremator_auto"]),
            (["cremation","onsite","power","automation"],["urn_index","cremator_auto"],["cremation_hearth"])]:
            got=items(hall(small(tags=tags)))
            self.assertTrue(set(expected)<=got.keys())
            self.assertFalse(set(absent)&got.keys())
        self.assertEqual(got["urn_index"]["material"],"steel")
        self.assertEqual(got["service_light"]["material"],"glass")
        self.assertEqual(got["cremator_auto"]["material"],"steel")

    def test_public_memory_by_means_and_ban(self):
        w=small("Temple",tags=["figures","public"],resources="lavish")
        self.assertIn("founder_statue",items(hall(w)))
        profile=w["heritage"]["sites"]["hall"]
        profile["resources"]="ordinary"
        self.assertIn("memory_frieze",items(hall(w)))
        profile["resources"]="frugal"
        self.assertIn("incised_border",items(hall(w)))
        profile["resources"]="lavish"
        w["heritage"]["cultures"]={"guild":{"forbid":["figure"],"motif":"split circle"}}
        got=items(hall(w))
        self.assertFalse({"founder_statue","memory_frieze"}&got.keys())
        self.assertIn("split circle",got["incised_border"]["meaning"])

    def test_empty_and_reject_are_persistent(self):
        w=small("Temple",tags=["figures","public","snow"],resources="lavish",
                reject={"founder_statue":"The founder was never depicted."},
                empty={"interior":"Collapsed completely."})
        revised=setting.compose(w)
        self.assertEqual(setting.compose(revised),revised)
        got=hall(revised)
        self.assertEqual(got["interior"]["elements"],[])
        self.assertEqual(got["interior"]["status"],"not_applicable")
        self.assertIsNone(got["interior"]["focus"])
        self.assertNotIn("founder_statue",items(got))
        self.assertIn("snow_posts",items(got))
        self.assertIn("founder_statue",got["rejected"])

    def test_authored_variant_and_lost_precondition(self):
        w=small(tags=["burial"],overrides={"burial_slabs":{"name":"Long fluted beds","status":"authored"}})
        w=setting.compose(w)
        self.assertEqual(items(hall(w))["burial_slabs"]["name"],"Long fluted beds")
        original = deepcopy(w)
        w["heritage"]["sites"]["hall"]["tags"]=["cremation"]
        revised=setting.compose(w)
        self.assertIn("urn_cells",items(hall(revised)))
        self.assertIn("burial_slabs",str(hall(revised)["review"]))
        self.assertEqual(revised["heritage"]["sites"]["hall"]["overrides"],
                         w["heritage"]["sites"]["hall"]["overrides"])
        revised["heritage"]["sites"]["hall"]["tags"]=["burial"]
        self.assertEqual(setting.compose(revised),original)

    def test_local_additions_and_scoped_removal(self):
        extra={"name":"Sealed tally","placement":"At the desk","role":"identity",
               "why":"Registers the visiting families.","meaning":"Each cut records a visit.",
               "material":"steel","state":"scarred","side":"exterior",
               "status":"authored","requires":["local_visits"],"traits":["pattern"]}
        w=small(remove=["power"],tags=["local_visits","coast"],additions={"local_tally":extra})
        w["heritage"]["eras"]["oath"]["tags"]=["automation","power","cremation"]
        got=items(hall(w))
        self.assertEqual(got["local_tally"]["status"],"authored")
        self.assertIn("salt_skin",got)
        self.assertNotIn("service_light",got)
        self.assertIn("urn_cells",got)
        w["heritage"]["eras"]["oath"]["forbid"]=["pattern"]
        self.assertNotIn("local_tally",items(hall(w)))

    def test_bad_sources_are_rejected(self):
        for fields in [dict(types=["temple"]),dict(tags=["oniste"]),dict(types=[[]]),
                       dict(forbid=["statuse"]),dict(materials="marble"),dict(rite=False),
                       dict(empty={"inside":"oops"}),dict(reject={"tombs_interior":False}),
                       dict(overrides={"nonexistent":{"name":"lost"}}),dict(additions={"local_a":{}}),
                       dict(tags=["power"],remove=["power"]),dict(tags=[{}])]:
            with self.subTest(fields=fields),self.assertRaises(ValueError):
                hall(small(**fields))
        for name in ("era","builder","place","events"):
            w=small()
            w["sites"]["hall"][name]=["absent"] if name=="events" else "absent"
            with self.assertRaises(ValueError):
                hall(w)
        w=small()
        w["sites"]["hall"]["year"]=900
        with self.assertRaises(ValueError):
            hall(w)


class Integration(unittest.TestCase):
    def test_examples_without_a_route_graph(self):
        for language in ("ru","en"):
            folder=BASE/"assets"/"heritage"/language
            preview=json.loads(cli("dress",folder))
            self.assertFalse(preview["applied"])
            self.assertEqual(preview["summary"]["review"],{})
            self.assertEqual(preview["settings"]["sites.temple"]["exterior"]["focus"],"incised_border")
            self.assertIn("urn_index",items(preview["settings"]["sites.vault"]))
            self.assertNotIn("cremator_auto",items(preview["settings"]["sites.vault"]))

    def test_preview_backup_summary_and_protection(self):
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/"world.json"
            w=small("Боковой храм")
            w["language"]="ru"
            raw=json.dumps(w,ensure_ascii=False).encode()
            path.write_bytes(raw)
            preview=json.loads(cli("dress",tmp))
            self.assertIn("sites.hall",preview["settings"])
            self.assertIn("Интерьер",cli("dress",tmp,"--summary"))
            self.assertEqual(path.read_bytes(),raw)
            applied=json.loads(cli("dress",tmp,"--apply"))
            self.assertEqual(Path(applied["backup"]).read_bytes(),raw)
            self.assertFalse(json.loads(cli("dress",tmp,"--apply"))["applied"])
            self.assertFalse((path.parent/"atlas").exists())
            saved=world.read(path)
            saved["sites"]["hall"]["setting"]["interior"]["elements"][0]["name"]="Author"
            path.write_bytes(world.dump(saved).encode())
            with self.assertRaisesRegex(ValueError,"edited output"):
                cli("dress",tmp,"--apply")
            self.assertEqual(world.read(path),saved)

    def test_examples_stock_build_impact_and_validation(self):
        for name in ("tide","postal","echo"):
            raw=world.read(BASE/"assets"/(name+".json"))
            before=model.analyze(raw)
            self.assertFalse(before["errors"])
            w=setting.compose(raw)
            report=model.analyze(w)
            self.assertFalse(report["errors"])
            for k in ("states","traps","path","unused"):
                self.assertEqual(report[k],before[k])
            stocked=populate(w,report)
            self.assertFalse(model.check(stocked))
            with TemporaryDirectory() as tmp:
                folder=world.build(Path(tmp),w,report)
                self.assertIn("settings.md",(folder/"world.md").read_text(encoding="utf8"))
                self.assertEqual((folder/"settings.md").read_text(encoding="utf8"),setting.summary(w))
            zone=next(iter(w["zones"]))
            w["heritage"]["zones"][zone]={"types":["shrine"],"tags":["spring"]}
            self.assertTrue(model.check(w))
            expected=setting.compose(w)
            self.assertEqual(model.check(expected),[])
            self.assertIn("zones."+zone,model.impact(expected,["heritage.zones."+zone]))
            for i,v in w["zones"].items():
                if i!=zone:
                    self.assertEqual(expected["zones"][i],v)
            del expected["zones"][zone]["setting"]
            self.assertTrue(model.check(expected))

    def test_historical_site_acquires_playable_state(self):
        w=setting.compose(small(tags=["burial"]))
        w["zones"]={"night":{"name":"Night","site":"hall","state":"Dark"}}
        newer=setting.compose(w)
        self.assertNotIn("setting",newer["sites"]["hall"])
        self.assertIn("burial_slabs",items(newer["zones"]["night"]["setting"]))
        self.assertEqual(setting.compose(newer),newer)
