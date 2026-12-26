# Strataweft 1 · Data contract / Формат данных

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
