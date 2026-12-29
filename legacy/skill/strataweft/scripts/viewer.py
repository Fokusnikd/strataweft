"""Assemble a local, self-contained Strataweft viewer. Python 3.10+, standard library."""
import argparse
import json
from pathlib import Path
from scene import compile_scene
from scene_catalog import inventory
from world import read

ROOT = Path(__file__).resolve().parents[1]


def bundle():
    viewer = ROOT/"viewer"
    assets = ROOT/"assets"
    worlds = {}
    for name in ("procession", "echo", "postal", "tide"):
        profile = assets/"scene"/(name+".json")
        world = compile_scene(read(assets/(name+".json")), read(profile) if profile.exists() else None)
        worlds[name] = json.dumps(world, ensure_ascii=False, separators=(",", ":"))
    from design import example
    for name in ("procession16","dispatch"):
        worlds[name]=json.dumps(compile_scene(*example(name)), ensure_ascii=False, separators=(",", ":"))
    from showcase import SAMPLES, example as sample
    for name in SAMPLES:
        worlds[name]=json.dumps(compile_scene(*sample(name)),ensure_ascii=False,separators=(",",":"))
    files = [ROOT/"scripts"/s for s in ("land.js","spatial.js","proof.js")]
    files += [viewer/s for s in ("raster.js","terrain.js","atelier.js","app.js")]
    code = "\n".join(p.read_text(encoding="utf8") for p in files)
    code = code.replace("/*SPATIAL_ROLES*/null", (assets/"knowledge/roles.json").read_text(encoding="utf8"))
    code = code.replace("/*CARDS*/", (viewer/"cards.js").read_text(encoding="utf8"))
    data = json.dumps(worlds, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    html = (viewer/"index.html").read_text(encoding="utf8")
    notice = ROOT/"LICENSE"
    if not notice.is_file():
        notice = ROOT.parents[1]/"LICENSE"
    html = html.replace("<html ", "<!--\n"+notice.read_text(encoding="utf8")+"\n-->\n<html ", 1)
    html = html.replace("/*STYLE*/", (viewer/"index.css").read_text(encoding="utf8"))
    rules = json.dumps(inventory(), ensure_ascii=False, separators=(",", ":"), sort_keys=True).replace("<", "\\u003c")
    return html.replace("/*CODE*/", code).replace("/*RULES*/", rules).replace("/*DEMOS*/", data)


def main():
    parser = argparse.ArgumentParser(description="Build a portable offline 3D inspector")
    parser.add_argument("output", type=Path, help="New HTML file, for example Strataweft-3D.html")
    args = parser.parse_args()
    data = bundle().encode("utf8")
    if args.output.exists() and args.output.read_bytes() == data:
        print(args.output.resolve())
        return
    with args.output.open("xb") as stream:
        stream.write(data)
    print(args.output.resolve())


if __name__ == "__main__":
    main()
