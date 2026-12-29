"""Stateful command boundary for conversational agents. Review is read-only."""
from pathlib import Path
from staging import stage

from inheritance import need
import interview as flow


def register(subs):
    p=subs.add_parser("interview",help="start, resume and approve a world foundation")
    p.add_argument("folder",type=Path)
    p.add_argument("--story",help="the author's pitch, verbatim")
    p.add_argument("--lang",choices=["ru","en"])
    p.add_argument("--title")
    p.add_argument("--seed",type=int,help="repeatable layout seed, 0 to 2147483647")
    for name in ("answer","fact","reject","restore","delegate","reopen","site"):
        p.add_argument("--"+name,action="append",default=[],metavar="VALUE")
    p.add_argument("--reason",help="explain this correction or exception")
    p.add_argument("--define",type=Path,help="world-local profile definitions, JSON")
    p.add_argument("--approve",help="token of a review the author accepted")
    p.add_argument("--export",type=Path,help="export an approved foundation into a new world directory")
    p.add_argument("--short",action="store_true",help="compact review for a chat agent")


def assignment(s):
    k,sep,v=s.partition("=")
    need(sep and k and v,k+": expected key=value")
    return k, [v] if k in flow.TEXT or k in flow.SITE_TEXT else [x.strip() for x in v.split(",")]


def record(st,k,values,by,reason):
    if k=="place":
        names=[flow.address(v)[1] for v in values]
        for name in list(st["sites"]):
            if name not in names:
                st["changes"].append(dict(field="sites."+name,before=st["sites"].pop(name),after=None))
    flow.decide(st,k,values,by,reason)


def update(st,a,read):
    reason=a.reason or ""
    if a.story is not None and a.story!=st["story"]:
        need(a.story.strip(),"story cannot be empty")
        st["changes"].append(dict(field="story",before=st["story"],after=a.story))
        st["story"]=a.story.strip()
        for k,v in list(st["answers"].items()):
            if v["by"]=="story":
                del st["answers"][k]
    if a.title:
        st["title"]=a.title
    if a.seed is not None:
        st["seed"]=a.seed
    if a.define:
        for key,v in read(a.define).items():
            flow.check_local(key,v)
            st["local"][key]=v
    for key in a.reopen:
        need(key in flow.QUESTIONS,"unknown subject "+key)
        if key not in st.setdefault("reopened",[]):
            st["reopened"].append(key)
        if key in st["answers"]:
            st["changes"].append(dict(field=key,before=st["answers"].pop(key),after=None))
    for key in a.restore:
        need(key in st["rejected"],"not rejected: "+key)
        del st["rejected"][key]
    for reject in a.reject:
        key,sep,why=reject.partition("=")
        group="access" if key in flow.ACCESS else key.partition(".")[0]
        flow.validate_choice(group,[key],st["local"])
        st["rejected"][key]=why if sep else reason or "author"
    for entry in a.fact:
        key,values=assignment(entry)
        old=st["answers"].get(key)
        need(not old or old["by"]=="story",key+": preserve the agreed decision or use --answer")
        record(st,key,values,"story",st["story"])
    for answer in a.answer:
        key,values=assignment(answer)
        record(st,key,values,"author",reason)
    for k,vals in flow.explicit(st["story"]).items():
        if k not in st["answers"] and k not in st.get("reopened",[]) and not set(vals)&st["rejected"].keys():
            record(st,k,vals,"story",st["story"])
    for item in a.site:
        place,sep,rest=item.partition(".")
        need(sep,"site override: institute.access=guarded")
        field,values=assignment(rest)
        site=st["sites"].setdefault(place,{})
        if field in site and values!=site[field]:
            st["changes"].append(dict(field="sites."+place+"."+field,before=site[field],after=values))
        site[field]=values
    if a.delegate:
        keys=set(a.delegate)
        need(keys<=set(flow.QUESTIONS)|{"all"},"unknown delegation")
        flow.delegate(st,flow.QUESTIONS if "all" in keys else keys)
    review=flow.review(st)
    if a.approve is not None:
        need(review["approval"]==a.approve,"approval expired or unresolved decisions remain. Review again")
        st["approved"]=a.approve
        review["approved"]=True
    elif not review["approved"]:
        st["approved"]=None
    return review


def export(st,destination,dump):
    import scene
    w,p=flow.seed(st)
    need(not destination.is_symlink() and not destination.exists(),"export needs a new directory")
    result=scene.compile_scene(w,p)
    need(not result["design"]["issues"],str(result["design"]["issues"]))
    scene.load_scene(result)
    destination.parent.mkdir(parents=True,exist_ok=True)
    with stage(destination.parent) as folder:
        draft=Path(folder)/"world"
        draft.mkdir()
        for name,doc in (("world",w),("scene-profile",p),("scene",result)):
            (draft/(name+".json")).write_text(dump(doc),encoding="utf8")
        need(not destination.exists(),"destination changed during export")
        draft.rename(destination)
    return str(destination/"scene.json")


def run(a,read,dump,output,apply_draft):
    path=a.folder/"foundation.json"
    need(not path.is_symlink(),"refusing a linked foundation")
    old=read(path) if path.exists() else None
    if old is not None:
        st=flow.deepcopy(old)
        need(not a.lang or a.lang==st["language"],"resume in the saved language")
    else:
        st=flow.new(a.story,a.lang or "ru",a.title)
    editing = any(getattr(a,key) for key in ("title","define","reopen","restore","reject","fact","answer","site","delegate","approve"))
    report=update(st,a,read) if old is None or editing or a.story is not None or a.seed is not None else flow.review(st)
    if old is None:
        a.folder.mkdir(parents=True,exist_ok=True)
        with path.open("x",encoding="utf8") as stream:
            stream.write(dump(st))
    elif old!=st:
        report["backup"]=apply_draft(path,old,st,"interview")
    if a.export:
        report["scene"]=export(st,a.export,dump)
    if a.short:
        report["summary"]={k:report["summary"][k] for k in ("title","answers","sites","links","rejected")}
        for question in report["questions"]:
            for row in question["choices"]:
                row.pop("via",None)
                row.pop("score",None)
    output(report)
    return 0
