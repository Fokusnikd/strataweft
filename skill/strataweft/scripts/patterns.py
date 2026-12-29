"""Original, bilingual design patterns. The text is a suggestion, never a fact about a world."""
from dataclasses import dataclass
import library_data as data


@dataclass(frozen=True)
class Place:
    key: str
    families: tuple
    cues: tuple
    requires: tuple
    traits: tuple
    form: str
    depth: str
    name: tuple
    reading: tuple
    survival: tuple


def pair(s):
    en, ru = s.split("/")
    return en.strip(), ru.strip()


def parse_places(rows):
    out = {}
    for line in rows.splitlines():
        if not line or line.startswith("#"):
            continue
        meta, label, reading, survival = line.split("|")
        key, families, cues, form, depth = meta.split()
        words = [s for s in cues.split(",") if s != "-"]
        if key in out:
            raise ValueError(key)
        out[key] = Place(key, tuple(families.split(",")),
            tuple(s for s in words if s[0] not in "+!"),
            tuple(s[1:] for s in words if s[0] == "+"),
            tuple(s[1:] for s in words if s[0] == "!"),
            form, depth, pair(label), pair(reading), pair(survival))
    return out


# + explicit capabilities, ! traits to check against prohibitions. Soft cues only break ties.
PLACES = parse_places("""
# Memory and authority
crypt tombs +burial,!burial,underground,layered cloister full|Burial vault / Усыпальница|Names on sealed slabs make the right to burial visible / Имена на плитах показывают, кого община удостоила погребения|A bearing vault carries the later street / Несущий свод держит позднюю улицу
ossuary tombs +bones,!bones,underground archive partial|Ossuary / Костница|Grouped niches mark a change from family to common rites / Общие ниши выдают смену семейного обряда общинным|Shelves cut into bedrock outlast wooden partitions / Полки вырублены в скале и пережили перегородки
urns tombs +cremation,!cremation,public gallery partial|Columbarium / Колумбарий|Successive rows show when communal burial expanded / Ряды урн показывают, когда обряд стал массовым|Recessed ceramic cells are shielded from weather / Ячейки из керамики утоплены в защищённую стену
pyre tombs +cremation,!cremation,!flame,automation works partial|Farewell furnace / Печь прощания|Separate return channels identify the families served / Раздельные лотки выдачи указывают на семейный обряд|Heat-resistant liners survive the shell / Жаростойкая футеровка пережила корпус
memorial tombs,shrine public,layered open trace|Wall of names / Стена имён|An erased name reveals who could rewrite memory / Вырубленное имя выдаёт право переписывать память|The names were cut into a retaining wall / Имена резали на подпорной стене
vigil tombs,shrine votive,oil cloister partial|House of vigil / Дом бдения|Hollows at hand height preserve a repeated gesture / Углубления на высоте руки сохраняют жест обряда|The threshold was replaced many times / Общину выдают многократные починки порога
sanctum shrine public,figures,layered cloister full|Processional sanctuary / Храм процессий|The oldest pier interrupts a younger ceremonial axis / Древняя опора разрывает более позднюю ось процессий|New patrons repaired the public face / Новые заказчики чинили торжественный фасад
pilgrim shrine,trail snow,votive open partial|Pilgrim ascent / Подъём паломников|Identical ties at each bend record a shared vow / Одинаковые узлы на поворотах говорят об общем обете|Steps are seats cut into the slope / Ступени вырублены в склоне
hermitage shrine snow,layered,votive tower full|Listening hermitage / Скит слушателей|Wind reaches the cells through tuned openings / Ветер проходит в кельи через настроенные отверстия|A protected rock shoulder breaks the storm / Выступ скалы принимает удар ветра
chapel shrine coast,public gallery partial|Tide chapel / Часовня прилива|Marks on a door reveal when worship had to stop / Отметки на двери показывают, когда прерывался обряд|A stone plinth lifts the chamber above spray / Помост поднят над солёными брызгами
council castle,assembly public,layered hall full|Council hall / Зал совета|Unequal entrances expose a hierarchy of speakers / Разные входы выдают иерархию выступавших|A massive dais doubles as a foundation / Массивное возвышение служит фундаментом
court castle,assembly flood,public open partial|Court of petitions / Двор прошений|Concentric seats separate petitioners from judges / Круги сидений отделяют просителей от судей|The court is carved into a terrace / Двор врезан в террасу
citadel castle ridge,layered tower full|Inner keep / Внутренняя цитадель|An inward gate shows whom the ruler feared / Запор со стороны города выдаёт страх правителя|The base is thicker than the lost upper floors / Основание толще утраченных этажей
roofs castle flood,ridge tower partial|Roof dispatch post / Посыльная башня|A line of platforms reveals a route above the water / Цепь площадок выдаёт путь поверх воды|High roofs escaped inundation / Высокие кровли остались выше воды
gatehouse castle,trail ridge,snow gallery partial|Gatehouse / Надвратная палата|A second door turns travellers toward a witness / Вторая дверь заставляла путника пройти мимо свидетеля|Two arches brace each other / Две арки распирают друг друга
# Work, exchange and habitation
kiosk market ticket gallery partial|Ticket window / Окно выдачи|A painted-out name reveals a change in who could pass / Закрашенное имя указывает на смену права прохода|The counter is part of a permanent gate / Стойка врезана в основание ворот
weigh market public,rain yard partial|Weighing arcade / Весовая аркада|A measure hangs where both parties could see it / Меру подвесили так, чтобы её видели обе стороны|The standard was protected as common property / Общий эталон берегли от переделок
granary market,colony rain,grain hall partial|Raised grain hall / Хлебный амбар|Raised sills reveal what the town feared losing / Высокие пороги показывают, какие запасы оберегали|Dry piers keep the floor off damp soil / Столбы отделяют настил от сырой земли
toll market,trail flood,bridge gallery partial|Toll span / Платная переправа|One narrow lane makes collection unavoidable / Узкий рукав делает сбор платы неизбежным|The customs arch braces the crossing / Арка заставы укрепляет переправу
grain_gate market grain,gate,rain gallery partial|Grain gate / Хлебная застава|Parallel wheel ruts end at one inspection slot / Колеи сходятся у одного окна досмотра|Heavy jambs resist the wear of carts / Массивные косяки выдержали удары телег
caravan market,station arid yard partial|Caravan court / Караванный двор|Straps end at a common unloading scale / Стропы сходятся у общих весов разгрузки|The deep shade wall is a windbreak / Толстая стена навеса прикрывает двор от ветра
assay market,forge +automation,!machine,public,power works full|Assay chamber / Палата сверки|Old and new measures share one inspection bench / Старые и новые меры сводятся к одному столу сверки|The reference beam stays in a sealed frame / Эталонное коромысло сохранилось в закрытой раме
kiln forge !flame,rain,layered works partial|Plate kiln / Горн пластин|A field of misfires reveals what the town rebuilt / Клейма брака выдают, что город отстраивал заново|Vitrified brick resists moisture / Спёкшийся кирпич плохо впитывает воду
smithy forge,market metal yard partial|Repair forge / Ремонтная кузница|Repeated templates distinguish repairs from new production / Шаблоны показывают, какие детали приходилось чинить|Stone anvil beds are part of the pavement / Гнёзда наковален составляют часть мостовой
assembly forge +automation,!machine,underground works full|Assembly nave / Сборочный неф|A suspended span reveals the scale of forgotten building / Подвешенный пролёт выдаёт масштаб утраченного строительства|Independent brakes held when power failed / Независимые тормоза удержали груз при отключении
quarry mine,cliff ridge,arid open trace|Abandoned quarry / Брошенная каменоломня|One unsplit block records a sudden halt / Нерасколотая глыба указывает на внезапную остановку|Negative cuts survive extraction / Следы выемки остались в скале
mine_cage mine underground,layered tower full|Mine shaft / Шахта подъёма|Repeated landing scars record exhausted seams / Следы площадок отмечают выработанные пласты|The lined shaft is shored by the ridge / Облицовку шахты подпирает горный массив
wash mine,reservoir flood,ore works partial|Washing benches / Промывочные лотки|Sediment divides waste from prized deposits / Осадок показывает, какую фракцию ценили|Channels cut into stone resist floods / Каменные русла пережили разлив
refuge colony underground,layered hall partial|First refuge / Первое убежище|Improvised partitions show settlement after a break / Временные перегородки выдают переселение после бедствия|Older load-bearing walls shelter the infill / Старые опоры прикрывают поздние вставки
camp colony,trail arid,expedition yard partial|Survey camp / Лагерь разведки|Sorted samples show why an expedition came / Отсортированные образцы выдают цель экспедиции|Deep sockets outlast removable awnings / Гнёзда креплений переживают съёмные навесы
hearth colony public,oil courtyard partial|Common hearth / Общий очаг|Different family marks converge at one table / Разные семейные метки сходятся на общем столе|A single pier supports successive roofs / Общая опора держала несколько смен кровли
tenement colony,market public,layered courtyard facade|Guild apartments / Цеховые дома|Shared entries record an old division of labour / Общие входы сохраняют старое деление по ремёслам|A continuous front shelters adjoining buildings / Непрерывный фасад защищает соседние дома
fieldhouse colony,garden rain,rural yard facade|Farming lodge / Полевой стан|Weather marks preserve the season of departure / Отметки погоды сохраняют сезон ухода|The shelter stands in the lee of a terrace / Стан укрыт от ветра террасой
ward hospital public,layered hall full|Recovery ward / Палата восстановления|Two paths separate carers and arrivals / Разделены пути служителей и прибывших|A thick sanitary floor seals earlier ground / Плотное санитарное основание запечатало старый пол
lazaret hospital,station coast,quarantine courtyard partial|Quarantine yard / Карантинный двор|A narrow exchange hatch kept groups apart / Передаточное окно разделяло две группы|The yard was isolated from later building / Двор оставался вне поздней застройки
care_cell hospital +automation,!machine,power works full|Restoration bay / Отсек восстановления|Human-scale recesses fit standard machine fittings / Выемки человеческого роста подходят под стандартные крепления|Inert shells sealed the treatment bay / Инертные оболочки изолировали отсек
# Records, signals, networks
post station mail gallery partial|Letter office / Почтовая палата|Renumbered slots preserve the former arrangement of addresses / Сменившиеся номера сохраняют прежний порядок адресов|The sorting frame was cheaper to reuse than replace / Готовую раму сортировки сберегли при перестройке
chart station,archive mail,chart archive partial|Chart loft / Чердак дорожных карт|Layered names distinguish an old address from a new one / Исправления позволяют отличить прежний адрес от нового|A dry upper store protected the records / Верхнее сухое помещение уберегло записи
choir garden,shrine music hall partial|Training rows / Ряды певчих|Intervals cut into the rails give the singers their cues / Насечки на перекладинах задают интервалы певчим|The rail follows the edge of a retaining step / Перекладина закреплена на кромке подпорной ступени
dock station dock,coast yard partial|Loading dock / Грузовой док|A stain marks the old height of a vessel / Полоса на стене отмечает прежнюю высоту судна|The dock wall retains the ground above / Борт дока поддерживает грунт над ним
drying station,forge +drying yard partial|Drying ledge / Сушильная площадка|Salt seams mark the reach of the spray / Швы соли отмечают предел брызг|High shelves escaped the rising water / Верхние полки уцелели над водой
soundpost beacon sound tower full|Listening tower / Слуховая башня|Wear on a bell records a signalling custom / Износ колокола выдаёт старый способ подачи сигнала|The tower protected a suspended instrument / Башня укрывала подвешенный инструмент
scriptorium archive,shrine public,oil,layered gallery full|Scriptorium / Скрипторий|Raking light exposes a change of hand / Боковой свет выдаёт смену почерка|Protected work surfaces face away from the weather / Рабочие плиты развёрнуты от непогоды
concordance archive snow,layered,votive archive full|Twin archive / Парное хранилище|Two opposed desks let a reader compare versions / Встречные пюпитры позволяют сравнить версии|A dry chamber shields parallel shelves / Сухая камера защищает оба ряда полок
unbuilt archive public,unfinished yard partial|Drafting court / Чертёжный двор|Half a vault exposes an unfinished reconstruction / Половина свода выдаёт незавершённую реконструкцию|The frame was reused as a measuring jig / Каркас использовали как шаблон для обмера
register archive,assembly public archive partial|Public register / Палата записей|A double counter sorts public and sealed copies / Две стойки разделяют открытые и закрытые списки|A stone case protects the register / Каменный короб защищает реестр
compute archive +automation,!machine,power,underground works full|Calculation core / Расчётное ядро|Separated halves mark a deliberately severed network / Разделённые половины отмечают намеренный разрыв сети|The buried shell isolated this part / Подземный кожух изолировал эту часть
receiver observatory,beacon +automation,!machine,snow,layered tower partial|Alignment frame / Рама наведения|Missing arcs let one sight an absent partner / Обрыв дуги задаёт направление к утраченной паре|The lower cradle is fixed in bedrock / Нижняя опора заделана в скалу
lab observatory +automation,!machine,power,underground works full|Calibration lab / Лаборатория калибровки|Repeated measuring sockets reveal a human-scale standard / Мерные гнёзда повторяют эталон человеческого роста|A sealed test rig survived the collapse / Закрытый стенд пережил обвал
orrery observatory ridge,public tower full|Sky chamber / Звёздная палата|A slit fixes the date of an old ceremony / Щель указывает на дату старого обряда|A masonry sight slit outlasts the instrument / Каменная визирная щель пережила прибор
lantern beacon coast,layered tower full|Signal lantern / Сигнальный фонарь|Blocked sectors reveal a change of safe approach / Закрытые сектора выдают смену безопасного подхода|A weighted shaft resists crosswinds / Утяжелённый ствол сопротивляется боковому ветру
watch beacon,trail ridge,snow tower partial|Watch terrace / Дозорная терраса|A sight notch aligns distant posts / Визирный вырез совмещает дальние посты|A rock lip protects the parapet / Выступ скалы прикрывает парапет
haven station coast,layered yard partial|Arrival pavilion / Приёмная пристань|Repurposed stones mark a second migration / Переложенные камни отмечают второе переселение|The breakwater carries the reused paving / Волнорез поддерживает вторичное мощение
slip station,forge +automation,!machine,coast works full|Construction slip / Сборочный стапель|A cradle without its hull marks a broken supply line / Колыбель без корпуса выдаёт обрыв поставок|The ramp rests on submerged piles / Стапель опирается на затопленные сваи
relay station +automation,!machine,power,coast gallery full|Transfer station / Пересадочная станция|Two docking rings indicate a paired destination / Два стыковочных кольца подразумевают ответную станцию|A closed local circuit retains alignment / Замкнутый местный контур сохранил соосность
postal station,trail snow,road gallery partial|Courier relay / Станция переписчиков|A chain of marks gives the direction of messages / Цепь меток указывает направление передачи писем|Stamped stone posts outlast timber shelters / Клеймёные столбы пережили деревянные укрытия
rail station +rail,!machine,public gallery partial|Rail concourse / Перрон|A bypass discloses who travelled without stopping / Обходной путь показывает, кто проезжал без остановки|A single stone platform remains level / Цельная платформа сохранила горизонт
# Water, landscapes, absences
gauge reservoir flood,measure gallery partial|Water gauge gallery / Галерея водомерных реек|Crossed high marks tell two stories of one bank / Пересекающиеся метки высоты хранят две истории одного берега|The bank was rebuilt around the measuring pier / Берег переложили вокруг мерной опоры
water_bell reservoir sound tower full|Tidal belfry / Приливная звонница|Signals tied the hours of the settlement to the water / Сигналы связывали часы поселения с водой|Bell fittings were anchored to a valve tower / Колокол крепили к опоре башни клапанов
sluice reservoir flood,gate works full|Intake gate / Водозабор|Staff marks show who controlled a waterline / Деления рейки показывают, кто управлял уровнем воды|The upstream wall takes the pressure / Передняя стенка выдерживает напор
wheel reservoir rain,layered works partial|Terrace mill / Террасная мельница|Branches above the trough reveal an old allocation / Разводка над желобом выдаёт порядок распределения|Stone sockets preserve the missing wheel span / Каменные гнёзда сохраняют размах утраченного колеса
cistern reservoir arid,layered hall partial|Hidden cistern / Скрытая цистерна|A disguised seam indicates a protected reserve / Замаскированный стык выдаёт тайный запас|Rock screens shade the vault / Свод затенён скальными экранами
aqueduct reservoir,trail rain,bridge gallery trace|Aqueduct / Акведук|A dry gradient leads to an abandoned district / Сухой уклон ведёт к заброшенному району|The piers still serve as a crossing / Опоры до сих пор служат переходом
orchard garden flood,rural open trace|Grafting terraces / Террасы прививок|Repeated root spacing reveals cultivation / Равный шаг корней выдаёт посадки|Stone planting rings remain after flooding / Каменные кольца посадок пережили затопление
grove garden,forest votive,rain open trace|Memorial grove / Роща памяти|A trunk has grown through older fittings / Ствол пророс сквозь старые крепления|A root mass binds the retaining slope / Корни удерживают откос
terrace garden,cliff ridge,rain open partial|Hanging beds / Висячие гряды|Retaining steps show where soil was brought in / Ступени показывают, куда завозили землю|Drain gaps prevent frost cracking / Просветы дренажа спасают камень от мороза
scar ruin,other arid,fracture open trace|Empty foundation ring / Пустое кольцо основания|An exact void is evidence of deliberate removal / Геометрически точная пустота выдаёт намеренное изъятие|The scar is part of the ground / Шрам остался в самом основании
ribs ruin,other arid,supports open trace|Field of piers / Поле опор|Spacing preserves the outline of a lost roof / Шаг опор сохраняет очертания утраченного покрытия|Fused footings cannot be dismantled / Спёкшиеся пяты невозможно разобрать
reef coast,trail coast,flood open trace|Drowned causeway / Затонувшая насыпь|Pairs of stones mark the earlier shore / Парные камни отмечают прежнюю кромку берега|Submerged masonry escaped reuse / Подводную кладку не разобрали
cavern cave,cliff underground,layered open partial|Resonant grotto / Звучащий грот|A cut lip makes the cave carry a signal / Подрезанный уступ превращает грот в передатчик звука|Wind cannot reach the back of the cave / Глубина грота защищена от ветра
pass trail,cliff snow,ridge open trace|Pass of markers / Перевал знаков|Sheltered sight posts trace a winter path / Защищённые вехи отмечают зимний путь|Rock grooves hold the posts against drift / Выемки в скале держат вехи под снегом
clearing forest,trail rain,layered open trace|Cleared boundary / Прорубленная граница|Trees of equal age conceal an earlier boundary / Одновозрастные деревья скрывают забытую границу|A drainage ditch persists beneath new growth / Под порослью сохраняется пограничная канава
basin marsh,trail flood,layered open partial|Seasonal boardwalk / Сезонный настил|Changing peg heights record the moving shore / Высота колышков сохраняет смещение берега|The bed preserves sunken posts / Донный ил удержал опоры
fissure cave,ruin underground,fracture open trace|Exposed seam / Открытый разлом|A split exposes a buried construction line / Расщелина обнажает скрытый строительный шов|The seam runs through bedrock / Шов рассекает толщу скалы
""")


