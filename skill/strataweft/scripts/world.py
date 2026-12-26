"""Strataweft CLI. Python 3.10+."""
import argparse
import hashlib
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from model import analyze, blank, check, impact, records, GROUPS
from render import render

BASE = Path(__file__).resolve().parents[1]


def unique(items):
    data = {}
    for k, v in items:
        if k in data:
            raise ValueError(f"duplicate key {k}")
        data[k] = v
    return data


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def dump(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def output(obj):
    print(dump(obj), end="")


def build(folder, w, report):
    files = render(w, report)
    files["report.json"] = dump(report)
    files["snapshot.json"] = dump(w)
    token = hashlib.sha256(dump(files).encode()).hexdigest()[:16]
    root = folder / "atlas"
    if root.is_symlink():
        raise ValueError("refusing symlink atlas")
    root.mkdir(exist_ok=True)
    dst = root / token
    if dst.exists():
        if not all((dst/p).read_bytes() == s.encode() for p,s in files.items()):
            raise ValueError("generated atlas changed, keep edits separately before rebuilding")
    else:
        with TemporaryDirectory(dir=root) as tmp:
            temp = Path(tmp) / "new"
            for p,s in files.items():
                path = temp / p
                path.parent.mkdir(exist_ok=True,parents=True)
                path.write_bytes(s.encode())
            temp.rename(dst)
    return dst


def main(argv=None):
    parser = argparse.ArgumentParser(description="Strataweft • world.json → atlas")
    subs = parser.add_subparsers(dest="cmd",required=True)
    for name in ["init","demo","resume","validate","impact","build","find"]:
        p = subs.add_parser(name)
        if name == "find":
            p.add_argument("query", help="word or tag")
            continue
        p.add_argument("folder", type=Path)
        if name == "init":
            p.add_argument("--lang", choices=["ru","en"],default="en")
            p.add_argument("--title", required=True)
        if name == "demo":
            p.add_argument("sample", choices=["tide","echo","postal"])
        if name in ("build","validate"):
            p.add_argument("--limit", type=int,default=100000)
        if name == "impact":
            p.add_argument("record", nargs="?")
            p.add_argument("--since",type=Path)
    a = parser.parse_args(argv)
    if a.cmd == "find":
        rows = (BASE/"references/catalog.md").read_text(encoding="utf8").splitlines()
        for line in rows:
            if line.startswith("- ") and a.query.casefold() in line.casefold():
                print(line)
        return 0
    f = a.folder / "world.json"
    if a.cmd in ("init","demo"):
        w = (blank(a.title,a.lang) if a.cmd=="init" else
             read(BASE/"assets"/(a.sample+".json")))
        f.parent.mkdir(exist_ok=True,parents=True)
        with f.open("x",encoding="utf8") as out:
            out.write(dump(w))
        print(f)
        return 0
    w = read(f)
    if a.cmd == "resume":
        if not isinstance(w,dict):
            raise ValueError("world: expected object")
        output({**{k:w.get(k) for k in ("title","language","premise","movement","decisions","open","next")},
                "counts":{k:len(w[k]) for k in GROUPS if isinstance(w.get(k),dict)},
                "pending":check(w)[:12]})
        return 0
    if a.cmd == "impact":
        previous = read(a.since) if a.since else None
        for data in [w] + ([previous] if a.since else []):
            issues = check(data)
            if issues:
                output(issues)
                return 1
        now, old = records(w), records(previous) if previous else {}
        if a.record and a.record not in now and a.record not in old:
            raise ValueError("unknown record")
        if not a.record and not a.since:
            raise ValueError("give group.id or --since snapshot.json")
        changed = {i for i in now.keys()|old.keys() if now.get(i)!=old.get(i)} if previous else set()
        if a.record:
            changed.add(a.record)
        output({"changed":sorted(changed),"review":impact(w,changed,previous)})
        return 0
    result = analyze(w,a.limit)
    if a.cmd == "build" and not result["errors"]:
        folder = build(a.folder,w,result)
        print(folder / "world.md")
    output(result)
    return int(bool(result["errors"]))


if __name__ == "__main__":
    if hasattr(sys.stdout,"reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    try:
        sys.exit(main())
    except (ValueError,OSError) as exc:
        print(f"Strataweft: {exc}",file=sys.stderr)
        sys.exit(2)
