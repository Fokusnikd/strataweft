"""Offline SVG projections and Markdown. No network resources."""
from html import escape
import json
from pathlib import Path
from collections import defaultdict
from model import GROUPS, ROLES
from contents import LABELS as BUCKETS
import setting
import planning

LABELS = dict(zip(
    "premise myth laws movement eras cultures places events sites flags zones routes links decisions open next name start end motive terrain year cause effects actors after place era use trace builder kind site state purpose layout landmark rest secret return_reason gives src dst why cue needs blocks sets clears both evidence goal initial required".split(),
    "Замысел|Миф|Законы|Перемещение|Эпохи|Культуры|Места|События|Исторические состояния|Условия|Игровые зоны|Переходы|Смысловые и видовые связи|Решения|Открытые вопросы|Следующий шаг|Название|Начало|Конец|Мотив|Рельеф|Год|Причина|Последствия|Участники|После|Место|Эпоха|Назначение|След|Создатель|Тип|Состояние места|Игровое состояние|Задача|Устройство|Ориентир|Передышка|Тайник|Зачем вернуться|При входе|Откуда|Куда|Обоснование|Подсказка|Нужно|Блокируют|Добавляет|Снимает|В обе стороны|Свидетельство|Цель|На старте|Обязательные зоны".split("|")))


def txt(x, y, value, color="#ecf4f1", size=15, anchor="start"):
    return (f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" '
            f'text-anchor="{anchor}">{escape(str(value))}</text>')


def line(x, y, a, b, stroke="#52778a", arrow=False):
    shaft = f'<line x1="{x}" y1="{y}" x2="{a}" y2="{b}" stroke="{stroke}" stroke-width="2"/>'
    if arrow:
        base = b - (12 if b > y else -12)
        shaft += f'<polygon points="{a},{b} {a-6},{base} {a+6},{base}" fill="{stroke}"/>'
    return shaft


