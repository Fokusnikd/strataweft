# Material culture · Облик мест

Use this pass when the story introduces an institution or place. Start in the author's language. The result can be handed to an artist or a later agent without coordinates. / Начните с упоминания учреждения или места в истории. Результат пригоден художнику и следующему агенту ещё до разработки карты.

## Work from evidence · Как принимать решения

1. **Myth → patron.** Separate truth, public account, what the patron wants remembered, and what ordinary users can actually afford. A commission may come from a guild, ruling family, company or the community itself. Allow anonymous construction. / Различайте правду, публичную версию, интересы заказчика и возможности пользователей. Покровителем может быть цех, двор, компания, община. У постройки может не быть единого заказчика.
2. **Use → need → item.** A tomb commemorates someone. A rite decides whether it needs a coffin or urns. A functioning drive can change how urns are retrieved. Cremation on the premises needs its own evidence. / Сначала определите, что здесь делали. Для поминовения достаточно знака. Способ погребения подскажет, уместны ли саркофаги или урны. Исправный привод влияет на выдачу урн. Для печи требуется отдельное свидетельство об обряде на месте.
3. **Choose a minimum.** Make the necessary equipment legible. Use one distinctive signature where the intended audience can see it. An expensive relief belongs on a public face if the patron wants a public story. In a service space a mark, a lighter patch or the shape of a joint can carry the same history. Allow erasure and reuse. / Оставьте необходимое для работы. Для выражения эпохи может хватить одного узнаваемого признака. Официальную версию можно вынести на парадную сторону. В служебном помещении достаточно клейма, светлого следа снятой панели или характерного шва.
4. **Show the proposal.** Include both sides, evidence, cause, suggested replacement and uncertainty. In a cave, the exterior may be the threshold. A field may have no interior. Never turn a clue into an interaction unless requested. / Покажите обе стороны, причины, следы истории, спорное допущение и возможную замену. Снаружи у пещеры виден вход. У поля интерьер может отсутствовать. Изображение ключа на стене само по себе не выдаёт игровой ключ.

The assistant interprets the narrative, selects facts and fills the vocabulary below. The offline script applies those explicit constraints. It can suggest types from names and uses. A text taboo alone does not implement a filter. Encode its mechanical consequence in `forbid` or `reject` and read the resulting prose for contradictions. / Навык читает историю и самостоятельно переводит известные факты в признаки ниже. Локальная программа применяет эти условия и подсказывает тип по названию и назначению. Текстовый запрет продублируйте в `forbid` или `reject`, а результат перечитайте на предмет противоречий.

## Quick start · С чего начать

From the skill root. Preview only on the bundled examples. / Из каталога навыка. Встроенные примеры используйте для просмотра.

```text
python scripts/world.py dress assets/heritage/ru --summary
python scripts/world.py dress assets/heritage/en --summary
python scripts/world.py find detail.
python scripts/world.py find tombs
python scripts/world.py dress DIR
python scripts/world.py dress DIR --apply
python scripts/world.py dress DIR --summary
```

[RU example](../assets/heritage/ru/world.json) · [EN example](../assets/heritage/en/world.json). These are early stories without routes. Try the same temple with and without the guild's ban on figures. / Оба примера можно читать до появления карты. Сравните храм с запретом на фигуры и без него.

- `dress` reads DIR/world.json. Minimum input is `{"language":"en","sites":{"vault":{"name":"Crypt"}}}`. No coordinates, flags or graph needed. Preview returns source profiles and all proposed settings. Use `--summary` for Markdown. Defaults do not write. / Для начала достаточно языка и названия места. Предпросмотр показывает исходные профили и предложения, а `--summary` выводит текст. По умолчанию записи нет.
- An optional `--profile FILE` seeds a world that lacks heritage. `--apply` creates a content-addressed `world.before-dress.*.json` before updating an editable world. Repeating it without changes writes nothing. Never apply over a compiled view. In a compiler call `setting.compose(world, profile)` and `setting.summary(result)`. / Параметр `--profile` добавляет начальные данные в мир без профилей. При записи с `--apply` сохраняется резервная копия. Повтор без изменений безопасен. Для производного файла меняйте источник и используйте сборщик проекта.
- `validate` and `impact` require the full v1 world. `impact DIR heritage.cultures.keepers` reports dependants for that profile. Legacy worlds need no migration. Re-run `dress` after source changes. General `build` includes settings.md only for enriched worlds. Use it only for an atlas request. / Полная валидация и проверка зависимостей требуют целого мира v1. Старые проекты читаются без переноса. После правок источника повторите подбор. Сборку атласа выполняйте только по запросу.

## Source contract · Исходные данные

`heritage` has integer `version: 1` and four optional dictionaries keyed by existing IDs. Merge in order **eras → cultures (builder) → sites → zones**. Local text and palettes supersede defaults, tag sets accumulate with local removals, bans and refusals persist. Empty social fields are null. References, dates and event order come from the existing site. A name is never proof of an event. / Словари используют существующие ID. Порядок наследования **эпоха → культура строителя → историческое место → игровая зона**. Частные тексты и палитры уточняют общие. Явные запреты и отказы сохраняются. Неизвестные поля остаются пустыми. Дату, строителя и события берите из истории места.

