"""Editable first pass from existing facts. Conservative with previously reviewed categories."""
from copy import deepcopy
from hashlib import sha256
import re
from contents import LABELS, TYPES, changes, names, text, xyz


def prepare(w):
    for key in ("objects","quests"):
        w.setdefault(key,{})
    for z in w["zones"].values():
        z.setdefault("contents",{k:[] for k in LABELS})
        z.setdefault("review",dict(open=list(LABELS),approved=[],empty={},
            improve=(f"Проверить, виден ли ориентир «{z['landmark']}» до развилки. На возврате проверить задачу «{z['return_reason']}»." if w["language"]=="ru"
                     else f"Check whether {z['landmark']} is readable before commitment. On return, test “{z['return_reason']}”.")))


def attach(w,zone,kind,oid):
    z=w["zones"][zone]
    if kind in z["review"]["empty"] or kind in z["review"]["approved"]:
        raise ValueError(f"protected category {zone}.{kind}")
    if kind in z["review"]["open"]:
        z["review"]["open"].remove(kind)
    z["contents"][kind].append(oid)


def place(w,oid,zone,kind,name,*,anchor,spot,xyz,hint,action,reward,effect,why,improve,
          mount="floor",accuracy="sketch",event=None,stand=None,needs=(),blocks=(),after=(),
          trigger=None,passage=None,repeat=False,source="draft"):
    if oid in w["objects"]:
        raise ValueError(f"duplicate object {oid}")
    if trigger or passage:
        t=w["routes"][trigger or passage]
        needs,blocks=t.get("needs",[]),t.get("blocks",[])
    opens,closes=changes(w,t) if trigger else ([],[])
    item=dict(name=name,kind=kind,zone=zone,anchor=anchor,spot=spot,xyz=list(xyz),
              stand=list(stand if stand is not None else xyz),mount=mount,accuracy=accuracy,event=event,
              hint=hint,action=action,needs=list(needs),blocks=list(blocks),after=list(after),
              trigger=trigger,opens=opens,closes=closes,passage=passage,reward=reward,effect=effect,
              repeat=repeat,why=why,source=source,improve=improve)
    attach(w,zone,kind,oid)
    w["objects"][oid]=item
    return item


def quest(w,qid,name,stages,reward,effect,why,improve,source="draft"):
    if qid in w["quests"]:
        raise ValueError(f"duplicate quest {qid}")
    steps=[dict(object=k,task=t,result=r) for k,t,r in stages]
    for zone in dict.fromkeys(w["objects"][s["object"]]["zone"] for s in steps):
        attach(w,zone,"quests",qid)
    w["quests"][qid]=dict(name=name,stages=steps,why=why,reward=reward,effect=effect,
                         source=source,improve=improve)


def stable(key):
    return key if len(key)<=64 else key[:49]+"_"+sha256(key.encode()).hexdigest()[:12]


def locate(w,previous,slots):
    """Only apply author-supplied sockets to fresh proposals. Unmatched points remain sketches."""
    if not isinstance(slots,dict):
        raise ValueError("slots: expected zone -> list")
    occupied={(o["zone"],tuple(o["xyz"])) for o in previous.get("objects",{}).values()}
    for zone,rows in slots.items():
        if zone not in w["zones"] or not isinstance(rows,list):
            raise ValueError(f"slots: unknown zone or invalid rows {zone}")
        for row in rows:
            required={"kinds","mount","spot","anchor","xyz","stand"}
            if (not isinstance(row,dict) or not required<=set(row) or set(row)-required-{"object"}
                    or not names(row["kinds"]) or not row["kinds"] or set(row["kinds"])-set(TYPES)
                    or not text(row["spot"]) or not text(row["anchor"])
                    or not xyz(row["xyz"]) or not xyz(row["stand"])
                    or row["mount"] not in ("wall","floor","port","anchor")):
                raise ValueError(f"slots.{zone}: invalid slot")
            dst=(zone,tuple(row["xyz"]))
            if dst in occupied:
                continue
            for i,o in w["objects"].items():
                if (i in previous.get("objects",{}) or o["zone"]!=zone or o["accuracy"]=="plan"
                        or "object" in row and i!=row["object"]
                        or o["kind"] not in row["kinds"] or o["mount"]!=row["mount"]):
                    continue
                o.update({k:row[k] for k in required-{"kinds"}},accuracy="plan")
                occupied.add(dst)
                break


