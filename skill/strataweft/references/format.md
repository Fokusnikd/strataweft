# Strataweft 1 · Data contract / Формат данных

**1.4 · Object graph / Объектная модель.** [Scene contract, inheritance and registries / Профили, наследование и реестры](scene.md). A complete v1 world plus optional `scene-profile.json` produces an independent `scene.json`. The v1 schema stays unchanged. Исходный мир сохраняется. Проверяйте принятый результат через `scene DIR --check`, новые предложения через `scene DIR --diff`.

**1.3 · Places and room diagrams / Инфраструктура и планировка.** [Planning contract, recipes and examples / Структура, приёмы и примеры](planning.md). Optional `planning.profiles` → `zones.ID.infrastructure`. The editable `planning.plans.ID` is shared by traversal checks and layout.html. Для мира без этого блока миграция не требуется. Внешние стыки можно фиксировать отдельно от приблизительных размеров помещений.

**1.2 · Optional material culture / Облик мест.** [Heritage input, interior, exterior, examples and validation / Формат, примеры и проверки](heritage.md). Author editable profiles in `heritage`. Derive `zones.ID.setting` or an unzoned `sites.ID.setting` with `dress DIR`. A v1 world without these fields remains valid. Для отдельной работы до карт достаточно названия места и языка. Полный формат ниже относится к проверке игрового мира.

Python 3.10+, standard library. Run from the skill root, replace DIR with the chosen world directory. / Python 3.10+, стандартная библиотека. Запускайте из папки навыка, заменив DIR на каталог мира.

```text
python scripts/world.py init DIR --title "Соль" --lang ru
python scripts/world.py resume DIR
python scripts/world.py find site.
python scripts/world.py impact DIR events.crack
python scripts/world.py validate DIR
python scripts/world.py build DIR
python scripts/world.py impact DIR --since DIR/atlas/HASH/snapshot.json
```

**Draft.** Edit only DIR/world.json (UTF-8). Keep empty groups in drafts. Use resume while incomplete, validate for final checks. Put only accepted facts in the entity tables. Keep proposed alternatives in open. For a worked example use `demo NEW_DIR tide` instead of init. Also available: echo, postal. Both init and demo refuse replacement.
**Черновик.** Меняйте только DIR/world.json в UTF-8. Сохраняйте пустые разделы. Для незавершённого мира применяйте resume, для полной проверки validate. В сущности заносите принятые факты, предложения оставляйте в open. Вместо init можно запустить `demo NEW_DIR tide`, также доступны echo и postal. Существующий источник защищён от замены.

**Root / Корень**

- version = 1, language = ru | en. All narrative fields are nonempty local-language strings. / Тексты на языке мира, непустые.
- title, premise, myth, laws, movement, next — title, premise, creation belief, rules, traversal budget, next action / название, замысел, миф, законы, возможности передвижения, следующий шаг.
- decisions, open — string lists of decisions and pending questions / списки решений и вопросов.
- start, goal — zone IDs. required — list of zone IDs visited in any order in **one** run. initial — flag IDs active before entering start. / Старт, цель, список обязательных зон одного прохождения и список начальных флагов.

Each group below is a JSON object keyed by stable ASCII IDs matching `[a-z][a-z0-9_-]{0,63}`. Avoid reserved Windows filenames. Every entry needs name plus the listed fields. ? means optional. [] means a list of IDs. Unknown keys fail. Numeric fields are integers within ±1,000,000,000.
Каждая группа ниже — объект JSON со стабильными идентификаторами по указанному шаблону. Исключите зарезервированные имена Windows. В каждой записи обязательны name и указанные поля. ? означает необязательное поле, [] — список идентификаторов. Неизвестные ключи запрещены. Числа целые в пределах ±1 000 000 000.

| Group | Fields besides name / Поля кроме name | Meaning / Смысл |
|---|---|---|
| eras | start, end | inclusive years / годы включительно |
| cultures | start, end, motive | active interval and motive / годы существования и мотив |
| places | x, y, terrain | relative east and south, terrain / восток и юг по возрастанию, рельеф |
| events | year, cause, effects, actors?[], after?[] | actors are cultures, after references strictly earlier events / культуры и строго более ранние события |
| sites | place, era, year, use, trace, events?[], builder? | snapshot, causal events up to year, optional culture responsible at that date / состояние, причины к этой дате, действовавшая тогда культура |
| flags | kind | key, skill, event, knowledge, etc. All Boolean / тип для человека, значение логическое |
| zones | site, state, z, purpose, layout, landmark, rest, secret, return_reason, gives?[] | site ID, state description, elevation, design notes, automatic flags / версия места, описание состояния, высота, заметки и автоматические флаги |
| routes | src, dst, kind, why, cue, both?, needs?[], blocks?[], sets?[], clears?[] | zone IDs, mode, rationale, hint, optional Boolean return and flag lists / зоны, тип, причина, подсказка, признак двусторонности и флаги |
| links | src, dst, kind, evidence | site IDs and non-traversable relation such as sight, culture or time / связь состояний по виду, культуре или времени, без прохода |

