"""Small bilingual library. A candidate fulfils one function, not a quota."""
from dataclasses import dataclass
import re
import unicodedata
import library_data as data


# Root fragments are matched at a word boundary, in priority order by field.
TYPES = {
    "forge": "forge smithy foundry furnace kiln кузн литейн плавил горн обжиг",
    "castle": "castle fortress bastion fortification дворец замок крепост бастион цитадел",
    "mine": "mine quarry excavation шахт рудник карьер копи каменолом",
    "shrine": "shrine temple sanctuary chapel cathedral храм святил святили собор часовн алтар скит церков молельн",
    "tombs": "crypt mausoleum tomb necropol graveyard sepulch funerary burial ossuary склеп гробниц некропол мавзолей кладбищ погребальн усыпальн катакомб",
    "archive": "archive library scriptorium архив библиотек скриптори книгохранил свитк",
    "market": "market bazaar kiosk exchange лавк базар рын торгов ярмарк киоск",
    "hospital": "hospital clinic infirmary hospice больниц госпитал лазарет лечебниц клиник",
    "observatory": "observatory planetarium telescope astronomy обсерватор планетари телескоп астроном",
    "reservoir": "reservoir sluice dam cistern aqueduct водохранилищ водозабор шлюз плотин акведук цистерн клапан",
    "colony": "colony settlement shelter village camp refuge colony посел убежищ деревн лагерь посёл укрыт общежит",
    "station": "station depot terminal dock harbour harbor post sorting пересад станци вокзал терминал почт порт причал док сортиров",
    "beacon": "beacon lighthouse signal маяк сигнальн светофор",
    "garden": "garden nursery orchard greenhouse сад питомник рощ теплиц оранжер",
}


TYPES["tombs"] += " погост churchyard"
data.extend(TYPES, {k:" ".join(v["cues"]) for k,v in data.read("templates")["families"].items()})


def infer(name, use):
    """Treat inferences as suggestions. Never infer beliefs from the locale's name."""
    for field in [name, use]:
        words = re.findall(r"[^\W\d_]+", unicodedata.normalize("NFC", field.casefold()))
        hits = [typ for typ, cues in TYPES.items()
                if any(word.startswith(tuple(cues.split())) for word in words)]
        if hits:
            return hits
    return ["other"]


@dataclass(frozen=True)
class Choice:
    code: str
    slot: str
    side: str
    role: str
    requires: tuple
    traits: tuple
    en: str
    ru: str

    def describe(self, lang):
        return (self.ru if lang == "ru" else self.en).split("|")


LIBRARY = {}


def option(code, slot, side, en, ru, *, needs="", traits="", role="function"):
    if code in LIBRARY or any(len(row.split("|")) != 4 for row in [en, ru]):
        raise ValueError(code)
    LIBRARY[code] = Choice(code, slot, side, role, tuple(needs.split()), tuple(traits.split()), en, ru)


def pair(typ, inside, inside_ru, outside, outside_ru):
    for side, en, ru in [("interior", inside, inside_ru), ("exterior", outside, outside_ru)]:
        key = typ + "_" + side
        option(key, key, side, en, ru)


# Specific versions precede fallbacks in the same slot. Order is deterministic.
option("urn_index", "tombs_interior", "interior",
       "Indexed urn vault|Beside the receiving counter|Names correspond to individual trays|A live drive can retrieve a sealed urn without handling the others.",
       "Механизированное хранилище урн|За стойкой приёма|Имена соответствуют лоткам с прахом|Работающий привод подаёт одну урну, сохраняя печати соседних ячеек.",
       needs="cremation automation power", traits="urn machine")
option("urn_cells", "tombs_interior", "interior",
       "Cinerary niches|In the dry inner wall|Small cavities mark individual remains|Sealed urns fit the local treatment of ashes.",
       "Ниши для урн|В сухой внутренней стене|Малые гнёзда разделяют прах разных людей|Урны с крышками соответствуют местному обряду хранения праха.",
       needs="cremation", traits="urn")
