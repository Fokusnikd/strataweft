# Format 2 / Формат 2

[English source](../examples/quarry.en.json) · [Русский пример](../examples/cups.json) · [Права и возможности](../examples/river.json) · [Индекс примеров](../examples/index.json)

[Story facts / Факты рассказа](meaning.md) · [Planning / Планирование](planning.md)

## Contracts / Контракты

| JSON `schema` | Meaning / Что хранится |
|---|---|
| `strataweft.draft/2` | `source`, provisional cues `findings`, rupture hint `war` and `answers`. Редактируемый результат интервью. Ответы объясняют выбор, данные для сборки в `source` |
| `strataweft.story/2` | Standalone author decisions with stable IDs. Может быть подготовлен вручную или извлечён из примера |
| `strataweft.review/2` | Preview, choices, consequences, warnings, manual changes, library lock, proof and preview fingerprint. Сначала показать существенное автору |
| `strataweft.design/2` | Approved inputs, decisions, rule versions, alternatives, assumptions, record fingerprints. Собирается заново локально |
| `strataweft.world/2` | `layout`, `phases`, `snapshots`, `walks`, references and placements. Вход автономного просмотрщика |

Store UTF-8. IDs start with an ASCII letter. Continue with letters, digits, underscore, dot or dash. Do not use empty components or prototype names. Use human names in the language of the author. Evolve a place by appending a history entry under the same ID. Do not make a new zone for a later view of the same place.

Один рост героя равен 1 H. Ось X направлена на восток, Y на юг, Z вверх. `[X,Y,Z]` для объёма относится к середине основания. Координата поверхности означает её верх. Отдельно считай габариты в H, площадь участков и ярусов в H² и протяжённость сети в H. Площадь эскизная, размеры археологических памятников из неё не выводятся.

## Hand-authoring a site / Минимальный источник

```json
{
  "schema": "strataweft.story/2",
  "title": "Порог мерщика",
  "language": "ru",
  "seed": 19,
  "story": "Община хранит меру зерна у дороги.",
  "cultures": [{"id":"crews","name":"Возчики","motive":"Проверять вес при свидетелях."}],
  "phases": [{"id":"oath","name":"Обет","event":"Меру принесли к дороге.","horizon":"craft","culture":"crews"}],
  "sites": [{
    "id":"road","name":"Перевал","region":"Предгорья","terrain":"slope","height":3,
    "purpose":"Дать герою сверить меру перед переходом.",
    "history":[{"from":"oath","name":"Склад мер","purpose":"store","change":"found","craft":"measures"}]
  }],
  "player": {"start":"road","jumps":1,"dashes":0}
}
```

- `title`, `language` (`ru` or `en`), `story`, integer `seed` and `player` are required. Keep a changed seed for a deliberate experiment. `accounts[]` hold `id, kind, text` and optional `from`. Kinds are `fact, legend, decision, proposal, reconstruction, unknown`. `rejected[]` holds `option, reason`. Human notes are explanatory, never executable.
- `cultures[]` contain `id, name, motive` and optional `properties`. `phases[]` are ordered. Each has `id, name, event, horizon, culture`, optional `year` and `confidence`. A missing year is unknown. Profiles cover `stone, stores, copper, bronze, iron, works, craft, print, industry, power, automatic, network, orbit, autonomy, miracle`. These are design bundles of capabilities, not universal historical dates. A device perceived as magic does not require a society-wide `miracle` profile.
- `sites[]` contain `id, name, region, purpose, terrain, height, history`. The zone purpose describes play. Supported terrain values are `slope, bank, ridge, valley, plain, marsh, cliff, island, terrace`. Add `climate` such as `snow` or `arid` where supported. Set `cave:true` to reserve a rock cavity behind the principal footprint with two connected openings. An interview proposes it for the closest mentioned place. Confirm the location and check both approaches. It has a `cave` slot and remains distinct from the built galleries. `entry` fixes the survey centre at the main threshold, with Z equal to `height`. `boundary:[width,depth]` limits the main footprint in all periods. The adjacent public square is separate. For a connected regional strip put sites in increasing X order. Leave explicit entries far enough apart for roads.
- `history[]` records dated local states. Supply `from, name, purpose, change` and optionally `type, prefer, rejectedTypes, activities, needs, approach, access, influences, relatedGroups, allowTransfer, significance, culture, horizon, status, setting, belief, symbol, myth, witness, public, craft, rights, institution, resource, patron, supply, survival, use, properties, reason, confidence`. Treat each as the state for that period and repeat facts that must persist. Use `found` first. `reuse` keeps a joint, `over` requires an accessible old tier, `replace` starts new fabric, `fill` conserves inaccessible walls, `reopen` requires previous infill and dates the brace, `clear` reaches rock, `restore` preserves the building's original age. A later reuse cannot revive a room removed by clearance.
- The function selects a program, e.g. `worship, burial, work, repair, supply, store, council, transport, defence, housing, knowledge, industry, science, trade`. `type` can pin a compatible architecture card or family. Use `catalog --id` to read the correlated evidence, playable program and limitations. Significance `landmark, partial, full` controls access. Special outdoor, district and network programs require a separately identified building for interior scenes. A closed building is exterior-only. A court or wall does not receive a fictional domestic floor plan.
- `links[]` contain `id, a, b, kind, name, from, reason`, optional exclusive `until`. Kinds are `bridge, channel, road, pass`. The first two can cross at distinct heights. A road or pass between neighbouring sites uses a dry slope and a narrow cut when there is no bridge or lower channel. Wet banks use a common gorge waterline where possible. Local drains keep their own switch. Optional `via` is exactly three surveyed XYZ points ordered from a towards b between the banks. Avoid crossing the footprint of a third site. Omitting the list asks the planner to choose neighbours and links. Use `spacing: "listed"` to keep the input order. Supplying `[]` requests no link. A disconnected present fails review.
- `machine` describes a focal gravity-fed system. `source > intake > outlet` in H is required for a connected line. `site, out, owner, from` reference two sites, the original culture and a phase. Keep `skills[]` changes separate from mythology. Each sets `from, group, access, operate, understand, service, produce, teach, right`. Service is `none, parts, full`. All other abilities are booleans. `rights:school` in a repair building requires a teacher. `rights:monopoly` places a credential desk ahead of a physical gate. `connected:false` ends normal delivery without changing legal rights.
- `samples[]` contain `id, kind, name, material` and optional `size, motif, creator, components`. A sample plus its original culture, horizon and motif identifies a shared design. A model binding may be stored under `bindings` by entity, variant or sample key. These external references never execute. `items[]` hold `id, name, sample, history` and instance-level `components` or `condition`. Each history entry includes `from, site, slot, reason` and optional `culture, condition, repair, at`. A replaced door belongs to the instance. `at` is an absolute XYZ position valid only within that host. Height must match the local floor. Available slots can include `square, door, entry, heart, inner, service, side, loft, oldLanding, oldWalk, oldEnd, desk, landing, spill, valve, cave`. Unsupported requests fail with the missing slot ID.
- `actions[]` contain `id, kind, name, site, from, anchor, hint, reason, reward, requires` and optionally `item, hidden, permanent, toggle`. `requires` is a conjunction of earlier or independently available action IDs. Use `trace` for evidence, `latch` for an inside-only opening, `secret` and dependent `chest` for a concealed room, `drain` and `inlet` for a flooded funerary passage. Use `hidden` to mark a secret and `permanent` for a one-way state change in ordinary play. Inspection permits deliberate resets. The required `from` dates the interaction. Optional `made` and `maker` identify the physical object if known. With `item`, derive them from the referenced object's history. An object's `firstSeen` in a snapshot can differ from its origin. Omitted actions allow the planner to choose evidence, credentials, and any necessary interactions for the journey. An empty list suppresses that default. `mission` names the goal action. Each `trials[]` row specifies `name, closed, via, actions` with an optional `path`. A return is required unless `mission.return` is false.
- `overrides.sites` can set `properties` for the latest local state and/or `entry`. `overrides.samples` can update `material, size, motif, name, components`. `overrides.items` can change `at, condition, repair, components`. A binding maps a key to a string or record. Keep a revision branch when intentionally dropping a protected ID. `--replace` is limited to approved JSON predecessors whose content still verifies. HTML uses a fresh path. Fingerprints detect changes. They are not identity certificates.

