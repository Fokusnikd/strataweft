"""Reproduce the RU/EN release evidence without writing to any author's world."""
from collections import Counter
from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryFile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"skill/strataweft/scripts"))
import catalog_index
import interview
import library_data
import patterns
import scene
import scene_catalog
import showcase


def require(value,what):
    if not value:
        raise ValueError(what)


def foundation(place, **overrides):
    s=interview.new("A community rebuilt a landmark.","en","Threshold")
    choices=dict(place="place."+place,era="era.enlightenment",culture="culture.academics",
                 belief="belief.secular",myth="none",land="land.plain",event="none",access="shared")
    for k,v in {**choices,**overrides}.items():
        interview.decide(s,k,[v])
    if patterns.PLACES[place].requires:
        s["sites"][place]={"tags":list(patterns.PLACES[place].requires)}
    interview.delegate(s,interview.QUESTIONS)
    review=interview.review(s)
    require(review["approval"],review["issues"])
    s["approved"]=review["approval"]
    return s


def scenarios():
    for k in patterns.PLACES:
        yield "place."+k,k,{}
    for k,rule in library_data.read("profiles").items():
        topic=k.split(".")[0]
        choices={topic:k}
        # Isolate the rule from competing ritual and symbol defaults.
        if topic in ("myth","culture"):
            choices["belief"]="belief.procession" if k=="culture.pilgrims" else "none"
        yield k,(rule.get("suggest") or ["institute"])[0],choices
    for k in scene_catalog.EVENTS:
        yield "event."+k,"institute",{"event":"event."+k}


def node(data,*options):
    result=subprocess.run(["node",str(ROOT/"tests"/"knowledge.test.js"),*options],
                          stdin=data,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=250)
    require(result.returncode==0,result.stderr.decode("utf8","replace")[:1250])
    return json.loads(result.stdout)


def demo_test(docs):
    with TemporaryFile() as file:
        file.write(json.dumps(docs).encode())
        file.seek(0)
        return node(file)


def exercise():
    reports={}
    with TemporaryFile() as file:
        for tag,place,choices in scenarios():
            state=foundation(place,**choices)
            d=scene.compile_scene(*interview.seed(state))
            scene.load_scene(d)
            require(not d["design"]["issues"],(tag,d["design"]["issues"]))
            meta=d["knowledge"]
            subject=tag.replace("event.","effect.")
            coverage=meta["coverage"][subject]
            structure="structure:"+place+"."+place
            require(structure in d["records"],tag+" did not build its place")
            require(coverage["applied"] or coverage["realized"],tag+" has no effect")
            examples={}
            for prop,objects in meta["used"].get(subject,{}).items():
                target=objects[0]
                decision=d["records"][d["records"][target]["decision"]]
                examples[prop]=dict(target=target,value=decision["values"][prop])
            reports[tag]=dict(place=structure,rule=subject,examples=examples,objects=meta["objects"].get(subject,[]),
                              applied=coverage["applied"],superseded=coverage["overridden"],
                              noTarget=coverage["notApplicable"],selection=meta["selection"][place],
                              sources=meta["profiles"][subject].get("sources",[]))
            file.write((json.dumps(dict(tag=tag,doc=d),ensure_ascii=False)+"\n").encode())
        file.seek(0)
        results=node(file,"--matrix")
    require(results.keys()==reports.keys(),"incomplete geometry sweep")
    totals=Counter()
    for key,result in results.items():
        totals.update(result["counts"])
        reports[key]["spatial"]=result
    return dict(tested=len(reports),methods=["foundation","scene","load_scene","spatial","atelier","proof"],
                fieldStatus=dict(totals),cases=reports)


def controlled():
    docs={}
    for key in showcase.SAMPLES:
        pair=showcase.example(key)
        original=deepcopy(pair)
        doc=scene.compile_scene(*pair)
        require(original==pair,"sample mutation: "+key)
        require(doc==scene.compile_scene(*original),key+" changed on second build")
        require(not doc["design"]["issues"],key)
        scene.load_scene(doc)
        docs[key]=doc
    report=demo_test(docs)
    for key,d in docs.items():
        m=d["knowledge"]
        r=d["records"]
        fields={k:r[o["decision"]]["values"] for k,o in r.items() if k in
                ("street:school","structure:school.institute","room:school.spur","instance:author.old")}
        report[key].update(integrity=d["integrity"],fields=fields,records=len(r),bindings=m["bindings"],
                           coverage=m["coverage"],selection=m["selection"],styles=m["styles"],
                           sources=sorted(set(m["sources"])|set(d["design"]["sources"])),notices=d["notices"])
        if key=="cups17":
            continue
        report[key]["oldCabinet"]=r["instance:author.old"]
        report[key]["equipment"]=sorted({v["typeRef"] for k,v in r.items() if k.startswith("variant:")})
    delta={}
    for a,b in (("institute","permit"),("permit","systems")):
        change=scene.preview(docs[a],docs[b])
        delta[a+" -> "+b]=dict(properties=change["properties"],added=change["added"],removed=change["removed"],
            affected=change["dependent"],profiles=change["knowledgeChanged"])
    w,p=showcase.example("institute")
    p["samples"]["oak"]["values"]["material"]="bronze"
    after=scene.compile_scene(w,p)
    diff=scene.preview(docs["institute"],after)
    affected=sorted(k for k in diff["properties"] if k.startswith("instance:author."))
    require(affected==["instance:author.left","instance:author.right"],"unexpected sample propagation")
    delta["oak -> bronze"]=dict(affected=affected,variant=after["records"]["variant:cabinet.oak"]["properties"],
                                  exception=after["records"]["instance:author.right"]["local"],
                                  oldUnchanged=docs["institute"]["records"]["instance:author.old"]==after["records"]["instance:author.old"])
    return dict(demos=report,comparisons=delta)


def audit():
    return dict(library=catalog_index.audit(),**controlled(),matrix=exercise(),
                limits=["Matrix proves compilation and automated geometry checks for one compatible context per rule.",
                        "Physical out-and-back walks are tested in the four demonstrations, not every combination.",
                        "Unverified fields and proposal records are reported separately from verified outcomes.",
                        "Source notes describe inspiration. They do not certify historical accuracy for invented societies."])


if __name__=="__main__":
    result=audit()
    if len(sys.argv)>1:
        with Path(sys.argv[1]).open("x",encoding="utf8") as output:
            json.dump(result,output,ensure_ascii=False,indent=2)
            output.write("\n")
    print(json.dumps(dict(library=result["library"],counts=result["matrix"]["fieldStatus"],tested=result["matrix"]["tested"])))