## Contents extension 1.1 / Наполнение 1.1

Version remains 1. Existing worlds without the extension validate as before. A populated world needs both registries and complete zone indexes. Coordinates in this extension allow finite decimals. Generated proposals remain draft until explicitly accepted. / Версия данных остаётся 1. Старые миры читаются без изменений. Для наполненного мира нужны оба словаря и полные индексы всех зон. Координаты здесь могут быть дробными. Предложения помечены draft до согласования.

```text
python scripts/world.py stock DIR
python scripts/world.py stock DIR --apply
python scripts/world.py stock DIR --slots slots.json --apply
python scripts/world.py impact DIR objects.beacon_trace
python scripts/world.py validate DIR
python scripts/world.py build DIR
```

**Source / Источник.** Use one stock command with --apply for the first write. Without --apply the command previews new records without writing. It validates a candidate before replacement and writes a content-addressed backup next to world.json. Existing objects and reviewed categories are never rewritten. If a proposed category is rejected, remove its objects and dependent references, move its name from review.open to review.empty with a reason and revalidate. A fully populated group is already closed to automatic additions. Use the source builder for compiled projects. / Для первой записи выберите один вариант --apply. Без него команда показывает новые записи в чате. Перед заменой проверяется кандидат и сохраняется резервная копия world.before-stock.*.json. Существующие объекты и принятые решения не перезаписываются. При отказе от целой категории удалите её объекты и ссылки на них, исключите категорию из review.open и запишите причину в review.empty. В непустую группу автоматика ничего не добавляет. Если мир собирается отдельно, изменяйте исходник проекта.

**Zone / Зона.** Each zones.ID.contents must have all 18 keys, even when the value is []. All but quests point to objects. A quest is indexed by every zone involved in its steps. / Все 18 ключей обязательны, даже при значении []. Кроме quests, все списки ссылаются на objects. Задание указывается во всех зонах его этапов.

```json
{
  "chests": [], "crates": [], "charms": [], "collectibles": [],
  "secret_walls": [], "secret_passages": [], "keys": [], "switches": [],
  "doors": [], "abilities": [], "encounters": [], "rest_points": [],
  "lore": [], "devices": [], "quest_points": [], "characters": [],
  "hazards": [], "quests": []
}
```

For every empty list choose one status. review.open is a list of unassigned category names. review.empty maps deliberately vacant categories to reasons. review.approved lists accepted populated categories. review.improve holds a concrete local test. An empty list is useful design information. / Каждый пустой список получает один статус. В review.open лежат имена пока свободных категорий. В review.empty — причины осознанного отсутствия. В review.approved — принятые заполненные категории. В review.improve — проверка на макете.

**objects.ID** · All listed fields required. / Все поля обязательны.

| Fields / Поля | Semantics / Значение |
|---|---|
| name, kind, zone | Label, category key, zone ID / название, ключ категории, ID зоны |
| anchor, spot, xyz, stand | Node ID, local description, object and approach XYZ triples / ID узла, место, две тройки координат объекта и героя |
| accuracy, mount | sketch or plan. floor, wall, anchor or port / предложение либо точка плана. На полу, в стене, на опорном узле или на входе |
| event, why, hint | Historical event ID or null, designer rationale, player-facing cue / событие либо null, обоснование, подсказка |
| action, needs, blocks, after | Interaction, required flags, forbidden flags, prior object IDs / действие, необходимые и запрещающие флаги, ID объектов, с которыми герой уже взаимодействовал |
| trigger, opens, closes | Self-loop route ID or null, routes helped or hindered by its effects / ID действия-петли либо null и зависимые пути. Оставшиеся условия пути сохраняются |
| passage | Actual route ID taken from this side or null / ID перехода с этой стороны либо null |
| reward, effect, repeat | Payoff, consequence, repeatable Boolean / результат для игрока, изменение, возможность повтора |
| source, improve | draft or author, a specific improvement / предложение либо запись автора, конкретное улучшение |

**quests.ID** · name, stages, why, reward, effect, source, improve. Each of at least two ordered stages has object (distinct object ID), task and result. A stage may use any object category. Quest points are a kind of mark, not the whole list of objectives. / Не менее двух последовательных этапов. Каждый хранит object (уникальный в задании ID точки), task и result. Этапом может быть объект любого типа.

**Positions / Координаты.** Without input slots, stock uses provisional offsets on the place grid and the zone's z. Project units may differ across axes. Never infer clearance from a sketch. Optional --slots accepts a JSON dictionary of ordered positions by zone, each used once. Match by mount, kinds and optional object ID. Unmatched points stay sketches. Supply slots on the first pass. A planned coordinate is a declaration, the generic CLI cannot inspect floor geometry. / Без файла мест stock даёт предварительное смещение в сетке места и высоту z зоны. Единицы осей могут различаться. Зазоры по эскизу не оценивают. Для --slots укажите доступные места в порядке предпочтения по зонам. Сопоставление идёт по способу размещения, типам и необязательному ID object. Точка используется один раз. Передавайте места при первом заполнении. Привязку к реальному полу проверяет проектный инструмент.