def label(value, ru):
    return value[int(ru)]


def place_lines():
    for p in PLACES.values():
        tags = " ".join(p.families + p.cues + tuple("+"+s for s in p.requires))
        yield f"- place.{p.key} · {p.form} {p.depth} · {tags} · " + " · ".join(
            " / ".join(v) for v in (p.name, p.reading, p.survival))


# Typical width, depth and clear height in H, followed by the purpose of the space.
def spaces(rows):
    result = {}
    for line in rows.strip().splitlines():
        meta, name, rule = line.split("|")
        key, *dims = meta.split()
        result[key] = (tuple(map(float, dims)), pair(name), pair(rule))
    return result


ROOMS = spaces("""
vestibule 6 5 3|Vestibule / Притвор|Frame the first landmark from shelter / Покажите первый ориентир из укрытия
threshold 5 4 3|Threshold / Порог|Register the change of era at the joint / На стыке покажите смену эпохи
niche 5 5 2.5|Awakening niche / Ниша пробуждения|Leave a clear view at standing height / Сохраните просвет на высоте глаз
aisle 5 9 3|Side aisle / Боковой неф|Let the outer wall guide the return / Пусть наружная стена ведёт обратно
gallery 14 5 3|Gallery / Галерея|Repeat a clue with one variation / Повторите подсказку с одним отличием
arcade 14 6 4|Arcade / Аркада|Keep a measure of the far end in view / Дайте увидеть дальний конец
court 13 11 5|Courtyard / Внутренний двор|Give each exit a different skyline / Дайте выходам разные силуэты
nave 12 13 6|Nave / Неф|Locate the cross axis by the light / Выделите поперечную ось светом
votive 10 8 3|Votive hall / Зал приношений|Position offerings along the approach / Расположите приношения по пути подхода
vault 10 9 3|Vault / Сводчатая палата|Show who could enter from the threshold / Покажите с порога, кому был доступен вход
cist 6 6 2.5|Burial bay / Погребальная ячейка|Preserve the pattern of sealed covers / Сохраните ритм закрытых плит
ledge 8 4 3|Gallery ledge / Уступ галереи|Reveal the earlier path below / Откройте вид на прежний путь снизу
landing 7 6 3|Landing / Лестничная площадка|Provide space to turn and inspect both directions / Оставьте место для поворота и осмотра
stairhall 10 8 4|Stair hall / Лестничный зал|Align the top step to a known silhouette / Совместите верхнюю ступень со знакомым силуэтом
well 10 10 6|Light well / Колодец света|Mark the vertical axis on each floor / Отметьте общую ось на всех ярусах
underpass 8 5 2.5|Underpass / Подсводный проход|Reveal a support before its load / Сначала покажите опору, затем её нагрузку
recess 4 4 2.5|Wall recess / Пристенная ниша|Place a trace within reach of an observer / Оставьте след в пределах досягаемости
pocket 3 3 2|Cache / Тайник|Put the reward behind the actual seam / Поместите находку за самим швом
inspection 7 6 3|Inspection bay / Смотровой карман|Expose a mechanism from its service side / Покажите механизм со стороны обслуживания
reading 10 8 3|Reading room / Читальня|Create a direct sightline between two accounts / Позвольте сопоставить два свидетельства
stack 8 9 3|Repository / Хранилище|Leave a visible gap where a record was removed / Оставьте пробел на месте изъятого документа
records 6 5 3|Registry / Палата имён|A traceable index leads to its subject / Дайте проследить запись до её предмета
hall 14 11 5|Great hall / Большой зал|Show use through worn paths across the floor / Покажите назначение стёртыми дорожками
stage 9 6 4|Speaking platform / Помост|Let the audience face one clear mark / Покажите, на что смотрели слушатели
counter 8 6 3|Weigh station / Весовая|Keep the standard visible from either side / Эталон должен быть виден с обеих сторон
porch 7 5 3|Sheltered entrance / Крыльцо|Offer a safe survey point / Оставьте место для спокойного осмотра
bay 12 10 5|Workshop bay / Пролёт мастерской|Make the missing workpiece readable in silhouette / Передайте форму утраченной детали силуэтом
rack 8 6 3|Template store / Кладовая шаблонов|Link a negative mould to its product / Свяжите отпечаток формы с изделием
control 8 6 3|Control booth / Пост управления|Expose the affected route before the control / До механизма покажите путь, который он изменяет
channel 12 5 3|Spill channel / Водосброс|Show the high-water mark before draining / Покажите ватерлинию до спуска воды
shaft 8 8 6|Shaft head / Оголовок шахты|Make the lower landing recognizable / Дайте опознать нижнюю площадку
lookout 8 7 4|Lookout / Дозорная площадка|Align distant geometry with a local frame / Совместите дальний силуэт с ближней рамой
terrace 14 9 5|Terrace / Терраса|Separate descent from the visible horizon / Отделите спуск от линии горизонта
clearing 13 11 5|Clearing / Прогалина|Break the edge once to suggest an exit / Прервите границу в одном месте у выхода
shelter 7 5 3|Shelter / Укрытие|Show a sheltered return at the exposed edge / Дайте увидеть укрытие с открытого края
outcrop 9 5 4|Rock shelf / Полка скалы|Expose a buried layer in section / Покажите срез скрытого слоя
junction 8 7 3|Junction / Развилка|Make each branch identifiable on return / Различайте ветви и при обратном движении
gate 7 5 4|Gate / Ворота|Let the player glimpse the far side / Позвольте увидеть дальнюю сторону
bell 8 7 4|Resonance chamber / Зал отклика|Let a returning sound locate an opening / Укажите проём отражённым звуком
""")