option("burial_slabs", "tombs_interior", "interior",
       "Full-length burial recesses|Along the wall away from the threshold|Long lids trace the scale of a body|The rite requires intact burials and leaves room for bearers.",
       "Погребальные ниши с плитами|Вдоль стены в глубине склепа|Длина крышек повторяет рост человека|Обряд требует сохранять тела, а у стены остаётся место для носильщиков.",
       needs="burial", traits="coffin")
option("spring_basin", "shrine_interior", "interior",
       "Ritual catch basin|At the point where water emerges|Moving water marks the centre of the rite|The congregation gathers around the spring itself.",
       "Обрядовая чаша|На выходе воды из породы|Живая струя отмечает центр обряда|Община собирается у самого источника.",
       needs="spring")
option("sealed_register", "archive_interior", "interior",
       "Sealed reading terminal|Under a hood at the custody desk|Only one copy can be read at a time|Power and controlled access make a shared reader possible.",
       "Закрытый терминал чтения|Под козырьком на столе хранителя|Сверять можно одну копию за раз|При наличии питания хранитель может выдавать текст на общем экране.",
       needs="power automation restricted", traits="machine")

pair("tombs",
     "Memorial register|On the sheltered side of the entrance|A repeated mark reserves a place for each name|The names can be honoured without assuming a burial rite.",
     "Ряд поминальных знаков|В защищённой от влаги нише за входом|Отдельная метка хранит память об одном человеке|Можно поминать умерших, пока способ погребения неизвестен.",
     "Recessed memorial threshold|At the approach to the resting place|The cut in the wall separates public space from remembrance|A sheltered pause gives mourners a place to gather.",
     "Углублённый поминальный порог|На подходе к месту памяти|Излом стены отделяет суету от обряда|Укрытая площадка позволяет собраться перед входом.")
pair("shrine",
     "Ritual ledge|On the wall facing the gathering|Polished edges preserve a repeated gesture|A common focus makes the rite legible without assuming an idol.",
     "Обрядовый уступ|Напротив места собрания|Гладкий край выдаёт многократно повторённый жест|Общая точка внимания передаёт обряд даже без изображения божества.",
     "Processional threshold|Where the approach widens|The threshold marks where a group pauses|The widened edge accommodates a shared rite.",
     "Порог для процессий|На расширении подхода|Изношенная кромка выдаёт место остановки|Перед общим обрядом здесь может собраться процессия.")
pair("forge",
     "Replaceable work bed|Beside the heat source|Scored surfaces preserve generations of repairs|The hottest work face wears first.",
     "Сменное рабочее ложе|Рядом с источником жара|Насечки отмечают несколько поколений ремонта|Поверхность у огня изнашивается первой.",
     "Heat outlet|Above the hot wall|A dark rim records the direction of the draught|The workshop must shed excess heat.",
     "Вывод жара|Над нагретой стеной|Потемнение выдаёт направление тяги|Мастерской необходимо отводить избыток тепла.")
pair("castle",
     "Custody bench|Beside the guarded entrance|A narrow inspection surface separates visitors and guards|Entry is negotiated before outsiders reach the household.",
     "Стол досмотра|У охраняемого входа|Узкая столешница разделяет пришедших и стражу|Посетителя принимают до допуска во двор.",
     "Overlooking parapet|Above the public approach|A changing silhouette marks the seat of control|The guards need to see arriving parties.",
     "Смотровой парапет|Над открытым подходом|Зубчатый край обозначает рубеж власти|Дозору нужно видеть прибывающих.")