```json
{
  "beacon": [
    {"object":"beacon_trace","kinds":["lore"],"mount":"floor",
     "anchor":"lens","spot":"У линзы","xyz":[23.1,14,3],"stand":[23.9,14,3]}
  ]
}
```

**Checks / Проверка.** Validation checks required fields and reverse membership, references, marker conditions, direction, cyclic dependencies, trigger effects, reachability and a separate ordered witness for each chain leading to a winnable state. Dependencies are persistent observations. A trigger can bundle same-state local observations. Encode global or compulsory gates as flags on actual routes. A passage step must traverse that edge. Repeated visits are allowed. No inference of geometry, consumable counts, NPC schedules or 100% completion in one run. / Проверяются обязательные поля и обратные ссылки, направления, условия, циклы, последствия, достижимость и отдельное прохождение каждой цепочки с возможностью завершить игру. Зависимости означают сохранённые наблюдения. В одно действие можно включить местные проверки при тех же флагах. Общие и обязательные условия задавайте флагами маршрутов. Этап на проходе требует пройти по нему. Допустимы повторные визиты. Геометрия, количество расходуемых ключей, расписания персонажей и сбор всего за одно прохождение не доказываются.

After stock and build, open contents.html beside world.md to inspect the points locally. See [placement.md](placement.md) for the co-authoring pass. / После stock и build откройте contents.html рядом с world.md для просмотра точек. См. [правила доработки](placement.md).

**Route contract / Правила пути**

```json
{"name":"Raise the lift","src":"pit","dst":"pier","kind":"lift","why":"Steam turns the drum","cue":"Pipes hiss","needs":["steam"],"blocks":["flood"],"sets":["raised"]}
```

All needs must hold and no blocks may hold. Clear then set flags, then grant destination gives on every arrival including start. both defaults to false and mirrors guards and effects. Use two records for asymmetric shortcuts. Model alternate requirements with parallel edges, optional pickups as self-loops with sets, irreversible changes with a latched flag and blocks. Zone state is descriptive. Enforce its access on every entry route. Do not model consumable counts as permanent keys. Split finite counts into mutually exclusive flags if necessary. A victory occurs when standing at goal with all required visits. Earlier goal visits allow departure. Victory is terminal.

Нужны все needs и ни один blocks. Сначала снимаются clears, затем применяются sets, при каждом входе, включая старт, выдаются gives. both по умолчанию false, при true условия и эффекты одинаковы в обе стороны. Для разных направлений используйте две записи. Альтернативы задавайте параллельными путями, необязательные находки петлёй с sets, необратимое изменение флагом с blocks. Поле state описательное, доступ обеспечивают условия всех входов. Расходуемые предметы с конечным числом значений можно представить взаимоисключающими флагами. Победа наступает в goal после всех обязательных посещений и завершает поиск по этой ветви. Раньше можно уйти из goal.

**Analysis / Анализ**

Breadth-first enumeration of (zone, flags, required visits), then reverse reachability from all wins. A TRAP is reachable yet cannot reach any win. path shows a shortest winning trace. witness leads into a losing state. NO_FINISH means no winning run. UNREACHABLE optional zones and UNUSED edges are warnings. The explicit state space can grow exponentially. INCOMPLETE at 100000 states fails closed. Adjust --limit only with resources or analyze a smaller slice. Exit codes 0 success, 1 failed checks, 2 input/IO error.
Поиск в ширину по зоне, флагам и посещениям, затем обратный поиск от побед. TRAP — достижимая ловушка без пути к победе, witness — путь к ней, path — кратчайший вариант успеха. NO_FINISH означает отсутствие победы. UNREACHABLE для необязательных зон и UNUSED для путей дают предупреждения. Число состояний может расти экспоненциально. При 100000 состояниях INCOMPLETE прерывает проверку без подтверждения успеха. Настройте --limit с учётом ресурсов или выделите участок. Коды 0 успех, 1 ошибки проверки, 2 неверный ввод или ошибка файлов.

Build creates atlas/HASH/world.md, linked cards, SVGs, snapshot.json and report.json. Rebuilds preserve earlier versions. Route diagrams read down the Z labels, one column per route, dot at origin, arrow at destination, ring for self-loop. Positions show order, not distance. impact follows explicit reverse references (including an old snapshot with --since). Review prose, global rules and indirect gameplay consequences manually, then validate again.
Сборка создаёт atlas/HASH/world.md, карточки со ссылками, SVG, snapshot.json и report.json. Прежние версии сохраняются. На схеме высот каждому пути соответствует столбец, начало отмечено точкой, конец стрелкой, петля кольцом. Позиции показывают порядок без масштаба. impact собирает обратные зависимости по явным ссылкам, с --since также по старому снимку. Проверьте текст, общие правила и косвенные последствия вручную, затем снова запустите validate.