# Nominal width in H. A pattern states an affordance, it cannot grant a power.
LINKS = spaces("""
passage 2.4|Passage / Проход|Lead with a visible point of interest / Покажите цель в глубине
door 1.8|Door / Дверь|Reveal the latch side / Покажите сторону запора
corridor 2.4|Corridor / Коридор|Repeat a cue after the bend / Повторите ориентир за поворотом
arcade 3.2|Colonnade / Колоннада|Keep two distant ends distinguishable / Различайте оба конца
bridge 2.8|Bridge / Мост|Check the return view from its deck / Проверьте обратный вид с настила
stairs 2.4|Stairs / Лестница|Check landings in both directions / Проверьте площадки с обеих сторон
ramp 3|Ramp / Пандус|Reserve a continuous climb / Сохраните непрерывный подъём
spiral 2.2|Turning stair / Поворотная лестница|Return to a known bearing at the top / Верните прежнее направление наверху
lift 2.6|Lift / Подъёмник|Make both stops recognizable / Сделайте обе остановки узнаваемыми
drop 2.8|One-way drop / Спуск в один конец|Preview a safe landing and prove escape / Покажите место приземления и проверьте выход
crawl 1.4|Service crawl / Лаз|Indicate clearance at entry / Обозначьте просвет на входе
threshold 2|Layer seam / Стык эпох|Carry a joint from floor to wall / Продолжите шов с пола на стену
seam 1.4|Hidden panel / Тайная панель|Teach the seam before the reward / Покажите признак шва до награды
return 2|Far-side shortcut / Сокращение с дальней стороны|Prove the return removes a repeated detour / Убедитесь, что обратный путь стал короче
lock 2|Lock and key / Запор и ключ|Expose the obstacle before the enabling branch / Покажите преграду до ветви с ключом
sluice 2.5|Drained passage / Осушённый проход|Test escape before and after draining / Проверьте выход до и после осушения
jump 2|Jump gap / Разрыв|Reserve approach and recovery space / Оставьте место для разгона и приземления
dash 2|Dash window / Окно рывка|Show the target edge before commitment / Покажите целевой край до рывка
combo 2|Skill sequence / Цепочка движений|Preserve order and repetition on an optional route / Сохраните порядок и повторы в необязательной ветви
portal 2|Paired station / Парная станция|Use a matching trace at both ends / Повторите признак на обоих концах
""")

