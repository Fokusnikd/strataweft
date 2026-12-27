# Story-bearing places and layouts · Места и планировки

Use the CLI from the skill directory. Work on editable world.json files. If the project's source lives elsewhere, run its compiler instead of writing to a generated file.

Запускайте команды из папки навыка. В редактируемом мире источник — world.json. Для проекта со своим сборщиком меняйте исходники этого проекта.

## Two examples · Два примера

```sh
python scripts/world.py demo my-post postal
python scripts/world.py stock my-post --apply
python scripts/world.py plan my-post --profile assets/planning/en.json --zone office --alternatives
python scripts/world.py plan my-post --profile assets/planning/en.json --zone office --apply
python scripts/world.py validate my-post
python scripts/world.py build my-post

python scripts/world.py demo my-cape tide
python scripts/world.py stock my-cape --apply
python scripts/world.py plan my-cape --profile assets/planning/ru.json --zone beacon --apply
python scripts/world.py validate my-cape
python scripts/world.py build my-cape
```

Open layout.html next to the reported world.md. The examples use [postal](../assets/planning/en.json) and [tide](../assets/planning/ru.json). The office compares two addresses. The beacon has a public approach, a higher landing and a lookout. On a new world, enter its [heritage](heritage.md) and preview `dress` first. Only an explicit `--apply` changes the source and creates a backup when the content differs.

Откройте layout.html рядом с полученным world.md. В примере почты можно сравнить два адреса, у маяка есть вход, верхняя площадка и точка обзора. Для нового мира сначала опишите [эпоху и культуру](heritage.md) и проверьте `dress`. В режиме просмотра записи нет. При изменении данных с `--apply` создаётся резервная копия.

## One recommendation · Один вариант

1. Identify who could afford a lasting structure, what it once did, what survived and what the player can infer. Keep only strong evidence. A retaining scar can carry more history than a full settlement. An older crypt under a younger market is plausible. Check the order of construction before moving it.
2. Use `plan DIR` for all zone selections. Add `--zone ID` for one playable sketch. Use `--alternatives` to inspect other compatible patterns and matching cues. Avoid everyday service inventories. Two sites in one zone need distinct reasons.
3. Keep the public way readable with ordinary movement. Reveal a constraint, provide an opportunity to learn it, then a shorter return or a meaningful new view. Choose only what the site supports. Separate a view from an accessible connection.
4. Use the room diagram as a starting point. Replace generic names, adjust the scale to the movement model, compare the way in and out and recheck old routes. Ask about changes to canon or boundary points. Keep a single recommended solution.

1. Кто оплатил долговечную форму, зачем она служила, почему сохранилась и что по ней поймёт игрок? Порой достаточно следа фундамента. Усыпальница под более поздним рынком объясняется датами. Не переносите её автоматически на кладбище.
2. Команда `plan DIR` выбирает исторически значимые места для всех зон. Добавьте `--zone ID` для одного поэтажного эскиза и `--alternatives` для сравнения вариантов. Пропускайте бытовые службы. Два места в одной зоне требуют двух разных причин.
3. Основной путь рассчитан на доступное движение. Покажите препятствие, дайте освоить приём, затем сократите путь или откройте новый вид. Не превращайте каждую подсказку в проход.
4. Замените общие названия местными, согласуйте масштаб с движением и сравните вход и возвращение. Обсудите изменения истории и внешних стыков. Предложите один наиболее убедительный вариант.

## Selection and sources · Отбор и источники

The optional world v1 extension uses a root field `planning`. Start with `{"version":1,"profiles":{},"plans":{}}`. The profile argument seeds this field once. Edit it in place afterwards. Old worlds require no migration. Use `find place.`, `find room.`, `find link.`, `find technique.` or a word in either language. The library and checks are local.

Дополнение к формату v1 хранится в корневом поле `planning`. Указанный профиль задаёт его при первом запуске. Затем меняйте записи в исходнике. Старые миры работают без миграции. Ищите по префиксам выше или словом на русском или английском. Правила и проверки работают локально.

