# Strataweft 1.7 · От замысла к месту / From story to place

[Русский](#ru) · [English](#en) · [Команды / Commands](#cli) · [Данные / Data](#data) · [Проверка / Tests](#tests)

## RU

### Первый разговор

Начните с одного приглашения — «Расскажите, что произошло в вашем мире и что сохранилось к началу игры». Если история уже дана, сразу отразите её в одной фразе. Не требуйте сначала выбрать жанр, термин из каталога или количество областей. Выясняйте масштаб и возможности героя, когда от них зависит решение.

При возобновлении прочитайте сохранённую основу. Отделите подтверждённое прошлое, рассказ людей, нынешнее положение и цель игрока. Определите, кто построил место, как им пользуются сейчас и почему прежний слой уцелел. Эпоха возведения относится к историческому месту. Игровая зона показывает его состояние. Отдельная вещь может быть давнее здания.

Агент отвечает за смысл свободного текста и работу с каталогом. Программа находит совпадения по словам, проверяет правила и сохраняет решения. Перенесите однозначные сведения в факты. Программа сама распознаёт некоторые явные формулировки о времени, религии и доступе. Проверьте их до показа. Слова «после гибели машин» могут описывать прошлую эпоху. Пользователь не обязан выбирать технические обозначения.

**Пример.** Город восстановили вокруг вычислительного центра. Люди называют его Оракулом. Это даёт основание предложить прежнюю автоматизацию. Природа веры и право на вход ещё открыты.

| Что уточнить у автора | Подходящее решение и цена | След в мире |
| --- | --- | --- |
| Кто слышит ответы Оракула? | Толкователи читают ответы вслух. Им приходится поддерживать доверие. | Решётка для просителей, контроль доступа у входа, недоступное без пропуска крыло. |
| Что осталось от прежних функций? | Публичный архив выдаёт копии. Главные записи защищены. | Читательский зал, стойка выдачи, отдельное хранилище. |
| Кому принадлежит место? | Две общины делят двор. Единства обряда нет. | Два подхода к общему порогу, разные знаки и один запрет. |

Это варианты авторской работы. Чтобы получить два подхода или особую загадку, согласуйте и внесите конкретные связи в проект. Одна метка профиля не гарантирует такой маршрут.

Соберите неизвестные, от которых зависят решения, в один блок. Вопросы привязывайте к конкретным последствиям. Предлагайте несколько вариантов и поясняйте рекомендацию. Пропустите уже решённое. Если автор разрешил выбрать самому, зафиксируйте делегирование. При новом конфликте сформулируйте именно его. Мелочи предложите сами и пометьте как допущения.

**Если верования не описаны**, предложите подходящие практики по функции места. У института это может быть совместная сверка показаний или светский регламент. Можно оставить вопрос открытым, отказаться от религии, выбрать светскую практику, несколько традиций или разные уклады в разных местах. Явный отказ от религии исключает автоматическое подношение. Культ предков и отсутствие религии не объединяются в одну запись. При сознательном исключении укажите общину и объяснение.

### Что показать до сборки

- Истина и предание. Что известно, о чём спорят, что выясняет игрок.
- Эпохи, общины, способы их сосуществования, изменения и следы. Для каждой рекомендации укажите основание, альтернативу и цену.
- Места и игровые зоны с их разными ключами. Важные здания внутри, направления пути и ограничения движения. Назовите условие открытия, видимую подсказку и путь обратно.
- Порученные решения, отклонённые кандидаты, местные исключения и оставшиеся противоречия. Отметьте черновые даты, координаты и связи.

Автору достаточно короткой схемы и содержательных названий. Для утверждения дождитесь решения по этой версии. При изменении исправьте только нужные ответы, покажите затронутые части и получите решение по изменившейся основе. Финальный код проверки защищает от случайного применения предыдущего набора решений. Он не служит доказательством согласия.

После утверждения экспортируйте в новый каталог. Дальнейшее редактирование — в исходниках данного мира. Не накладывайте новую выгрузку поверх отредактированного мира. Сравните её с ним и перенесите принятые изменения. Для уже собранного мира начните с `resume` и `scene --check`. Если исходники собираются другим инструментом, внесите изменения на той стороне.

## EN

### First conversation

Invite the author to describe what happened and what survives when the game begins. If the author already supplied a story, reflect it in one sentence. Read prior decisions before asking anything. Keep established history, what residents believe, current conditions and the player’s goal separate. Date each site by construction, consider the current users and preserve older origins on individual objects.

The agent interprets meaning and uses the catalog. The command line matches word stems, recognises some explicit declarations, checks constraints and saves decisions. Review automatic matches. A machine mentioned in a ruin may date the ruin only. Encode unambiguous statements as facts and use plain language with the author.

Imagine survivors built a town around a computer called the Oracle. Who hears its answers? Interpreters might separate petitioners from a service console, trading transparency for control. A civic archive might provide open reading rooms with supervised storage. Two competing communities might approach a shared courtyard from different sides. Discuss the cost and a visible trace for each proposal. Encode the actual links needed by a special route.

Group consequential unknowns into one tailored message. Offer a recommendation and alternatives with tradeoffs. Skip settled questions unless a genuine new contradiction appears. Propose minor decisions yourself and mark assumptions. Offer a plausible practice even when faith is unspecified. A research institute might accept a public witness practice or a secular procedure. Silence leaves the question open. An explicit absence of religion excludes automatic offerings. Record separate communities or scoped exceptions where appropriate.

### Foundation review

Show facts, conflicting traditions, periods, communities, practices, significant changes, surviving evidence, sites, buildings, zones, connections, intended traversal and goal. Show rejected candidates, delegation, assumptions, conflicts and what would change. Make provisional dates, coordinates and links visible. Wait for the author's decision on this foundation before compiling space. A token only protects against stale decisions. On correction preserve other choices, surface affected fields and renew the review.

Export to an unused directory. For an edited world, compare a fresh export and merge accepted changes at the source. Use `resume` and `scene --check` for existing projects. Preserve an external authoring pipeline if one exists.

## CLI

Команды ниже выполняет агент из корня навыка. Для файлов требуется разрешение автора. В режиме беседы те же решения можно вести в чате. / The agent runs the examples from the installed skill directory when file use is authorized. Chat-only work follows the same decisions.

```sh
python scripts/world.py catalog --audit
python scripts/world.py catalog knowledge.era.enlightenment
python scripts/world.py catalog place.institute
python scripts/world.py catalog source.orrery
python scripts/world.py interview ../draft --lang ru --title "Белое стекло" --story "В эпоху Просвещения учёные основали исследовательский институт. Религии нет. Вход по пропуску."
python scripts/world.py interview ../draft --fact culture=culture.academics --fact place=place.institute --answer "truth=Один опыт поставили дважды" --answer "goal=Сверить показания" --answer land=land.hills
python scripts/world.py interview ../draft --answer event=none --answer myth=myth.echo --delegate movement
python scripts/world.py interview ../draft --short
```

**Пример EN / English example**

```sh
python scripts/world.py interview ../draft-en --lang en --title "Glass station" --story "During the Enlightenment a research institute opened. No religion. Open to all."
python scripts/world.py interview ../draft-en --fact place=place.institute --fact culture=culture.academics --answer "goal=Compare readings" --answer "truth=Two readings disagree" --answer myth=myth.echo --answer land=land.hills --answer event=none --delegate movement
```

После согласования замените `TOKEN` текущим `approval`. / After approval, replace `TOKEN` with the current review’s `approval`.

```sh
python scripts/world.py interview ../draft --approve TOKEN --export ../glass
python scripts/world.py validate ../glass
python scripts/world.py scene ../glass --check
python scripts/world.py scene ../glass --inspect structure:institute.institute
python scripts/world.py scene ../glass --diff
python scripts/viewer.py ../worlds.html
```

| Ввод / Input | Что делает / Behaviour |
| --- | --- |
| `interview DIR` | Читать без записи. Состояние в `foundation.json`. / Read saved state without rewriting it. |
| `--fact k=v`, `--answer k=v` | Прямое утверждение из истории или решение автора. / Story fact or author decision. |
| `--delegate k`, `--delegate all` | Заполнить порученные нерешённые темы. / Fill only delegated open subjects. |
| `--reopen access` | Явно вернуть вопрос в обсуждение. / Explicitly reopen a question. |
| `--reject myth.gift=reason`, `--restore myth.gift` | Исключить или вернуть вариант. / Exclude or restore a candidate. |
| `--reason "…"` | Пояснить исключение и отличить его от ошибки. / Explain an intentional exception. |
| `--answer belief=none`, `--answer belief=belief.secular` | Нет религии или выбран светский порядок. / Explicit absence or chosen civic practice. |
| `--answer belief=belief.ancestors,belief.water` | Две традиции, вторая уточняет первую. / Two traditions with the second refining the first. |
| `--answer place=place.graveyard --site graveyard.contains=place.sanctum` | Храм на погосте в пределах одной зоны. / A temple on a churchyard within one zone. |
| `--answer place=place.institute@east,place.institute@west --site east.access=guarded --site west.access=shared` | Два института с общим типом и разными входами. / Two institutes, one type, different permissions. |
| `--site east.tags=automation,power` | Подтверждённые местные условия. / Confirmed local capabilities. |
| `--site "east.eraName=Век линз"`, `--site "east.community=House of Glass"` | Имена в данном мире. Также доступны `name`, `purpose`, `approach`. / World-local titles. Also use name, purpose and approach. |
| `--define FILE` | Принять отредактированные `localProposals.definitions` из отдельного JSON. / Import reviewed world-local definitions from a separate JSON file. |
| `--seed 17` | Сохранить значение для воспроизведения. / Persist a seed across revisions. |

Темы / Topics · `truth`, `era`, `culture`, `belief`, `myth`, `event`, `land`, `place`, `access`, `movement`, `goal`. Свободный текст / Free text · `truth`, `movement`, `goal`. Отключение / Explicit absence · `belief=none`, `myth=none`, `event=none`. Доступ / Access · `shared`, `guarded`, `procession`, `service`. Уточняйте условия прыжков и ворот в маршрутах и профиле движения. / Encode enforceable jumps and gates in routes and the movement profile.

## Data

| Уровень / Layer | Роль / Responsibility |
| --- | --- |
| [profiles](../assets/knowledge/profiles.json), [templates](../assets/knowledge/templates.json) | Ключи и свойства, признаки и применимость. / Identifiers, values, cues and applicability. |
| [recipes](../assets/knowledge/recipes.json), [roles](../assets/knowledge/roles.json) | Соседство, механики, находки, облик и размеры. / Neighbours, mechanics, discoveries, form and sizing. |
| [sources](../assets/knowledge/sources.json), [evidence](../assets/evidence.json) | Проверяемые наблюдения и основания. Авторские правила имеют `status=design`. / Observations and references. Design rules are authored interpretations. |
| `world.json` | Исторические места, эпохи, события, зоны и пути. / Local sites, dates, communities, events, playable zones and paths. |
| `scene-profile.json` | `knowledge` версии 1 связывает локальные ключи со списками `use`. Поздние изменения и локальные правки хранятся отдельно. / Map local keys to ordered use lists. Keep later changes and overrides separate. |
| `scene.json` | Снимок `strataweft.scene/2` с выбранными профилями, правилами, версиями, источниками и их получателями. / Frozen profiles, rules, versions, sources and actual recipients. |

```json
{
  "version": 1,
  "knowledge": {
    "version": 1,
    "eras": {"lens": {"use": ["era.enlightenment"]}},
    "cultures": {"board": {"use": ["culture.academics", "belief.secular"]}},
    "zones": {"school": {"place": "institute", "use": ["land.hills"], "access": "guarded"}}
  }
}
```

Ключи слева должны существовать в мире. Берите полный пример [«Тень полудня»](../assets/knowledge/meridian.json). Очерёдность предпочтений — эпоха, регион, общины, историческое место, зона, изменения и местные уточнения. Жёсткие условия совместно ограничивают выбор. Предпочтения уступают им. Несовместимые запреты и утверждения требуют решения автора. Локальные определения используют `era.local_*`, `culture.local_*`, `land.local_*`, `belief.local_*` или `myth.local_*`. Список источников оригинального авторского решения может оставаться пустым.

Use existing world keys on the left. See the complete [Meridian example](../assets/knowledge/meridian.json). Resolve era, region, communities, site, zone, changes and local overrides in order. Hard requirements intersect. Exclusions remove unavailable choices. Later eligible preferences win. Surface irreconcilable facts. Local definitions use the prefixes above and may have no external sources for original author decisions.

`knowledge.trace` ведёт от объекта к свойству и источнику. `used` возвращает всех получателей свойства. `targets` показывает применение шаблонов. `coverage` разделяет применение, вытеснение и отсутствие подходящих целей. `selection` содержит пропуски и причины. `roles`, `styles`, `climate` остаются в снимке. Сравните `scene DIR --diff` до согласованного `scene DIR --apply`. Исходный снимок сохраняется.

Follow `knowledge.trace` from an object to its property source. Use `used` for the reverse index and `targets` for template recipients. `coverage` separates application, displacement and no relevant target. Read omissions in `selection`. The scene includes roles, styles and climate. Review `scene DIR --diff` before an authorized `scene DIR --apply`. Existing snapshots receive a backup.

## Tests

Постройте [автономный просмотрщик](viewer.md). В «Тени полудня» сравните «Публичный», «Пропуск» и «Техника». Откройте институт, кабинет и шкаф. Осмотрите линию шкалы на дверце. Перейдите к башне по мосту и нижней тропе. `cups17` оставляет исходник истории нетронутым. Для контрольного маршрута используйте [инструкцию](generation.md).

Build the [offline inspector](viewer.md). Compare Public, Permit and Systems in the first example. Inspect the institute, collection room, old cabinet and its replacement door. Visit the signal tower by the bridge and lower trail. Select `cups17` to inspect a derived copy. Follow the [walkthrough](generation.md) for the controlled route.

Программный аудит проверяет ссылки, геометрию и заданные проходы. Остальные сочетания, восприятие эпохи человеком и удобство исследования требуют отдельного тестирования. / Automated checks cover references, geometry and specified walks. Other combinations, era recognition and the quality of exploration require playtesting.