pair("mine",
     "Numbered braces|Beside the first fractured face|Paired notches show which supports were replaced|Repair crews need a shared record of the weak seam.",
     "Меченые распорки|У первой трещины в породе|Парные зарубки отмечают заменённые опоры|Смены должны узнавать слабый участок выработки.",
     "Sorting ledge|At the mouth of the workings|Two grades of spoil are visibly distinct|Waste is separated before hauling.",
     "Полка разбора породы|У устья выработки|Две фракции отвала различимы по размеру|Пустую породу отделяют до перевозки.")
pair("archive",
     "Indexed copy shelves|Under the driest cover|Edge marks line up when records are complete|A keeper can see missing entries without undoing the bundles.",
     "Полки для сверки копий|Под самым сухим перекрытием|Метки на торцах складываются в линию|Хранитель замечает пропуск, сохраняя вязки закрытыми.",
     "Document handover recess|At the public boundary|Two worn edges show exchange across a barrier|A clerk can receive a copy while keeping the stores protected.",
     "Ниша передачи документов|На границе общедоступной части|Потёртости с двух сторон выдают обмен через преграду|Писец принимает копию, сохраняя хранилище закрытым.")
pair("market",
     "Comparison counter|At the point of exchange|Two worn halves frame the measure|Both parties need to inspect goods together.",
     "Прилавок для сверки|В месте обмена|Две затёртые половины обрамляют меру|Обе стороны должны одновременно видеть товар.",
     "Public standard|Where incoming loads gather|A common measure announces who guarantees trade|Disputes can be settled before unloading.",
     "Общая мера|В месте сбора грузов|Единый эталон показывает, кто поручился за торговлю|Спор можно разрешить до разгрузки.")
pair("hospital",
     "Divided supply shelf|Between care space and stores|Two distinct surfaces mark the cycle of use|Attendants need a visible distinction between fresh and used supplies.",
     "Разделённая полка припасов|Между местом ухода и запасами|Две полки показывают порядок работы|Служителям важно различать выданные и возвращённые вещи.",
     "Sheltered waiting ledge|At the approach to reception|A low continuous rest announces hospitality|Arrivals may need to wait before entering.",
     "Скамья под укрытием|На подходе к приёмной|Непрерывная низкая опора приглашает присесть|Прибывшим иногда приходится ждать помощи.")
pair("observatory",
     "Alignment bench|Along the reference sightline|A single groove records a chosen bearing|Successive observers need to repeat a measurement.",
     "Стол совмещения|Вдоль оси наблюдения|Один паз фиксирует выбранное направление|Разные наблюдатели должны повторить замер.",
     "Horizon frame|On the open edge|A cut in the frame singles out one distant feature|The reference must be visible against the sky.",
     "Рама горизонта|На открытой кромке|Прорезь выделяет дальний ориентир|Для сверки нужен чёткий силуэт на фоне неба.")
pair("reservoir",
     "Inspection ledge|Beside the water control|Mineral bands record past waterlines|The keeper must compare old and current levels.",
     "Уступ осмотра|У места регулировки потока|Полосы отложений хранят прежние уровни|Смотрителю нужно сверять старую и новую границу воды.",
     "Overflow lip|On the lower side of the basin|A polished spill line marks the limit|The retaining edge needs an outlet for excess water.",
     "Губа перелива|На низкой стороне бассейна|Блестящая полоса показывает предел наполнения|Избытку воды нужен отвод через удерживающую кромку.")
pair("colony",
     "Shared supply niches|Under the main cover|A row of equal compartments suggests collective use|Small portions can be divided close to shelter.",
     "Общие ниши припасов|Под основным укрытием|Ряд одинаковых отделений выдаёт совместный быт|Небольшие доли удобно распределять под крышей.",
     "Repair rack|Beside the inhabited edge|Patches of different ages document repeated reuse|A community keeps reusable parts within reach.",
     "Стойка для починки|У края обжитого участка|Заплаты разного возраста выдают повторное использование|Жители держат пригодные детали под рукой.")
