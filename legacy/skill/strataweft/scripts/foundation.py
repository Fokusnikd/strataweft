"""Story facts and author-facing suggestions, separate from approved choices."""
import re
from inheritance import need, ident
from registry import digest
import library_data as data
import patterns

SITE_TEXT = ("name", "eraName", "community", "purpose", "approach")
IMPACTS = {
    "era": "Конструкция, материалы, освещение и оборудование",
    "culture": "Заказчик, двор и обстановка", "belief":"Обряды, символы и пороги",
    "myth":"След предания и ориентир", "land":"Поверхность, подходы и перепады высот",
    "event":"Сохранность, препятствия и управление ими", "place":"Постройки, комнаты и проходы",
    "access":"Пропуск, вход и обход", "truth":"Подтверждённая история", "movement":"Условия пути",
    "goal":"Цель у последнего ориентира"
}
ROLES = {
    "academy":"witness", "observatory":"stars", "archive":"witness", "tombs":"ancestors",
    "shrine":"procession", "coast":"water", "forest":"grove", "forge":"work", "market":"hospitality",
    "assembly":"secular", "hydraulic":"water", "workshop":"work", "river":"water"
}


def address(value):
    """The same template can occupy several zones and several sites can share a builder."""
    place,sep,alias = value.partition("@")
    name=place.partition(".")[2]
    if sep:
        need(ident(alias), "invalid zone ID "+alias)
    return name, alias if sep else name


def base_key(key):
    return key.partition("@")[0]


def explicit(story):
    """Recognise unambiguous declarations. A historical allusion is only a candidate."""
    text=story.casefold().replace("ё","е")
    facts={}
    if re.search(r"без (?:какой-либо )?религи|религии нет|никак\w* религи|нет религи|no religion|without religion|no faith",text):
        facts["belief"]=["none"]
    elif re.search(r"светское общество|светский уклад|secular society",text):
        facts["belief"]=["belief.secular"]
    mode=access_facts(text)
    if len(mode)==1:
        facts["access"]=mode
    named={
        "era.enlightenment":r"\bэпох\w* просвещения\b|\bage of enlightenment\b|\bduring the enlightenment\b",
        "era.medieval":r"\b(?:в средневековье|средневеков\w+ эпох\w*|in the middle ages|medieval era)\b",
        "era.renaissance":r"\bэпох\w* возрождения\b|\bduring the renaissance\b",
        "era.technological":r"\b(?:век систем|технологическ\w+ эпох\w*|systems age|technological era)\b",
        "era.deepspace":r"\b(?:орбитальн\w+ эпох\w*|orbital age)\b",
        "era.mills":r"\b(?:эпох\w* индустриализации|индустриальная эпоха|industrial age)\b"
    }
    matches=[k for k,v in named.items() if re.search(v,text)]
    if len(matches)==1 and not re.search(r"\b(?:до|после|посреди руин|before|after|ruins of)\s+(?:the\s+)?(?:эпох\w*|средневеков\w*|industrial|age of|renaissance|middle ages)",text):
        facts["era"]=matches
    for k,phrase in {"truth":"истина|на самом деле|truth", "goal":"цель игрока|цель героя|player goal",
                     "movement":"перемещение|передвижение|movement"}.items():
        m=re.search(r"(?:^|[.!?\n]\s*)(?:"+phrase+r")\s*[:—]\s*([^.!?\n]+)",story,re.I)
        if m and m[1].strip():
            facts[k]=[m[1].strip()]
    return facts


def access_facts(text):
    modes=[]
    if re.search(r"без пропуск|свободный доступ|открыт[оаы]? для всех|open to all|no pass required",text,re.I):
        modes.append("shared")
    if re.search(r"по пропуск|закрытое крыло|restricted wing|permit required",text,re.I):
        modes.append("guarded")
    return modes


def suggest_beliefs(place_ids):
    seen=set()
    for place in place_ids:
        for family in patterns.PLACES[place].families:
            key="belief."+ROLES.get(family,"")
            if key!="belief." and key not in seen:
                seen.add(key)
                yield key,place


def drafts(state, choices):
    """A gap produces a small editable proposal, never an implicit global profile."""
    ru=state["language"]=="ru"
    offered={}
    for group,values,en,local in (
        ("era",{"lighting":"daylight"},"An unnamed age","Эпоха без названия"),
        ("culture",{"display":"mark"},"The local community","Местная община"),
        ("myth",{"symbol":"none"},"Unrecorded testimony","Неизвестное предание"),
        ("land",{"streetWidth":3},"Unsurveyed land","Неисследованная местность")
    ):
        if group in state["answers"] or choices[group]:
            continue
        key=group+".local_"+digest([state["story"],group])[:10]
        if key in state["rejected"] or key in state["local"]:
            continue
        offered[key]=dict(label=en+" / "+local,values=values,cues=[],tags=[],suggest=[],sources=[],
             trace={"era":"Daylight reaches the work floor / Рабочая площадка освещена дневным светом",
                    "culture":"The community marks its thresholds / Община отмечает свои пороги знаком",
                    "myth":"An absent emblem leaves a gap / На месте знака остаётся пробел",
                    "land":"Provisional streets measure three hero heights / Черновая ширина улиц равна трём ростам героя"}[group])
    if not offered:
        return {}
    return dict(definitions=offered,story=state["story"],note=(
        "Совпадения не нашлись. Это изменяемые допущения только для данного мира. Уточните название и свойство." if ru
        else "No match. Review the name and property of these editable world-only assumptions."))


def connections(sites,ru):
    names=list(sites)
    links=[]
    for i,target in enumerate(names[1:]):
        z=sites[target]
        links.append(dict(id="path"+str(i+1),src=names[i],dst=target,name=z["name"],kind="path",both=True,
                          why=z.get("approach") or z["why"],cue=z["survives"]))
    if len(names)>2:
        z=sites[names[0]]
        links.append(dict(id="returnpath",src=names[-1],dst=names[0],kind="path",both=True,
                          name="Второй подход" if ru else "Second approach",cue=z["name"],
                          why="Вернуться к первому ориентиру" if ru else "Return to the first landmark"))
    return links