## Свойства и исключения

У действия поле `from` задаёт время, с которого оно возможно. Датируй вещь отдельно через `made` и `maker` или ссылку `item` на её собственную историю. При отсутствии сведений дата изготовления остаётся неизвестной. В результате `firstSeen` показывает первое появление идентификатора в модели. Это может быть позднее изготовления.

Базовый профиль даёт `silhouette, scale, streetWidth, alignment, support, wall, roof, light, service, opening, pitch, bay, lining, emblem, levels, threshold, patron, periods`. `periods` нужен при отборе аналогий. Число ярусов обозначает доступную возможность. Тип здания, место, ширина прохода и программа ограничивают итог. Уровни доступа сверяй с `entities`, а высоты с `parts`.

Приоритет по возрастанию — профиль возможностей, культура, подходящие правила, локальное расширение, явная правка автора. Конфликт разных значений с одинаковым приоритетом требует явного решения. Учитывай `source`, `applied`, `overridden`, `omitted` и `effects`. В `effects` записаны получатель, результат и причины отсутствия. Источник правила можно найти по его ID.

```json
{"id":"salt","when":{"terrain":"bank"},"set":{"wall":"brick","local.seal":"Два следа пальца"},"reason":"Гильдия сохраняет обожжённый знак.","except":"Только на закреплённом берегу."}
```

Положи такую запись в `extensions[]`. Для `when` обязательны все перечисленные равенства. Любое совпадение в необязательном `unless` отменяет правило. `except` объясняет границу действия человеку. Неизвестное свойство с префиксом `local.` остаётся текстом с предупреждением. Для визуального эффекта используй известное свойство или добавь проверенный обработчик в библиотеку. Никаких путей к мешам в правилах генерации.

## Reading the generated model / Чтение результата

`snapshots[i].entities` is a parent/children registry. A zone retains its birth, later users, history, resolved values and consequences. Follow `site` to join zone decisions, `variant` to resolve `samples`, `action` for a POI, and `owner` on each geometric part. `terrain` stores sampled heights and holes. `parts` declares solid, floor, water and barrier contacts together with `show/hide` controls. Collision proxies can be separate from tiny details. `nodes, edges, links` form the traversal graph. `walks` records actual contacts, actions and return. `issues` describes omissions. The interpreter does not rerun the builder when changing the view.

`layout` описывает общую разбивку участков. При пересборке прежняя дата может сохранять свой старый размер участка. Читайте `snapshots[].sites[].bounds` для конкретной даты. `1 H` — рост контроллера. Движок может выразить его в любых своих единицах. Поле `cave: true` резервирует место под естественную пещеру с двумя входами. Это часть рельефа. Для подземного зала прежнего здания есть отдельные действия `over` и `reopen`. На суше дорога огибает склон, на берегу отметка реки сохраняется при осушении нижнего хода. Авторитетны параметры, части, переходы и проверки текущего мира. Точное соответствие будущему контроллеру проверяется отдельно.