# Room programmes, in walking order, with a comparative spur (last). Not a quota.
PROGRAMS = {
    "cloister": "vestibule aisle votive vault recess",
    "archive": "threshold reading stack records inspection",
    "gallery": "threshold gallery junction gate recess",
    "open": "outcrop clearing terrace lookout shelter",
    "hall": "porch hall stage gate inspection",
    "yard": "gate court counter arcade shelter",
    "works": "threshold bay inspection control rack",
    "tower": "vestibule stairhall landing lookout ledge",
    "courtyard": "porch court gallery hall shelter",
}


def lines():
    yield from place_lines()
    for prefix, rows in (("room", ROOMS), ("link", LINKS)):
        for k, (dims,name,rule) in rows.items():
            yield f"- {prefix}.{k} · {' / '.join(name)} · {' × '.join(map(str,dims))} H · {' / '.join(rule)}"


# Tiebreakers drawn from the attested use and subtype, not from present props or
# neighbouring lore. They can never satisfy an explicit ritual/technology requirement.
SUBJECTS = {
    "post":"letter письм почтов",
    "chart":"chart plan карт атлас",
    "kiosk":"kiosk ticket киоск билет",
    "dock":"dock док причал",
    "drying":"drying сушильн",
    "choir":"choir singer певч хор",
    "soundpost":"chime звон",
    "gauge":"gauge мер водомер",
    "water_bell":"bell колокол",
    "sluice":"sluice затвор клапан",
    "lantern":"beacon lighthouse маяк",
    "caravan":"caravan караван носильщ",
    "crypt":"crypt vault burial усыпальн склеп",
    "sanctum":"cathedral temple храм собор святил",
    "pilgrim":"pilgrim pilgrimage паломнич паломник",
    "hermitage":"hermitage скит",
    "scriptorium":"scriptorium copying скриптор",
    "concordance":"manuscript сверки рукопис",
    "unbuilt":"draft blueprint rebuild проектн восстановлен",
    "grain_gate":"inspection учет учёт учитыват",
    "granary":"granary амбар",
    "weigh":"рыно обмен market",
    "assay":"assay сортировк взвешив",
    "toll":"toll пошлин переправ",
    "wheel":"mill мельниц",
    "court":"petition суд слушани",
    "roofs":"roof курьер гонцов посыльн чердак",
    "slip":"slip hull barge стапел барж",
    "relay":"transfer пересад перебрасыв",
    "ribs":"piers опор охлаждающ",
    "scar":"rim остеклованн главн",
    "lab":"laboratory лаборатор калибров",
    "receiver":"alignment рам сверят",
    "camp":"expedition лагерь осадн",
    "postal":"copies копи доставля",
    "grove":"grove рощ",
    "orchard":"orchard прививо плодов",
}


def _register():
    t = data.read("templates")
    data.extend(ROOMS, {k: (tuple(v["size"]), pair(v["name"]), pair(v["cue"])) for k,v in t["rooms"].items()})
    data.extend(LINKS, {k: ((v["width"],), pair(v["name"]), pair(v["cue"])) for k,v in t["links"].items()})
    data.extend(PROGRAMS, {k: " ".join(v["rooms"]) for k,v in t["programs"].items()})
    for k,v in t["places"].items():
        tags = v["tags"]
        row = Place(k, tuple(v["families"]), tuple(s for s in tags if s[0] not in "+!"),
                    tuple(s[1:] for s in tags if s[0] == "+"), tuple(s[1:] for s in tags if s[0] == "!"),
                    v["form"], v["depth"], pair(v["name"]), pair(v["reading"]), pair(v["survival"]))
        data.extend(PLACES, {k:row})
        data.extend(SUBJECTS, {k:" ".join(v["subjects"])})


_register()
PROGRAM_LINKS = {k:v["links"] for k,v in data.read("templates")["programs"].items()}