def populate(previous,report,slots=None):
    """Pure constructor. Only unreviewed categories may receive new draft data."""
    w=deepcopy(previous)
    prepare(w)
    ru=w["language"]=="ru"
    def tr(a,b):
        return a if ru else b
    def absent(value):
        return value.strip().casefold().strip(".") in {"нет","—","-","none","n/a","nothing"}
    clues={}
    base_path=list(dict.fromkeys(step.split(" -> ")[-1] for step in report["path"]))
    unused=set(report["unused"])
    for i,z in w["zones"].items():
        site=w["sites"][z["site"]]
        p=w["places"][site["place"]]
        ev=next(iter(site.get("events",[])),None)
        history=w["events"][ev]["effects"] if ev else site["trace"]
        use=site["use"].strip(".")
        trace=site["trace"].strip(".")
        landmark=z["landmark"].strip(".")
        # Capture once so that multiple switches in one room are preserved in this pass.
        allowed=set(z["review"]["open"])
        if any(m.startswith("UNREACHABLE "+i+" ") for m in report["warnings"]):
            continue
        neighbours=[(key,r) for key,r in w["routes"].items() if key not in unused and r["src"]!=r["dst"]
                    and (r["src"]==i or (r.get("both") and r["dst"]==i))]
        def add(kind,key,name,spot,hint,act,reward,effect,why,improve,**options):
            if kind not in allowed:
                return
            oid=stable(i+"_"+key)
            if oid in w["objects"]:
                raise ValueError(f"occupied generated ID {oid}")
            n=sum(len(ids) for k,ids in z["contents"].items() if k!="quests")
            # Horizontal coordinates inherit the project's place grid. Offsets are provisional.
            dx,dy=[(-.18,.12),(.16,-.15),(.19,.13),(-.16,-.14),(0,.26),(.28,0),(0,-.27),(-.26,0)][n%8]
            x,y=[round(c+d/(1+n//8),5) for c,d in ((p["x"],dx),(p["y"],dy))]
            place(w,oid,i,kind,name,anchor=i,spot=spot,xyz=[x,y,z["z"]],hint=hint,action=act,
                reward=reward,effect=effect,why=why,event=ev,improve=improve,**options)
            return oid

        if not absent(z["secret"]) and not any(o["zone"]==i and o["name"]==z["secret"] for o in w["objects"].values()):
            add("lore","trace",z["secret"],
                tr(f"За ориентиром «{landmark}», на обратной стороне.",f"On the return side of {landmark}."),
                tr(f"Обернитесь у ориентира. Ищите след «{trace}».",f"Look back at the landmark for this trace — {trace}."),
                tr("Сопоставить след и местное предание","Compare the trace to local belief"),
                tr("Запись о прежнем назначении места","A record of the site's earlier use"),
                tr(f"В дневнике появится свидетельство «{z['secret']}».",f"Journal evidence — {z['secret']}."),
                tr(f"Местный след проверяет предание «{w['myth']}» через событие «{history}».",
                   f"The trace tests the belief “{w['myth']}” against “{history}”."),
                tr("Уточнить, какая деталь противоречит легенде и с какого подхода её видно.",
                   "Choose which detail contradicts the myth and from which approach it reads."),repeat=True)
        if z["contents"]["lore"]:
            clues[i]=z["contents"]["lore"][0]
        if not absent(z["rest"]):
            add("rest_points","pause",z["rest"],tr("В стороне от сквозного пути","Outside the walking line"),
                landmark,tr("Остановиться и осмотреть выходы","Pause to read the exits"),
                tr("Обзор пути","Route preview"),z["return_reason"],
                tr("После подхода игроку нужно сориентироваться.", "Give the player time to orient on arrival."),
                tr("Проверить безопасность места с двух подходов.","Check safety from two approaches."),repeat=True)
        for f in z.get("gives",[]):
            item=w["flags"][f]
            kind={"key":"keys","skill":"abilities","ability":"abilities","knowledge":"lore"}.get(item["kind"],"devices")
            add(kind,"grant_"+f,item["name"],tr("На линии входа","On entry"),landmark,
                tr("Срабатывает при входе","Automatic on entry"),item["name"],f,
                use,tr("Не перекрывать вход. Проверить заметность.","Keep the entrance clear. Test readability."),
                needs=[f],mount="anchor")
        for rid,t in w["routes"].items():
            if rid in unused or t["src"]!=i or t["dst"]!=i or any(v["trigger"]==rid for v in w["objects"].values()):
                continue
            kind="switches" if t.get("sets") or t.get("clears") else "devices"
            add(kind,"act_"+rid,t["name"],tr("У привода, в стороне от створки","Beside the drive, clear of the door"),
                t["cue"],t["why"],t["name"],tr("Обновить флаги маршрута","Apply route effects"),
                tr(f"Привязка к существующему действию «{t['name']}».",f"Matches the existing action {t['name']}."),
                tr("Показать результат с точки включения, добавить звук, если нет прямого обзора.",
                   "Show feedback at the control. Use sound when the change is out of view."),trigger=rid)
        for rid,t in neighbours:
            if t["src"]!=i or t["kind"] not in ("gate","door","secret","combo"):
                continue
            kind="secret_passages" if t["kind"] in ("secret","combo") else "doors"
            add(kind,"port_"+rid,t["name"],tr("Перед порогом","On the near side"),t["cue"],t["why"],
                w["zones"][t["dst"]]["name"],tr("Переход по существующему пути","Follow the existing route"),
                use,tr("Проверить подсказку до точки невозврата.","Test cue before commitment."),
                passage=rid,repeat=True,mount="port")
        if i==w["goal"]:
            continue
        terms=" ".join((use,z["purpose"],z["name"],site["trace"])).casefold()
        goods=re.search(r"склад|собират|шахт|мастерск|портов|мельниц|кузниц|dock|gather|mill\b|workshop|store|freight",terms)
        archive=re.search(r"архив|письм|хранилищ|свитк|книг|archive|letter|library|record|ledger",terms)
        safe_exit=bool(neighbours)
        detour=i not in base_path and safe_exit
        if goods and safe_exit:
            add("crates","supply",tr(f"Тара · {z['name']}",f"Supplies · {z['name']}"),
                tr("Сбоку у погрузочной площадки","Off the loading line"),trace,
                tr("Разобрать остатки тары","Inspect the packing"),
                tr("Образец местного материала","A local material sample"),
                tr("Образец попадает в коллекцию.","Add the sample to the collection."),
                tr(f"Для работы «{use}» нужны расходники.",f"Supplies supported this function — {use}."),
                tr("Уточнить материал и объём по местной экономике.","Set material and quantity from the local economy."))
        if re.search(r"храм|обет|святилищ|молитв|колокол|паломни|shrine|vow\b|prayer|temple|pilgrim",terms):
            add("charms","token",tr(f"Личный знак · {z['name']}",f"Personal token · {z['name']}"),
                tr("У бокового края места обряда","At the edge of the ritual space"),
                tr(f"Узор повторяет след «{trace}».",f"The motif echoes {trace}."),
                tr("Снять знак с крепления","Unhook the token"),
                tr("Знак прежнего хранителя","Former caretaker's token"),
                tr("Доступна запись о местном обряде.","Unlock a local ritual note."),
                w["myth"],tr("Придумать местный материал и проверить форму издалека.",
                             "Choose a local material and test its silhouette at a distance."))
        cache=None
        if detour or archive:
            cache=add("chests","cache",tr(f"Ларец · {z['name']}",f"Cache · {z['name']}"),
                tr("В конце обхода, рядом с обратным ходом" if detour else "В боковой нише хранения",
                   "At the end of the detour, near the return" if detour else "In a side storage alcove"),
                tr(f"Та же метка, что у ориентира «{landmark}».",f"Same mark as at {landmark}."),
                tr("Снять крышку","Lift the lid"),tr(f"Копия записи «{trace}»",f"Copy of the record — {trace}"),
                tr("Получена дополнительная улика без обязательного ключа.","Gain optional evidence."),
                tr(f"История хранения связана с прежней функцией «{use}».",f"Custody follows the site's use — {use}."),
                tr("Проверить, видна ли крышка до развилки.","Check the lid silhouette before the fork."))
        if detour and re.search(r"стен|кладк|плит|замур|шов|wall|brick|seam|masonry|sealed",terms):
            seam=add("secret_walls","seam",tr(f"Шов · {z['name']}",f"Seam · {z['name']}"),
                tr("Сбоку от обратного пути","Off the return path"),trace,tr("Нажать на шов","Press the seam"),
                tr("Обратная сторона кладки","View behind the facing"),
                tr("Видна старая поверхность. Межзонный путь не меняется.","Expose the old finish. Routes stay unchanged."),
                history,tr("Проверить свет на шве и глубину ниши.","Test grazing light and recess depth."),mount="wall")
            if cache and seam:
                chest=w["objects"][cache]
                wall=w["objects"][seam]
                chest.update(after=[seam],spot=tr("В кармане за швом","In the recess behind the seam"),
                             hint=tr("Край крышки виден в щели.","The lid edge shows through the crack."))
                wall["effect"]=tr("Панель открывает доступ к ларцу.","The panel exposes the cache.")
    # Choose witnesses along one actual winning route. An authored quest is never replaced.
    candidates=[i for i in base_path if i in clues and "quests" in w["zones"][i]["review"]["open"]]
    if not w["quests"] and len(candidates)>=2:
        # Prefer two places whose shared evidence already exists in the world's own history.
        pairs=[(a,b) for n,a in enumerate(candidates) for b in candidates[n+1:]]
        links={frozenset((v["src"],v["dst"])):v for v in w["links"].values()}
        def relation(pair):
            return links.get(frozenset(w["zones"][k]["site"] for k in pair))
        first,last=max(pairs,key=lambda ab:(bool(relation(ab)),ab[1]!=w["goal"],
                                           w["zones"][ab[0]]["site"]!=w["zones"][ab[1]]["site"]))
        shared=relation((first,last))
        a,b=clues[first],clues[last]
        za,zb=w["zones"][first],w["zones"][last]
        qid=stable("compare_"+first+"_"+last)
        quest(w,qid,shared["name"] if shared else tr(f"Два свидетельства · {za['name']}",f"Two witnesses · {za['name']}"),
              [(a,tr("Зафиксировать след","Record the trace"),za["secret"]),
               (b,tr("Сверить со вторым местом","Compare at the second site"),zb["secret"])],
              tr("Парная запись в дневнике","Paired journal entry"),
              shared["evidence"] if shared else tr("Оба свидетельства можно читать вместе.","Both records can be read together."),
              w["myth"],tr("Уточнить, где свидетельства расходятся и что поймёт герой.",
                          "Decide how the records differ and what the hero infers."))
    if slots is not None:
        locate(w,previous,slots)
    return w
