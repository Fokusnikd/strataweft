# Strataweft 1.4 · Scene graph / Объектная модель

[EN walkthrough](#en) · [По-русски](#ru) · [Contract / Формат](#contract) · [Rules / Приёмы](#rules)

[1.7 · Ключи, профили и зафиксированные свойства / Profile bindings and snapshot rules](knowledge.md#data)

## RU

**Миф остаётся текстом.** При создании мира агент превращает его проверяемые следствия в свойства. У культа чаш есть знак, обряд и маршрут. Профиль `pilgrims` предлагает знак ладони, подношения и шествие. На склоне `hills` дорога следует рельефу, во дворе появляются ступени. Её ширину задаёт эпоха. Век машин даёт 6 H, средневековый профиль 3 H, ренессансный 5 H. Это редактируемые решения для игры.

1. Сохраните факты в [world.json](format.md), а выбранные правила в соседнем `scene-profile.json`. Сначала ищите подходящие решения через `catalog Шкаф`, `catalog preset.` или `catalog technique.`. Совместите имеющиеся свойства. Для новой особенности задайте её значение и наблюдаемое следствие в своём мире.
2. Запустите команды ниже из папки навыка. `DIR` обозначает отдельную папку для примера. В уже созданном мире пропустите `demo`. Сборка требует законченного графа зон. Для отдельного исторического места подходит [dress](heritage.md).
3. Измените в профиле `samples.oak.values.material` с `timber` на `iron`. Посмотрите `scene DIR --diff`. Два шкафа меняют материал. Один из них всё ещё заперт, другой потёрт. У третьего осталась керамика литейщиков и дверца 151 года. Его адрес `instance:author.old`. У двух статуй общий `variant:statue.sister`.
4. Загляните в `room:yard.spill`. В `resolution.chronology` видны состояние до прорыва и изменение. Вход `room:yard.entry` остаётся сухим. При отводе воды открывается местная связь `connection:yard.spill`. Действие хранится отдельно от события. У зоны есть обратный путь. По `connection:city.back` из храма можно вернуться к началу после снятия засова.
5. Для другого примера используйте `demo DIR2 echo`. Купель `instance:author.bath` и замёрзшая купель `instance:author.mirror` связаны через `reuse.chip`. В обеих виден один скол. При отсутствии надёжной привязки архитектурной детали модель сохраняет подсказку и предупреждение. `postal` проверяет разные зоны одного места, `tide` проверяет лифт, секрет и возвращение. Парные фрагменты `assets/heritage` проверяют общий запрет на изображение лиц.

## EN

The agent translates story evidence into portable keys during authoring. Keep prose and normalized facts together. A pilgrimage culture needs processional access, a ritual and a shared sign. Slopes bend the approach and introduce steps. Era presets suggest widths of 3, 5 and 6 hero heights for medieval, Renaissance and technological streets. These are adjustable design choices. Generation and replay run offline.

1. Use `catalog cabinet`, `catalog preset.` or `catalog technique.` to find a compatible rule. Combine existing rules before adding a local property. Keep the chosen profile next to [world.json](format.md).
2. Run the following from the skill directory. Substitute a new directory for DIR. Skip `demo` for an existing complete world. For a historical fragment without a playable graph use [dress](heritage.md).
3. Change `samples.oak.values.material` from `timber` to `iron`, then run `scene DIR --diff`. Both oak cabinets change. The lock and damage remain local. The third cabinet keeps its ceramic body and a wooden door fitted in year 151. Both statues reference `variant:statue.sister`.
4. Inspect `room:yard.spill` for the breach and `room:yard.entry` for the unaffected entrance. A local action opens `connection:yard.spill` without erasing history. The far-side latch on `connection:city.back` shortens the return.
5. In `demo DIR2 echo` the frozen basin inherits only the chipped rim. Missing architectural hosts produce cues and notices. `postal` covers two zones of one site. `tide` covers a lift, a secret and a return. Bilingual `assets/heritage` fragments share a ban on figures.

```sh
python scripts/world.py demo DIR procession
python scripts/world.py catalog property.material
python scripts/world.py scene DIR
python scripts/world.py scene DIR --apply
python scripts/world.py scene DIR --check
python scripts/world.py scene DIR --instances variant:cabinet.oak
python scripts/world.py scene DIR --inspect instance:author.old
python scripts/world.py scene DIR --inspect room:yard.spill
python scripts/world.py scene DIR --diff
```

## Contract

[Source / Мир](../assets/procession.json) · [Profile / Профиль](../assets/scene/procession.json) · [Continuity / Преемственность](../assets/scene/echo.json)

| Record / Запись | EN | RU |
|---|---|---|
| `world.json` v1 | Existing canon, relationships and optional heritage, content and planning. Kept intact. | Канон, связи и предшествующие блоки сохраняются. |
| `scene-profile.json` v1 | Optional author decisions, keyed by original IDs. Defaults to the accepted profile or {"version":1}. | Необязательные решения по исходным ID. Если файл отсутствует, берётся сохранённый профиль или пустой профиль версии 1. |
| `regions` | Name and list of zones per region. Otherwise group by place. A region inherits only shared origins. | Название и список zones. По умолчанию группировка по месту. Разные эпохи не сливаются в одну. |
| `eras cultures sites zones` | Each accepts preset, ordered presets or values. Additional cultures on sites and zones. Zone terrain is open or settled. | Набор preset или список наборов и values. Дополнительные культуры у места и зоны. Для открытой местности terrain равен open. |
| `zones.ID.layers` | Year and reason or a dated event. Optional culture, targets, values and preset. | Слои с годом и причиной или ссылкой на событие. Можно указать культуру и область действия. |
| `buildings` | Key zone.place, e.g. city.sanctum. Optional origin site, cultures and values override building and children. | Ключ состоит из зоны и ID строения. Источник origin задаёт происхождение здания, местность и последующие изменения сохраняются. |
| `events` | Effect or values, optional target kinds, zones and affected routes. Optional rooms requires one zone. Without zones, use sites that cite this event. | Для события задайте effect или values. Ограничьте его через targets, zones, routes или rooms одной зоны. По умолчанию действуют ссылки места. |
| `heritage planning` | Optional inputs using the existing [heritage](heritage.md) and [plan](planning.md) schemas. Duplicate sources must agree. | Готовые планы и намеренные пропуски сохраняются. Различные версии одного блока требуют согласования. |
| `samples` | Optional shared designs keyed by name, with type and values. Local state stays outside the sample. | Общий материал и другие свойства образца. Состояние и поломки задаются отдельно. |
| `items` | Named instances require zone and type. Defaults to entry room. Optional room, origin site, sample, condition, components, label, placement and history. | Добавьте вещь по ID в комнату зоны. По умолчанию используется вход. История хранит part, год, причину или событие, культуру и значения. |
| `patches` | Overrides by full instance ID. May omit an automatic proposal. Missing targets stop the build. | Локальные правки по полному ID. omit убирает автоматическое предложение. При исчезновении цели требуется решение автора. |
| `reuse` | Historical link ID, from and to instances, kept parts. Same origin and variant required. | Для состояний одного предмета укажите историческую связь и сохраняемые детали. Награды при этом не копируются. |
| `scene.json` | Schema strataweft.scene/1. Input digest, catalog version and digest, accepted profile, derived world, records, extensions, checks, counts, notices, integrity. | Версия формата и каталога, профиль, собранный мир, реестры, расширения и результаты проверок. Самодостаточный снимок для чтения. |

**Selection / Выбор.** Era → region → cultures → site → zone → chronological events → building → sample → item. A field's owner is a default. Combine allowed and required sets by intersection. Exclusions always win over preferences. Pick the last applicable source's first compatible preference, then fallback in stable order. Contradictory obligations stop the preview. A statue can become a relief or a mark when the rule permits it. Never invent a passage because an era knows a technology.

Сначала действуют эпоха, регион, культуры, место и зона, затем изменения во времени и уточнения здания, образца и вещи. Ограничения allow и must пересекаются, ban запрещает, prefer задаёт приоритет. При запрете фигур допускается знак. Неразрешимое противоречие останавливает сборку. В `why` сохраняются основания выбора, исключения и источники. Запреты действуют во всех слоях соответствующей области.

```json
{
  "version": 1,
  "properties": {
    "salt": {
      "label": "Salt exposure / Солёность",
      "owner": "geography",
      "aliases": ["brine", "солёность"],
      "targets": ["facade"],
      "choices": ["high", "low"],
      "effects": {"high": {"finish": "glazed"}}
    }
  },
  "zones": {
    "city": {"values": {"brine": "high", "local_patina": 3, "lighting": {"prefer": ["oil", "daylight"], "ban": ["electric"]}}}
  }
}
```

Aliases share one key. Custom effects only suggest known, scoped outputs. A new `local_` scalar automatically becomes a typed facade and object trait. The trait changes the representation signature. Supply an explicit property for further effects. No user code executes. Local definitions stay within this world.

Синонимы сводятся к одному ключу. В примере солёность предлагает глазурь на фасаде. Префикс `local_` создаёт признак фасада и предмета с выведенным типом. Он входит в описание варианта. Для воздействия на другое свойство укажите effects. Для чисел с unit H действует положительная длина. Расширения остаются внутри конкретного мира.

### Python 3.10+

Run with `scripts` on the import path. / Добавьте каталог `scripts` в пути импорта.

```python
from pathlib import Path
from world import read
from scene import load_scene

g = load_scene(read(Path("DIR/scene.json")))
for item in g.instances_of("variant:cabinet.oak"):
    print(item.id, item.effective(g), g.inspect(item.id)["placements"])
print(g.representation("instance:author.left", {"variant:cabinet.oak": "custom-case"}))
spill = g.resolve("connection:yard.spill")
print(spill.state(g), spill.state(g, local=["sluice"]))
```

`world:root → region → zone → structure → interior → level → room → placement → instance → variant → type`

Ownership runs to placement. Instances are registered once. The last three hops follow typed references. Alternative hosts include street, court, facade and surface. Exteriors and facades can exist without rooms. Zones without enclosed structures may own levels directly. Ports carry a single shared connection with direction, actions, flags and traversal requirements. Street and court approaches attach to the entry as leaves. They grant no shortcuts or flags. Use the full `checks.planning` for reachability, including quest witnesses.

До размещения идёт иерархия владельцев, дальше ссылки на экземпляр, образец и тип. На улице, во дворе и на фасаде действуют те же правила размещения. У фасада без входа нет комнат. В открытых зонах ярусы принадлежат самой зоне. Два порта используют общую связь. Уличный подход не позволяет обойти замок. Для проверки достижимости, включая квесты, используется весь граф.

**Coordinates / Координаты.** X east, Y south, Z up. H is one standing hero. Room originH gives the minimum corner of its plan box. Placement offsetH is the centre of the object's base in host coordinates. sizeH is width, depth and height. Facing is positive Y. frontH reserves a use strip containing standH. A street is unrolled along its path. Region and zone origins are schematic. Preserve surveyed coordinates separately. Representation lookup uses instance, variant, type, then the saved shape. Unknown types become labelled volumes and appear in notices.

X направлен на восток, Y на юг, Z вверх. H равен росту героя. От нижнего угла комнаты originH отсчитывается центр основания offsetH. Габариты sizeH идут в порядке ширина, глубина, высота. Полоса frontH перед предметом содержит точку взаимодействия standH. Улица разворачивается вдоль пути. Местные координаты помещений и общая схема мира имеют разную точность. Приоритет представления идёт от конкретной вещи к образцу, типу и сохранённой форме. Неизвестный тип получает подписанный объём и предупреждение.

**Updates / Обновления.** Preview rebuilds from a copy. `--check` verifies the accepted graph and reports stale inputs and catalog drift. `--inspect` and `--instances` use saved choices. `--diff` lists additions, removals, changed fields and dependent IDs. `--apply` saves changes after validation with a backup of the previous file. Removing authored instances requires reviewing the removals and explicitly using `--accept-removals`. Edit the profile or world inputs. The integrity check detects accidental snapshot edits. Use the [offline viewer](viewer.md) to inspect the saved result.

При открытии используются сохранённые решения. Проверка сообщает отдельно об изменении источников и версии каталога. Предварительное сравнение показывает изменённые поля и зависимые ID. При записи изменений сохраняется прежний снимок. Удаление авторских предметов требует явного `--accept-removals`. При ручной правке самого снимка сборка остановится. Перенесите изменения в профиль и сохраните исправленный исходник отдельно. Контрольная сумма защищает от случайной перезаписи.

## Rules

| Family / Семейство | Use and check / Применение | Rejection or fallback / Ограничения |
|---|---|---|
| Story prompts → rules | Follow related to a rule, then require evidence. / По ссылке related найдите последствие мифа. | Keep an unanswered prompt open. / Нерешённый вопрос остаётся открытым. |
| Details and places | Match function, historical tags, constraints and neighbours. / Назначение, эпоха, запреты и соседи. | Keep an unresolved cue or open space. / При нехватке данных остаётся подсказка или открытое место. |
| Programs, rooms and links | Use a compatible floor program, lock conditions and return. / Сверьте ярусы, условия и выход. | Preserve author plans. Reject broken ports and mandatory combos. / Сохраняйте планы. Ошибки стыков и обязательные сложные комбинации блокируют сборку. |
| Events and techniques | Apply only to scoped places. Check before and after an action. / Проверяйте область и оба состояния. | Existing locks and explicit absences take priority. Keep a proposal. / Подтверждённые ограничения оставляют предложение на рассмотрение. |
| Fixtures | Choose by room use and custom, reserve movement space. / Мебель зависит от назначения и обычая. | Keep narrow passages clear. Report an unsafe fit. / Оставляйте проход свободным, сообщайте о нехватке места. |

The connection rules record the following design observations when applicable. They do not reproduce existing layouts. / Следующие наблюдения связываются с подходящими переходами. Сами схемы уровней оригинальны.

- [Dark Souls](https://darksouls.wikidot.com/firelink-shrine) · `precedent.lift` tests a gated vertical connection in `tide`. Проверяем возврат на лифте после восстановления давления.
- [Bloodborne](https://bloodborne.wikidot.com/central-yharnam) · `precedent.latch` checks a far-side release. Дальний засов сокращает путь в храме.
- [Sekiro](https://blog.playstation.com/2018/07/13/interview-miyazaki-on-the-limbs-and-lore-of-sekiro-shadows-die-twice) · `precedent.vertical` checks distinct elevations and movement prerequisites. Проверяем высоты и требования к перемещению.
- [Queen’s Domain](https://blog.playstation.com/2026/12/02/how-the-design-of-queens-domain-created-a-vast-secret-filled-world/) · `precedent.reveal` pairs an existing landmark with a return or clue. Ориентир связан с подсказкой или возвращением.

[CityEngine](https://doc.arcgis.com/en/cityengine/latest/tutorials/tutorial-6-basic-shape-grammar.htm) and [OpenUSD](https://openusd.org/release/api/_usd__page__scenegraph_instancing.html) inform subdivision and instancing. These are conceptual references. No external runtime is required. / Разделение объёмов и переиспользование образцов работают локально.

**Limits / Границы.** Checks cover data, graph traversal, clearances and approximate boxes. A playtest must still verify sightlines, movement and collision in the final geometry. The viewer computes approximate geometry on demand. / Проверяются данные, граф, габариты и место для взаимодействия. Видимость, реальные прыжки и коллизии нужно проверять в движке. [3D-интерпретатор](viewer.md) рассчитывает примерную геометрию при открытии снимка.