pair("station",
     "Dispatch recesses|At the point of handover|Repeated marks separate destinations|Outgoing loads need an identifiable destination.",
     "Ячейки отправки|У места передачи|Разные метки разделяют направления|При отправке важно различать назначения грузов.",
     "Arrival marker|On the outward face|A repeated sign lets travellers recognise the stop|The station must be legible from its approach.",
     "Знак прибытия|На обращённой к дороге стороне|Повторяющийся знак выдаёт остановку|Узел нужно узнавать с подхода.")
pair("beacon",
     "Signal shutter|Before the emitting surface|A worn stop records the recurring signal|Keepers need to control what can be seen.",
     "Сигнальная заслонка|Перед излучающей поверхностью|Износ упора выдаёт привычный сигнал|Смотрителю приходится управлять видимостью света.",
     "Contrasting day mark|On the face visible from afar|A large interval between bands is legible at distance|The beacon must be identifiable when unlit.",
     "Дневная метка|На видимой издалека стороне|Крупный интервал между полосами читается на расстоянии|Ориентир должен узнаваться и без огня.")
pair("garden",
     "Propagation shelf|In the sheltered work area|Trays divided by age preserve the cycle of renewal|Young growth needs a separate protected space.",
     "Полка для рассады|В укрытой рабочей части|Лотки по возрасту показывают смену посадок|Молодой поросли требуется отдельное укрытие.",
     "Retaining border|Along the edge of cultivated soil|The line of repair separates tended ground from wild growth|A low border preserves the soil layer.",
     "Удерживающий бортик|По краю обработанной земли|Ремонтная кромка отделяет посадки от самосева|Низкое ограждение сохраняет почвенный слой.")
pair("other",
     "Traces of repeated use|At the main point of contact|The surface records recurring gestures|Check the original use before assigning specialised tools.",
     "Следы постоянного использования|В месте частого касания|Поверхность хранит повторяемый жест|До выбора специальных орудий нужно уточнить назначение места.",
     "Distinct material edge|At the change of terrain|The seam shows where work began|An edge can mark the site without inventing a building.",
     "Граница материалов|На смене рельефа|Стык показывает начало освоенного участка|Кромка может обозначить место даже без здания.")

option("cremator_auto", "ash_work", "interior",
       "Enclosed automated cremator|In the service recess|A separate intake distinguishes preparation from storage|The rite is performed here and the drive has power.",
       "Закрытая автоматическая печь|В служебном углублении|Отдельный приёмник отличает обработку от хранения|Обряд проходит на месте, а привод обеспечен питанием.",
       needs="tombs cremation onsite automation power", traits="machine furnace")
option("cremation_hearth", "ash_work", "interior",
       "Memorial hearth|Behind the preparation screen|A separate hearth marks the last rite|The site handles cremation as well as storage.",
       "Погребальный очаг|За ширмой подготовки|Отдельное огнище отмечает последний обряд|В этом месте сжигают останки и хранят прах.",
       needs="tombs cremation onsite", traits="furnace")

# Public memory, omissions and the patron's resources.
option("founder_statue", "display", "exterior",
       "Commissioned statue|At the public front|A larger figure claims a role in the founding story|Public patronage and permission to show figures support a costly monument.",
       "Заказная статуя|На парадной стороне|Крупная фигура заявляет о роли в основании места|Заказчик оплатил публичный памятник, а обряд допускает фигуры.",
       needs="lavish figures public", traits="figure statue", role="identity")
option("memory_frieze", "display", "exterior",
       "Shallow narrative relief|Across the public lintel|A sequence of worked panels presents the patron's account|A frieze can tell a story on an existing surface.",
       "Повествовательный барельеф|Вдоль парадной перемычки|Ряд сцен передаёт версию заказчика|Сюжет помещается на уже существующей поверхности.",
       needs="public figures", traits="figure relief", role="identity")