def svg(width, height, title, parts):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" font-family="Segoe UI,Arial,sans-serif">
<title>{escape(title)}</title>
<rect width="100%" height="100%" rx="14" fill="#102733"/>
{txt(28,40,title,"#7ce2cb",22)}
{chr(10).join(parts)}
</svg>"""


def label(s, n=26):
    return s if len(s) <= n else s[:n-1] + "…"


def timeline(w, ru):
    parts = []
    rows = [(t["start"], 0, f'{t["start"]} … {t["end"]}', t["name"], "") for t in w["eras"].values()]
    rows += [(t["year"], 1, t["year"], t["name"], t["effects"]) for t in w["events"].values()]
    rows += [(t["year"], 2, t["year"], t["name"], t["trace"]) for t in w["sites"].values()]
    legend = "Эпоха / событие / след" if ru else "Era / event / trace"
    parts.append(line(155,68,155,68+len(rows)*56))
    for j, (_, kind, year, name, detail) in enumerate(sorted(rows)):
        y = 92 + j*56
        color = ["#7ce2cb","#f6be75","#acc7ec"][kind]
        parts += [txt(135,y,year,color,14,"end"), f'<circle cx="155" cy="{y-5}" r="6" fill="{color}"/>',
                  txt(180,y,label(name,65),color,17), txt(180,y+20,label(detail,91),"#c9dce2",14)]
    return svg(1020,92+56*len(rows),legend,parts)


def geography(w, ru):
    groups = defaultdict(list)
    for i, p in w["places"].items():
        groups[p["x"],p["y"]].append((i,p["name"]))
    xs, ys = [sorted({xy[n] for xy in groups}) for n in [0,1]]
    row = 65 + 26 * max(map(len,groups.values()))
    parts = []
    for (x,y), values in groups.items():
        a,b = 25 + 270*xs.index(x), 65 + row*ys.index(y)
        parts += [f'<rect x="{a}" y="{b}" rx="8" width="256" height="{row-12}" fill="#204456"/>',
                  txt(a+14,b+24,f'X {x}   Y {y}',"#f6be75",13)]
        for j, (i,name) in enumerate(values):
            parts.append(txt(a+14,b+51+j*26,label(name,24)))
    title = "Места · север ↑ · без масштаба" if ru else "Places · north ↑ · schematic"
    return svg(max(500,40+270*len(xs)),75+row*len(ys),title,parts)


def diagram(w, ru):
    # Sparse matrix. Each horizontal lane is one zone, each column one directed transition.
    zones = w["zones"]
    order = sorted(zones, key=lambda i:-zones[i]["z"])
    pos = {i:105+j*50 for j,i in enumerate(order)}
    width = max(920,340+len(w["routes"])*52)
    base = 125+len(order)*50
    parts = []
    for i,y in pos.items():
        v = zones[i]
        c = "#7ce2cb" if i == w["start"] else "#f6be75" if i == w["goal"] else "#ecf4f1"
        parts += [txt(23,y+5,f'{v["z"]:+}',c), txt(86,y+5,label(v["name"],22),c),
                  line(300,y,width-24,y,"#365363")]
    bottom = base
    for j,(rid,r) in enumerate(w["routes"].items()):
        x = 320 + j * min(105, (width-350)//max(1,len(w["routes"])-1))
        a, b = pos[r["src"]],pos[r["dst"]]
        parts += [txt(x,75,f'{j+1:02}',"#f6be75",14,"middle"),
                  f'<circle cx="{x}" cy="{a}" r="4" fill="#f6be75"/>']
        if a == b:
            parts.append(f'<circle cx="{x}" cy="{a-9}" r="9" fill="none" stroke="#f6be75"/>')
        else:
            sign = 1 if a<b else -1
            parts.append(line(x,a+sign*5,x,b,"#f6be75",True))
            if r.get("both"):
                parts.append(line(x,b-sign*8,x,a+sign*4,"#f6be75",True))
        info = "  ".join(p + label(w["flags"][f]["name"],25)
                         for k,p in [("needs","?"),("blocks","!"),("sets","+"),("clears","−")]
                         for f in r.get(k,[]))
        parts += [txt(24,bottom,f'{j+1:02}',"#f6be75"),
                  txt(65,bottom,label(r["name"],36)),txt(400,bottom,label(info,55),"#7ce2cb",14)]
        bottom += 29
    parts.append(txt(24,bottom+12, "? нужно    ! мешает    + добавить    − снять" if ru else
                     "? requires    ! blocked by    + set    − clear","#acc7ec"))
    return svg(width,bottom+40,"Высоты и пути · Z" if ru else "Levels and routes · Z",parts)


def layers(w, ru):
    def safe(value):
        return value.replace("|","&#124;").replace("\n"," ")
    eras = sorted(w["eras"], key=lambda i:w["eras"][i]["start"])
    rows = [["Место" if ru else "Place"] + [safe(w["eras"][i]["name"]) for i in eras],
            ["---"] * (1+len(eras))]
    by_site = defaultdict(list)
    for i,z in w["zones"].items():
        by_site[z["site"]].append(f'[{safe(z["name"])}](zones/{i}.md)')
    cells = defaultdict(list)
    for i,s in sorted(w["sites"].items(), key=lambda item:item[1]["year"]):
        playable = ", ".join(by_site[i]) or ("только след" if ru else "history only")
        cells[s["place"],s["era"]].append(
            f'{s["year"]} · [{safe(s["name"])}](sites/{i}.md) → {playable}')
    for i,p in w["places"].items():
        rows.append([f'[{safe(p["name"])}](places/{i}.md)'] +
                    ["<br>".join(cells[i,e]) or "—" for e in eras])
    return "\n".join("| " + " | ".join(row) + " |" for row in rows)


def render(w, report):
    ru = w["language"] == "ru"
    def tr(k):
        return LABELS.get(k, k) if ru else k.replace("_"," ").capitalize()

    def fields(obj, keys, group=None):
        lines = []
        for k in keys:
            v = obj[k]
            target = ROLES.get(group,{}).get(k)
            if target and v:
                ids = v if isinstance(v,list) else [v]
                v = ", ".join(f'[{w[target][i]["name"]}](../{target}/{i}.md)' for i in ids)
            elif isinstance(v,list):
                v = ", ".join(v) or "—"
            if isinstance(v,bool) and ru:
                v = "Да" if v else "Нет"
            lines.append(f"- **{tr(k)}** · {v}")
        return "\n".join(lines)

    files = {"map.svg":geography(w,ru), "routes.svg":diagram(w,ru), "timeline.svg":timeline(w,ru)}
    index = [f'# {w["title"]}',fields(w,["premise","myth","laws","movement","start","goal","required","initial"])]
    for k in ("decisions","open","next"):
        index.extend(["## "+tr(k), w[k] if k=="next" else "\n".join("- "+v for v in w[k]) or "—"])
    index.append("[JSON](snapshot.json) · [QA](report.json)")
    if "planning" in w:
        files["layout.html"]=planning.viewer(w)
        files["places.md"]=planning.summary(w)
        index.insert(1,"[Планировки · 2D и 3D](layout.html) · [Места](places.md)" if ru else
                     "[Layouts · 2D and 3D](layout.html) · [Places](places.md)")
    if setting.enabled(w):
        files["settings.md"]=setting.summary(w)
        index.insert(1,"[Облик мест](settings.md)" if ru else "[Place settings](settings.md)")
    if "objects" in w:
        data=json.dumps({"world":w,"labels":BUCKETS},ensure_ascii=False,separators=(",",":"))
        view=Path(__file__).with_name("contents.html").read_text(encoding="utf8")
        files["contents.html"]=view.replace("__LANG__",w["language"]).replace("__CONTENTS__",data.replace("<",r"\u003c"))
        index.insert(1,"[Метки, задания и все поля](contents.html)" if ru else "[Markers, quests and all fields](contents.html)")
    index.extend(["## Место × эпоха" if ru else "## Place × era",layers(w,ru)])
    index.append(("### Путь к цели" if ru else "### Winning route") + "\n\n" +
                 " → ".join(w["zones"][step.split(" -> ")[-1]]["name"] for step in report["path"]))
    for img in ("timeline","map","routes"):
        index.append(f"![{img}]({img}.svg)")
    for g in GROUPS:
        index.append(f"## {tr(g)}")
        for i,v in w[g].items():
            card = [f'# {v["name"]}',f'[{w["title"]}](../world.md) · {g}.{i}',
                    fields(v,[k for k in v if k not in ("name","contents","review","setting","infrastructure")],g)]
            if "infrastructure" in v:
                card.append(("[Места и планировка]" if ru else "[Places and layout]")+f"(../layout.html#{i})")
            if "setting" in v:
                card.append("[Интерьер и экстерьер](../settings.md)" if ru else
                            "[Interior and exterior](../settings.md)")
            index.append(f'- [{v["name"]}]({g}/{i}.md) · {i}')
            if g == "zones":
                if "contents" in v:
                    card.extend(content_card(w,v,ru))
                for rel in ("sites","places"):
                    obj = w["sites"][v["site"]]
                    if rel=="places":
                        obj=w["places"][obj["place"]]
                    card.extend(["## "+tr(rel),fields(obj,obj,rel)])
                for rel in ("routes","links"):
                    card.append("## "+tr(rel))
                    for key,r in w[rel].items():
                        if (i if rel=="routes" else v["site"]) in (r["src"],r["dst"]):
                            card.extend([f'### [{r["name"]}](../{rel}/{key}.md)', fields(r,r,rel)])
            files[f"{g}/{i}.md"] = "\n\n".join(card)+"\n"
    for g,title in (("objects","Объекты"),("quests","Задания")):
        if g in w:
            index.append("## "+(title if ru else g.capitalize()))
        for i,o in w.get(g,{}).items():
            index.append(f'- [{o["name"]}]({g}/{i}.md) · {i}')
            files[f"{g}/{i}.md"] = record_card(w,g,i,o,ru)
    files["world.md"] = "\n\n".join(index)+"\n"
    return files


def content_card(w,z,ru):
    r=z["review"]
    lines=["## Наполнение" if ru else "## Contents", r["improve"]]
    for k,label in BUCKETS.items():
        g="quests" if k=="quests" else "objects"
        ids=z["contents"][k]
        state=("Утверждено" if ru else "Approved") if k in r["approved"] else ("Черновик" if ru else "Draft")
        if not ids:
            state=r["empty"].get(k,"К рассмотрению" if ru else "Open")
        refs=", ".join(f'[{w[g][i]["name"]}](../{g}/{i}.md)' for i in ids) or "[]"
        lines.append(f'- **{label if ru else k.replace("_"," ")}** · {refs} · {state}')
    return lines


def record_card(w,g,i,o,ru):
    def ref(group,key):
        return f'[{w[group][key]["name"]}](../{group}/{key}.md)'
    names={"zone":"Зона","kind":"Тип","event":"История","anchor":"Узел","spot":"Место","xyz":"XYZ",
           "stand":"Подход","mount":"Крепление","accuracy":"Точность","hint":"Подсказка","action":"Действие",
           "needs":"Нужны","blocks":"Блокируют","after":"После объектов","trigger":"Действие графа",
           "opens":"Разрешает","closes":"Закрывает","passage":"Переход","reward":"Награда","effect":"Последствие",
           "repeat":"Повтор","why":"Обоснование","source":"Источник","improve":"Что улучшить","stages":"Этапы"}
    groups={"zone":"zones","event":"events","needs":"flags","blocks":"flags","after":"objects",
            "trigger":"routes","opens":"routes","closes":"routes","passage":"routes"}
    lines=[f'# {o["name"]}',f'[{w["title"]}](../world.md) · {g}.{i}']
    for k,v in o.items():
        if k=="name":
            continue
        label=names[k] if ru else k.capitalize()
        if k=="stages":
            lines.append("## "+label)
            for n,s in enumerate(v,1):
                lines.append(f'{n}. {ref("objects",s["object"])} · {s["task"]} → {s["result"]}')
            continue
        if k in groups and v:
            v=", ".join(ref(groups[k],key) for key in (v if isinstance(v,list) else [v]))
        elif k=="kind" and ru:
            v=BUCKETS[v]
        elif v is None:
            v="—"
        lines.append(f"- **{label}** · {v}")
    return "\n\n".join(lines)+"\n"