| Field in profiles.ID | English | Русский |
|---|---|---|
| types, tags | Override site families and add supported traits. A plus in the catalog marks a hard condition. | Уточните типы места и добавьте подтверждённые признаки. Плюс указывает на обязательное условие. |
| limit | Automatic selection budget, one by default. Extra explicit choices survive. | По умолчанию одно место. Прямой выбор автора имеет приоритет над лимитом. |
| pin, reject | Ordered list of pattern IDs, or map from ID to refusal reason. Pins override adjacency, never explicit prohibitions. | Список закреплённых ID или словарь отказов с причинами. Закрепление меняет предпочтение, запрет остаётся в силе. |
| edits | Per-pattern changes. A missing selected pattern raises a review request. | Изменения выбранного варианта по его ID. При потере основания для выбора нужна сверка. |
| add | Custom ID with name, trace, reading, survival, reason and depth. Optional form and sponsor. | Собственный ID с названием, следом, смыслом, причиной сохранности, обоснованием и глубиной. Можно указать тип схемы и заказчика. |
| empty | Explain intentional absence. Incompatible with additions or pins. | Объяснение осознанного отсутствия. Нельзя одновременно закрепить или добавить объект. |
| techniques | Explicit room groups. An empty list suppresses optional defaults. | Группы помещений по приёмам. Пустой список исключает необязательные дополнения по умолчанию. |

A family match admits a candidate. Purpose and name, explicit capabilities, local cues and plausible neighbours rank it. Missing requirements, explicit taboos and refusals exclude a candidate first. A family alone cannot justify an automatic pick. Inspect `zones.ID.infrastructure.places[].match` for the reasons. The result points at appearance details via the IDs in `setting.interior` and `setting.exterior`. A facade or trace has no proposed interior. The field `generated` guards direct edits in derived output. Preserve changes in the profile before recalculating.

Тип места допускает вариант к сравнению. Назначение и название, возможности эпохи, местные признаки и соседство задают порядок выбора. Отказы, запреты и недостающие условия исключают несовместимые варианты. Одного совпадения типа мало. В `match` видны основания выбора. Ссылки на детали облика ведут в `setting`. Для фона и следа внутренность не предлагается. Поле `generated` защищает результат от незаметной потери ручных правок. Редактируйте профиль.

Depth / Глубина · `full` — playable / полная, `partial` — a selected part / доступная часть, `facade` — background / фон, `trace` — remains / след. Forms / Схемы · `cloister archive gallery open hall yard works tower courtyard`. See [patterns.py](../scripts/patterns.py) and [wings.py](../scripts/wings.py).

## Room contract · Данные помещений

`planning.plans.ID` is the editable graph. Room boxes are approximate in H, one standing hero. X east, Y south, Z up in the worked example. The level defines the floor. A connector with surveyed XYZ must preserve that exact point. Free room sketches can leave the coordinate out. The renderer projects these same records. The exploded view offsets levels for inspection only.

`planning.plans.ID` — редактируемый граф. Размеры примерные в H, единицах роста героя. В примерах X направлен на восток, Y на юг, Z вверх. Пол задан ярусом. У измеренного внешнего стыка сохраняется точный XYZ. На первом эскизе можно опустить координату порта. Атлас показывает те же записи. Раздвижение ярусов меняет только способ просмотра.

| Record | Contract | Назначение |
|---|---|---|
| source, unit, entry, primary | draft or authored, H, start room, ordered route. Optional exit refers to a world route. | Статус, единица, старт, основной путь. Выход может указывать на маршрут мира. |
| levels | ID → name, z. Distinct heights. | ID, название и уникальная высота пола. |
| rooms | ID → name, level, kind, box [center X, center Y, width, depth, height], use, cue, optional place. | Название, ярус, тип, центр и размеры, назначение, подсказка и при необходимости ссылка на постройку. |
| links | ID → a, b, kind, both, width, cue, optional via (XY bends). | Откуда, куда, тип, двусторонность, ширина, подсказка и необязательные повороты. |
| actions | ID → room, verb, cue, effect, optional object. A local release persists on revisits. | Место действия, команда, подсказка, следствие и возможный объект. Открытие сохраняется при возвращении. |
| ports | World route ID → room and optional fixed xyz. Include inbound and local action routes. | Для каждой связи мира, в том числе входа и локального действия, задайте комнату и известную точку стыка. |
| objects, stands, anchors | Object ID → room. Optional stands names an adjacent operating position. Anchors map earlier survey IDs to rooms. | Помещение предмета, при необходимости соседнее помещение взаимодействия и соответствие старых опор помещениям. |
| locks | Protected addresses such as rooms.entry, links.entry_heart or ports. | Адреса закреплённых записей. Прямые правки черновых комнат и связей дополнительно сверяются по контрольным суммам. |

