"""Strataweft CLI. Python 3.10+."""
import argparse
import hashlib
import json
import sys
from pathlib import Path
from staging import stage
from model import analyze, blank, check, impact, records, GROUPS
from render import render
from stock import populate
import contents
import setting
import layouts
import patterns
import planning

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
        with stage(root) as tmp:
            temp = Path(tmp) / "new"
            for p,s in files.items():
                path = temp / p
                path.parent.mkdir(exist_ok=True,parents=True)
                path.write_bytes(s.encode())
            temp.rename(dst)
    return dst


def apply_draft(path,original,updated,kind="stock"):
    if original==updated:
        return None
    raw=path.read_bytes()
    if json.loads(raw.decode("utf-8-sig"),object_pairs_hook=unique)!=original:
        raise ValueError("source changed during population")
    backup=path.with_name(f"{path.stem}.before-{kind}."+hashlib.sha256(raw).hexdigest()[:16]+".json")
    if path.is_symlink() or backup.is_symlink():
        raise ValueError("refusing symlink source or backup")
    if backup.exists():
        if backup.read_bytes()!=raw:
            raise ValueError("backup differs")
    else:
        with backup.open("xb") as f:
            f.write(raw)
    with stage(path.parent) as tmp:
        new=Path(tmp)/"world.json"
        new.write_bytes(dump(updated).encode())
        if path.read_bytes()!=raw or read(new)!=updated:
            raise ValueError("source changed during population")
        new.replace(path)
    return str(backup)