option("incised_border", "display", "exterior",
       "Incised border|Along the public threshold|Spacing identifies a community without portraits|A repeatable mark fits modest means and restrictions on images.",
       "Врезной орнамент|Вдоль открытого порога|Ритм отличает общину даже без портретов|Повторяемая метка доступна скромному заказчику и обходится без фигур.",
       needs="public", traits="pattern", role="identity")
option("absent_panel", "memory", "interior",
       "Empty mounting bed|On the most carefully finished wall|Old fixing holes interrupt the later finish|Recorded erasure can be seen without revealing the missing subject.",
       "Пустое ложе панели|На самой тщательно отделанной стене|Старые отверстия прерывают позднюю облицовку|След утраты виден, даже если предмет стёртого изображения неизвестен.",
       needs="erased", traits="repair", role="identity")
option("repair_seam", "memory", "interior",
       "Exposed repair joint|Where two construction campaigns meet|One joint separates two periods|A repair reveals an older surface below the finish.",
       "Открытый ремонтный шов|На стыке двух кладок|Один шов разделяет две эпохи|Вырез в облицовке открывает более раннюю поверхность.",
       needs="layered", traits="repair", role="identity")
option("votive_lights", "light", "interior",
       "Oil bowl recess|At hand height by the ritual focus|A dark crescent survives above the bowl|The rite leaves a visible trace even after the light is gone.",
       "Выемка для масляной чаши|На высоте руки у места обряда|Над чашей остаётся тёмный полумесяц|След ритуала виден и после угасания огня.",
       needs="votive oil", traits="flame", role="optional")
option("service_light", "light", "interior",
       "Status strip|Beside the service joint|One thin band identifies the maintained part|A working circuit can mark the accessible interface.",
       "Полоса индикации|Вдоль сервисного стыка|Тонкая линия выдаёт обслуживаемую часть|Сохранившаяся цепь может подсветить место доступа.",
       needs="power automation", traits="machine", role="optional")

for key, tag, en, ru in [
    ("entry_collar","underground","Joint around the mouth|On the visible lip|A narrow outline dates the entrance|The entrance is the surface a visitor can see.",
     "Обрамление устья|По видимой кромке|Узкая окантовка датирует вход|Эта часть подземного места видна с подхода."),
    ("snow_posts","snow","Raised winter marks|On the exposed edge|Bands rise above the drift line|A low marker would vanish under snow.",
     "Высокие зимние метки|На открытой кромке|Полосы поднимаются над наметённым снегом|Низкий знак скроется под сугробом."),
    ("salt_skin","coast","Sacrificial facing|On the seaward edge|Uneven replacement records repeated exposure|Spray wears the outer skin first.",
     "Сменная обшивка|Со стороны моря|Разный возраст вставок выдаёт постоянный ремонт|Брызги первыми разрушают наружные пластины."),
    ("water_marks","flood","Flood scale|Across the old waterline|Stains divide the surface into two bands|Repeated changes of water level leave a comparison mark.",
     "Шкала затопления|Поперёк прежнего уреза воды|Подтёки делят поверхность на две полосы|Для сравнения уровней используют оставшийся след воды."),
    ("dust_lip","arid","Dust lip|On the windward edge|A crescent of dust marks the prevailing wind|A raised seam keeps windblown grit away from the joint.",
     "Пылезащитный кант|На наветренной кромке|Серп пыли отмечает направление ветра|Выступ удерживает принесённую пыль у края шва."),
    ("drip_edge","rain","Drip edge|Along the exposed rim|A dark stripe shows the direction of runoff|The rim sheds water before it reaches the lower joint.",
     "Капельник|Вдоль открытого края|Тёмная полоса выдаёт сток|Выступ отводит дождевую воду от нижнего шва."),
]:
    option(key, "weather", "exterior", en, ru, needs=tag, role="optional")

for code, detail in data.read("templates")["details"].items():
    option(code, code, detail["side"], "|".join(detail["en"]), "|".join(detail["ru"]),
           needs=" ".join([detail["family"], *detail["requires"]]))