Both links and actions accept `needs` and `blocks` for world flags and `requires` and `unless` for local actions. Keep the arrays separate. Only the existing world routes affect global progression. Preserve repeated movement in `moves`, e.g. `["dash","jump","jump","dash"]` with `needs:["dash","jump"]`. Use `optional:true` for a combo. These are declared requirements, not simulated physics.

Связи и действия используют `needs` и `blocks` для флагов мира, `requires` и `unless` для местных действий. Глобальные изменения задают существующие маршруты мира. В `moves` сохраняйте порядок и повторы. Для комбинации нужен признак `optional:true`. Отдельно проверяйте разгон, восстановление способности и приземление на макете.

Keep a draft by running `plan DIR --zone ID` again. To try a different structure use `--variant loop`, `fork`, `rise` or `axis` and inspect the preview first. Direct changes to room or link records survive. Set `source` to `authored` to protect a whole plan. Resolve spatial conflicts rather than discarding a protected room. Supply `techniques` when grounded in a story.

При повторной команде без варианта схема сохраняется. Для пересчёта черновика укажите вариант кольца, развилки, подъёма или оси. Сначала просмотрите результат. Переведите целую схему в `authored`, чтобы исключить замену. Конфликт с защищённой комнатой требует местной правки. Добавляйте приёмы по условиям места.

| Technique | Check | Проверка |
|---|---|---|
| return | Reach the far latch before using the shortcut, on one tier. | Дойти до дальнего запора без сокращения на одном ярусе. |
| key | The seal lies outside the locked recess. | Печать находится вне запертой ниши. |
| drain | The branch is dry only after local diversion. | Боковой канал доступен после местного спуска воды. |
| drop | A one-way descent has a separate stair out. | Из одностороннего спуска есть выход по лестнице. |
| compare | Two traces reinterpret one another. | Два свидетельства дополняют друг друга. |
| lookout | A high ledge reveals a landmark from a new angle. | Сверху видно знакомый ориентир с другой стороны. |

## Validation · Проверка

`validate` and `build` refine each reachable world state with the current room and persistent local releases. The report checks reachability, recovery after irreversible choices, preservation of global routes, ordered object dependencies and quests. Exhausting `--limit` is inconclusive and returns failure. A short witness for a trap is saved when found. Box intersections are checked. Corridor clearance, jump physics, camera occlusion, historical accuracy and whether the clue is obvious require human or engine review.

Команды `validate` и `build` уточняют достижимые состояния мира с учётом помещения и уже открытых местных запоров. Отчёт проверяет доступность, выход после необратимых действий, сохранность глобальных маршрутов, порядок предметов и этапов заданий. Исчерпание `--limit` останавливает проверку с ошибкой. Для тупика сохраняется путь. Проверяются пересечения объёмов комнат. Просвет коридора, физику прыжка, камеру, достоверность и читаемость подсказки нужно проверять отдельно.

Use the 2D tier buttons or arrows. Select a space in the 3D view, drag to rotate, scroll to zoom and use Shift-drag to pan. The history tab explains the place. Atlas controls never change game state.

Переключайте этажи кнопками и стрелками. Выберите помещение в 3D. Перетаскивание вращает модель, колесо меняет масштаб, Shift с перетаскиванием сдвигает её. Вкладка истории объясняет место. Просмотр не меняет игровые условия.