def scene_command(a,source):
    import scene
    from registry import digest
    path=a.folder/"scene.json"
    profile_path=a.folder/"scene-profile.json"
    if path.is_symlink() or profile_path.is_symlink():
        raise ValueError("refusing linked scene or profile")
    prior=read(path) if path.exists() else None
    saved=scene.load_scene(prior) if path.exists() else None
    if a.inspect or a.instances or a.check:
        if not saved:
            raise ValueError("no accepted scene.json; run scene DIR --apply")
        if a.inspect:
            output(saved.inspect(a.inspect))
            return 0
        if a.instances:
            output([v.id for v in saved.instances_of(a.instances)])
            return 0
        stale=prior["source"]!=digest(source) or (profile_path.exists() and prior["profile"]!=read(profile_path))
        if "design" in prior:
            from design import library
            stale=stale or prior["design"]["library"]!=digest(library()) or bool(prior["design"]["issues"])
        changed=prior["catalog"]!=scene.manifest()
        if "knowledge" in prior:
            from knowledge import signature
            changed=changed or prior["knowledge"]["library"]!=signature()
            stale=stale or changed
        output(dict(counts=prior["counts"],catalog=prior["catalog"],notices=prior["notices"],
                    stale=stale,catalogChanged=changed))
        return int(stale)
    profile=read(profile_path) if profile_path.exists() else (prior["profile"] if prior else {"version":1})
    draft=scene.compile_scene(source,profile,a.limit)
    changes=scene.preview(prior,draft)
    issues=draft.get("design",{}).get("issues",[])
    if issues and a.apply:
        raise ValueError("resolve design conflicts before --apply: "+str(issues))
    result=dict(counts=draft["counts"],notices=draft["notices"],catalog=draft["catalog"],
                applied=False,changed=draft!=prior,**({"issues":issues} if issues else {}))
    if prior or a.diff:
        result["diff"]=changes
    if a.apply and draft!=prior:
        if changes["review"] and not a.accept_removals:
            raise ValueError("review removed authored items with scene DIR --diff before --apply --accept-removals")
        if read(a.folder/"world.json")!=source or (profile_path.exists() and read(profile_path)!=profile):
            raise ValueError("input changed while building")
        if prior:
            result["backup"]=apply_draft(path,prior,draft,"scene")
        else:
            with path.open("x",encoding="utf8") as out:
                out.write(dump(draft))
        result.update(applied=True,path=str(path))
    output(result)
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description="Strataweft • world.json → atlas")
    subs = parser.add_subparsers(dest="cmd",required=True)
    import interview_cli
    import showcase
    interview_cli.register(subs)
    c=subs.add_parser("catalog",help="browse stable rule IDs and consumers")
    c.add_argument("query",nargs="?",default="")
    c.add_argument("--audit",action="store_true",help="check definitions and related rules")
    s=subs.add_parser("scene",help="preview, save or inspect an independent object snapshot")
    s.add_argument("folder",type=Path)
    s.add_argument("--limit",type=int,default=100000)
    actions=s.add_mutually_exclusive_group()
    for option in ("apply","check","diff"):
        actions.add_argument("--"+option,action="store_true")
    for option in ("inspect","instances"):
        actions.add_argument("--"+option,metavar="ID")
    s.add_argument("--accept-removals",action="store_true")
    for name in ["init","demo","resume","validate","impact","build","find","stock","dress","plan"]:
        p = subs.add_parser(name)
        if name == "find":
            p.add_argument("query", help="word or tag")
            continue
        p.add_argument("folder", type=Path)
        if name == "init":
            p.add_argument("--lang", choices=["ru","en"],default="en")
            p.add_argument("--title", required=True)
        if name == "demo":
            p.add_argument("sample", choices=["tide","echo","postal","procession","procession16","dispatch",*showcase.SAMPLES])
        if name == "stock":
            p.add_argument("--apply",action="store_true",help="save validated suggestions with a backup")
            p.add_argument("--slots",type=Path,help="optional prepared object positions in JSON")
        if name == "dress":
            p.add_argument("--apply",action="store_true",help="write source and derived settings with backup")
            p.add_argument("--profile",type=Path,help="initial heritage input for a world without it")
            p.add_argument("--summary",action="store_true",help="write readable Markdown to stdout")
        if name=="plan":
            p.add_argument("--zone",help="add an editable room diagram to this zone")
            p.add_argument("--variant",choices=layouts.VARIANTS,help="regenerate unlocked parts of a draft")
            p.add_argument("--profile",type=Path,help="initial planning source JSON")
            p.add_argument("--alternatives",action="store_true",help="include compatible alternatives and reasons")
            p.add_argument("--apply",action="store_true",help="save the checked draft with backup")
        if name in ("build","validate","stock","plan"):
            p.add_argument("--limit", type=int,default=100000)
        if name == "impact":
            p.add_argument("record", nargs="?")
            p.add_argument("--since",type=Path)
    a = parser.parse_args(argv)
    if a.cmd=="interview":
        try:
            return interview_cli.run(a,read,dump,output,apply_draft)
        except (TypeError,AttributeError,IndexError,KeyError) as exc:
            raise ValueError("review foundation data: "+str(exc)) from exc
    if a.cmd=="catalog":
        from scene_catalog import inventory
        from design import library
        if a.audit:
            import catalog_index
            output(catalog_index.audit())
            return 0
        rows=inventory()
        if a.query.startswith('source.'):
            import knowledge
            rows={'source.'+k:v for k,v in knowledge.sources().items()}
        if a.query.startswith('evidence.'):
            rows={'evidence.'+k:v for k,v in library()['rules'].items()}
        output({k:r for k,r in rows.items() if a.query.casefold() in (k+" "+dump(r)).casefold()})
        return 0
    if a.cmd == "find":
        rows = [line for name in ("catalog","placement") if (BASE/"references"/(name+".md")).is_file() for line in
                (BASE/"references"/(name+".md")).read_text(encoding="utf8").splitlines()]
        for line in rows:
            if line.startswith("- ") and a.query.casefold() in line.casefold():
                print(line)
        for r in setting.LIBRARY.values():
            line = f"- detail.{r.code} · {r.slot} · {r.side} · {' '.join(r.requires)} · {r.en} / {r.ru}"
            if a.query.casefold() in line.casefold():
                print(line)
        for line in patterns.lines():
            if a.query.casefold() in line.casefold():
                print(line)
        from design import library
        for key,row in library()["rules"].items():
            line=f"- evidence.{key} · {row['label']} · {row['when']} → {row['effect']}"
            if a.query.casefold() in line.casefold():
                print(line)
        for key,names in planning.TECHNIQUES.items():
            line=f"- technique.{key} · {' / '.join(names)}"
            if a.query.casefold() in line.casefold():
                print(line)
        return 0
    f = a.folder / "world.json"
    if a.cmd in ("init","demo"):
        profile=None
        if a.cmd=="demo" and a.sample in showcase.SAMPLES:
            w,profile=showcase.example(a.sample)
        elif a.cmd=="demo" and a.sample in ("procession16","dispatch"):
            from design import example
            w,profile=example(a.sample)
        else:
            w=blank(a.title,a.lang) if a.cmd=="init" else read(BASE/"assets"/(a.sample+".json"))
        f.parent.mkdir(exist_ok=True,parents=True)
        extra=(BASE/"assets"/"scene"/(a.sample+".json")) if a.cmd=="demo" else None
        target=f.parent/"scene-profile.json"
        if (profile or extra and extra.is_file()) and (target.exists() or target.is_symlink()):
            raise ValueError("scene profile already exists")
        with f.open("x",encoding="utf8") as out:
            out.write(dump(w))
        if profile or extra and extra.is_file():
            with target.open("x",encoding="utf8") as out:
                out.write(dump(profile or read(extra)))
        print(f)
        return 0
    w = read(f)
    if a.cmd=="scene":
        try:
            return scene_command(a,w)
        except (AttributeError,KeyError,TypeError,IndexError,OverflowError) as exc:
            raise ValueError(f"review scene data: {exc}") from exc
    if a.cmd=="plan":
        if a.variant and not a.zone:
            raise ValueError("--variant needs --zone")
        if a.apply and (a.folder/"source"/"zones.json").is_file() and (a.folder/"tools"/"compile_world.py").is_file():
            raise ValueError("compiled world: edit source/planning.json and use its project builder")
        source=read(a.profile) if a.profile else None
        try:
            draft,options=planning.compose(w,source,a.zone,a.variant)
        except (TypeError,AttributeError,IndexError,KeyError) as e:
            raise ValueError(f"review planning inputs: {e}") from e
        audit=analyze(draft,a.limit)
        if audit["errors"]:
            output(audit)
            return 1
        backup=apply_draft(f,w,draft,"plan") if a.apply else None
        output({"applied":bool(backup),"backup":backup,"summary":audit["planning"],
                "warnings":audit["warnings"],**({"alternatives":options} if a.alternatives else {}),
                **({} if a.apply else {"infrastructure":{k:draft["zones"][k]["infrastructure"] for k in options},
                    "plans":{k:p for k,p in draft["planning"]["plans"].items() if k in options}})})
        return 0
    if a.cmd == "dress":
        if not isinstance(w,dict):
            raise ValueError("world: expected object")
        profile = read(a.profile) if a.profile else None
        if a.profile and not isinstance(profile,dict):
            raise ValueError("profile: expected object")
        if a.profile and "heritage" in w and setting.prepare(w,profile)!=setting.prepare(w):
            raise ValueError("profile already exists. Edit world.json heritage to preserve choices")
        draft = setting.compose(w,profile)
        if "planning" in w:
            draft,_=planning.compose(draft)
            issues=planning.check(draft)
            if issues:
                raise ValueError("; ".join(issues))
        # This pass works before the route graph exists. Check its own output in isolation.
        if setting.compose(draft) != draft:
            raise ValueError("unstable settings")
        backup=apply_draft(f,w,draft,"dress") if a.apply else None
        if a.summary:
            print(setting.summary(draft),end="")
        else:
            output({"applied":bool(backup),"backup":backup,"summary":setting.statistics(draft),
                    **({} if a.apply else {"heritage":draft["heritage"],
                         "settings":{f"{g}.{i}":r for g,i,r in setting.entries(draft)}})})
        return 0
    if a.cmd == "resume":
        if not isinstance(w,dict):
            raise ValueError("world: expected object")
        output({**{k:w.get(k) for k in ("title","language","premise","movement","decisions","open","next")},
                "counts":{k:len(w[k]) for k in (*GROUPS,*contents.GROUPS) if isinstance(w.get(k),dict)},
                **({"planned_zones":list(w["planning"]["plans"])} if isinstance(w.get("planning"),dict)
                   and isinstance(w["planning"].get("plans"),dict) else {}),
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
    if a.cmd=="stock" and not result["errors"]:
        draft=populate(w,result,read(a.slots) if a.slots else None)
        for i,p in draft.get("planning",{}).get("plans",{}).items():
            if p["source"]=="draft" and set(p["objects"])!=layouts.owned(draft,i):
                revised=layouts.draft(draft,i,p["variant"],p)
                layouts.wings.assign(draft,i,revised)
                draft["planning"]["plans"][i]=revised
        audit=analyze(draft,a.limit)
        if audit["errors"]:
            output(audit)
            return 1
        added={k:[i for i in draft[k] if i not in w.get(k,{})] for k in contents.GROUPS}
        backup=apply_draft(f,w,draft) if a.apply else None
        output({"applied":bool(backup),"backup":backup,"added":added,"summary":audit["contents"],
                "warnings":audit["warnings"],
                **({} if a.apply else {k:{i:draft[k][i] for i in added[k]} for k in added})})
        return 0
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