| Input / Поле | Meaning / Смысл |
|---|---|
| authority, faith, rite, technology, craft | Power, belief, practices, technical capabilities and crafts / Власть, вера, обряд и быт, техника, ремёсла |
| memory, silence, motif, architecture | Public message, concealed history, repeated mark, building language / Память, умолчания, узнаваемый знак, характер архитектуры |
| materials, taboos, assumptions | Distinct text arrays. Put the dominant material first. Label extrapolations. / Списки материалов, запретов и допущений. Основной материал идёт первым. |
| resources | unknown, frugal, ordinary, lavish. Cost relative to this place / Средства относительно задачи заказчика |
| tags, remove, forbid | Add or withdraw contextual tags, ban features or pattern IDs / Добавить или снять признаки, запретить свойства или варианты |
| sites and zones only / Только места и зоны | subtype, region, climate, palette, patron, users, condition, layers. Describe current wear separately from the era of origin. / Уточнённый тип, регион, среда, палитра, заказчик, пользователи, сохранность и исторические слои |
| types | One or more catalog codes. Use other for an unmatched type. / Набор назначений. Для нового типа можно использовать other. |

Available types / Типы из [каталога](catalog.md) — `forge castle mine shrine tombs archive market hospital observatory reservoir colony station beacon garden`. A label like “temple” maps to `shrine`, a family crypt to `tombs`. For multiple uses, keep only compatible details, and record local reasons for removing the rest. / «Храм» соответствует `shrine`, «семейный склеп» — `tombs`. При сочетании функций отберите совместимые детали и объясните исключения.

## Selection · Условия

The first eligible variant fills each function. A refusal can expose a different compatible choice. Use `find detail.` to inspect bilingual candidates or read [motifs.py](../scripts/motifs.py) for exact IDs, requirements, traits and fallback order. / Для каждой функции выбирается первый подходящий вариант. После отказа может подойти другая деталь той же функции. Полный список и порядок выбора доступны через поиск и исходник библиотеки.

| Tags / Признаки | Consequence / Результат |
|---|---|
| burial, cremation, onsite | Intact remains or ashes. Add onsite only for cremation there. / Погребение тела или прах. onsite ставьте только при кремации на месте. |
| automation, power | Automation and a working supply are independent. Remove power in a dead complex. / Автоматика и исправное питание задаются отдельно. В обесточенном месте снимите power. |
| public, figures, resources | Public commission, permission to depict figures and funding. Forbid figure to exclude statues and narrative reliefs. / Заказ виден публике, фигуры допустимы, средства соответствуют замыслу. Запрет figure исключает статую и сюжетный рельеф. |
| spring, restricted, votive, oil | Sacred source, controlled records, offerings, available lamp oil / Священный ключ, контролируемый архив, обеты, доступное масло |
| layered, erased | Earlier fabric revealed or intentionally removed / След раннего слоя или сознательной утраты |
| underground, snow, coast, flood, arid, rain | Visible threshold or a weather response / Видимое устье или ответ на условия среды |

`forbid` accepts tags, candidate IDs and traits `figure statue relief urn machine furnace coffin pattern repair flame`. For project-specific tags and traits use a `local_` prefix. Unsupported names cause a validation error. / Дополнительные признаки начинайте с `local_`. Неизвестное стандартное имя вызывает ошибку.

## Author decisions · Правки автора

Set these fields on a site or zone profile. / Эти поля задаются на уровне места или зоны.

```json
{
  "types": ["shrine"],
  "tags": ["public", "figures"],
  "resources": "lavish",
  "reject": {"founder_statue": "Род основателя не владел этим храмом."},
  "overrides": {"memory_frieze": {"name": "Панно о первом колодце", "status": "authored"}},
  "empty": {"interior": "Остался открытый портик."}
}
```

- `reject` stores reasons by ID. `empty` stores the reason an entire interior or exterior is inapplicable. / Отказ от детали и осознанное отсутствие целой стороны хранятся вместе с объяснением.
- `overrides` changes only named fields of an eligible item. Mark confirmed decisions `authored`. Without that status they remain `suggested`. A lost precondition moves the choice into `review` and keeps the author's source. / Заменяйте отдельные поля по ID. Подтверждение автора помечайте authored. При исчезновении условия исходная правка сохраняется, конфликт попадает в review.
- `additions` maps new `local_*` IDs to **side** (interior/exterior), **role** (function/identity/optional), **name**, **placement**, **material**, **state**, **meaning**, **why**, optional **status**, **requires** and **traits**. Supply the last two as lists. / Новая деталь содержит сторону, роль, название, положение относительно места, материал, сохранность, смысл и обоснование. При необходимости добавьте статус, условия и признаки для фильтрации.

## Handoff · Передача

Each side has a suggested `focus` element ID for a minimal composition, or null when empty. Prefer a signature, then a functional element and finally an optional detail. / Поле `focus` ссылается на одну деталь для краткого эскиза. В первую очередь выбирается примета эпохи, затем предмет по назначению и лишь потом необязательная деталь. У пустого раздела значение null.

Each playable zone gets `setting`. Sites without playable zones use the same field. The context includes references back to source records. Both `interior` and `exterior` contain `status`, `reason` and `elements`, including empty lists. Check `review`, `rejected` and `context.assumptions` before concept work. A digest detects edits to the generated view. Move edits into the profile, restore the generated copy from its last source or backup, and regenerate. Never discard an author's text to clear a validation error.

Для каждой игровой зоны и каждого места без игровой зоны программа создаёт `setting`. Привязки к истории хранятся в контексте и у каждой детали. У интерьера и экстерьера всегда есть статус, причина и список, в том числе пустой. Перед разработкой концепта разберите спорные решения, отказы и допущения. Контрольная сумма защищает ручные правки готового текста. Перенесите их в профиль, восстановите предыдущее вычисленное представление из источника или копии и повторите подбор. Не теряйте текст автора при исправлении ошибок.
