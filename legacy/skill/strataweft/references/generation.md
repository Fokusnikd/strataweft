# Strataweft 1.6 · Проверяемый мир / Inspectable worlds

[Примеры исследования / Evidence](evidence.md) · [Профиль перехода / Design block](../assets/design/procession.json) · [Контраст / Other patrons](../assets/design/dispatch.json) · [Профиль движения / Movement lanes](../assets/design/course.json)

**1.7** · [Новые профили, интервью и демонстрации / New profiles, interviews and examples](knowledge.md). В списке миров выберите «Дорога двух чаш · 1.6» для приведённой ниже проверки. / Select the Two Cups 1.6 example for the walkthrough below.

## Сборка / Build

`python scripts/world.py find обряд` · `python scripts/world.py catalog evidence.rite` · `python scripts/world.py catalog evidence.`

Python 3.10+ · Node.js 18+ для расчёта без браузера / for headless checks. Из каталога навыка / from the skill directory. Введите путь к новой папке вне установки / use a new destination outside the installation.

```sh
python scripts/world.py demo PATH procession16
python scripts/world.py scene PATH --diff
python scripts/world.py scene PATH --apply
python scripts/world.py scene PATH --check
node scripts/spatial.js PATH/scene.json PATH/spatial.json
node scripts/proof.js PATH/scene.json --fields
python scripts/viewer.py PATH/viewer.html
```

Варианты `procession16`, `dispatch` и контрольные `procession`, `echo`, `postal`, `tide` встроены в автономный просмотрщик. Для своего мира откройте его `scene.json`. Сначала откройте снимок, затем при необходимости соответствующий `spatial.json`. Оба пути используют один расчёт. Никакой внешней модели для повторного открытия.

Use `--fields` for the complete inventory, omit it for measurement rows. Check the exit code, conflicts, evidence limits and the scope of successful checks separately. The viewer adds mesh checks. Old snapshots are read unchanged. To try version 2 on an existing project, preview a separate copy of its profile with `"design": {"version": 1}` and inspect the diff. Reverting the profile can remove authored discoveries. Review removals before accepting them. Never replace the original on open.

## От истории к объекту

1. Запишите правду мира и веру жителей отдельно. Предложите два варианта из `assets/evidence.json`. Сравните власть, доступ, труд, технологию и исключения. В `scene-profile.json` поместите блок `design`. Укажите версию 1 и `seed`. В `belief` хранится предание, в `truth` подтверждённая история, в `motifs` принятые мотивы. Чтобы отслеживать изменение текста мифа, зафиксируйте `factDigest`. Получить его можно из первой пробной сборки в `design.story.factDigest`. При смене мифа сверяйте смысл до обновления подписи. Слова из текста дают предложения. Автоматическое принятие трактовки запрещено.
2. Для значимых мест выберите `authorities[zone]` с полями `role, name, reason, work`. Роли `procession, cooperative, treasury, industry, compute, civic` определяют сооружения во дворе. Укажите фактического заказчика, исполнителя и пользователя. По умолчанию предлагается строитель из истории места. Одна технология может обслуживать разные институты. Рельеф `relief[zone]` принимает `terraces, bank, cliff, plain`. Лестница на подтверждённой равнине без обоснования вызывает конфликт. На подвижных планах обряд и перепад дают террасы, доступ на верхний ярус и расширение улицы. Закрепления сохраняют приоритет.
3. Выбирайте путь с учётом истории и запоров. `crossing` задаёт двусторонний незапертый верхний путь, отдельный боковой вход, название и причину. Текущая схема рассчитана на соседние области с пролётом слева направо и входом со стороны соседней зоны. В иных случаях выберите подходящую схему вручную. Для поворотов учитываются стоимость, доступные проёмы, препятствия и параметры вариативности. При конфликте повторите с компактной схемой и проверьте `rejected`. Проектные координаты и мировые позиции различаются.
4. Сначала укажите цель и роль находки. `bindings` приводит старую точку к предмету с деталью или к помещению. `discoveries` содержит тип, помещение, причину, подсказку, результат и условия. Для ларца нужна реальная модель сундука. Для специальной ниши нужен свободный подход. Участки без находок допустимы. Явные пропуски `review.empty` сохраняются. В готовой геометрии проверяйте `owner, carrier, part, p, approach, requires`. Точность `sketch` относится к историческому плану. Строителю передавайте рассчитанное положение. `goal.control` завершает задачу. `world.goal` указывает целевую область старой модели.
5. Проверьте цепочку в обе стороны. Видимое имя ведёт к стабильному адресу. Сигнал о конфликте требует местного исправления. Инвентаризация полей различает исходные сведения, справку, предложения, измеренные результаты и поля без независимой проверки. Последние не дают положительного результата. Список исходных полей доступен внизу карточки мира, полный отчёт выгружается в JSON.

## Как пройти демонстрацию

- **Проверка мира, 4.** Откройте карточку зоны 01 или щёлкните по крыше. Через храм, зал и шкаф перейдите к дверце и свидетельству. Литейщики сделали шкаф в 45 году, хранители заменили дверцу в 151 году. Общий материал меняется в «Облике». У образца есть ссылки на его экземпляры. Внутри «Точек и фильтров» выбирайте категорию, эпоху, этаж, состояние и задание. Кнопка «Сравнить» сохраняет камеру и меняет демонстрацию. Состояние осмотра при этом сбрасывается.
- **Игрок.** Начало в притворе. По верхнему пути идите через боковой неф, зал приношений и выход на мост. В зале можно осмотреть шкаф и открыть короткий путь обратно. От выхода есть боковая ветвь в нишу. У стены прерывается ряд заклёпок. Нажмите E, шагните вперёд и снова нажмите E. С моста войдите в погост и пройдите в боковую нишу к приводу.
- **Нижний путь.** Выйдите из притвора во двор между пилонами, идите по старому руслу мимо шахт, пройдите под мостом и войдите через боковое отверстие. Из этой ниши оба пути ведут к одному приводу. Отведите воду, через зал доберитесь до водосброса и поверните маховик. Для дополнительного задания сначала осмотрите клеймо шкафа, затем знак на дне.
- WASD и перетаскивание мыши управляют движением и поворотом. Shift ускоряет, E выполняет ближайшее действие. Пробел прыгает по направлению взгляда на открытой местности. Для профилей с дополнительными способностями C и V вызывают двойной и тройной прыжок, G — захват, B — спуск, X — рывок, два прыжка и второй рывок. У основной демонстрации достаточно ходьбы. Вкладка «Состояния» управляет осмотром. Возврат в режим игрока начинает новое прохождение.
- Для проверки глазами выключите метки и подписи. Сравните двор храма и архив `dispatch`. Спросите нового наблюдателя, кто здесь распоряжается ресурсом, где следующий вход и какие следы старше зданий. Ответы человека отмечайте отдельно от автотестов.

## Interpretation, movement and checks

Capture belief, historical evidence and proposed motifs separately. Use the story to choose who controls resources, who built each site, who paid for it and how it survived. A private rite can reject the public approach. A shared water system may use an ordinary courtyard. Store approved decisions under `design`. See the linked examples for the exact keys. A recorded myth digest catches stale interpretations. On an editable plan a pilgrimage can change street width and elevation. A reused cabinet keeps its maker, prototype, repair and clue. Evidence bindings may refine approximate positions only. Preserve deliberate omissions.

The primary demonstration has two walks. From the vestibule go through the nave and offering hall to the bridge, or go outside past the pillars and follow the old conduit beneath the bridge. The upper route reaches the cemetery entrance. The lower one enters the control recess directly. Use E to drain the spillway and turn the intake wheel below. Inspect the cabinet before the lower mark for the optional quest. The broken rivet pattern points to a panel. Move into the niche after opening it. Use **4** for world review, select a roof to see its building, and open the point filters to find a category, state, floor, period or quest. **Compare** preserves the camera between editions. **Player** resets the state, hides the author tools and starts on foot. State previews are excluded from completion. Space jumps outdoors. C, V, G, B and X require the corresponding additional skills.

| Контракт / Contract | Смысл / Meaning |
|---|---|
| `scene/2` | Исходный мир, реестр, профиль и обязательства / World, registry, design profile, proposed and accepted decisions, obligations |
| `spatial/2` | Восток X, юг Y, вверх Z. H равна росту / East X, south Y, up Z. H is body height. Box positions use XY centre and base Z |
| `land.cells, heights` | Две грани на ячейку от СЗ к ЮВ. Пустота означает воду вне опоры / Two triangles per tile on the NW–SE diagonal. Void cells have no ground support |
| `passages, land.under, hollows, piers, trail` | Независимые уровни, просветы, препятствия и подсказки / Separate supports, overhead space, obstructions and visual route |
| `spaces, parts, edges, ports, barriers` | Опоры и физические проёмы, пролёты, запоры / Surfaces, apertures, spans and physical gates |
| `markers, finds, design.goal` | Улики, находки, подходы и результат / Markers, discoveries, approach and objective |
| `motion` | H. Base profile in `land.js`. Counts per landing in `abilities`. Authored landing trials in `course.json` |

**Границы проверки / Limits.** Проверка наружной поверхности использует конечную сетку проб. Отдельное прохождение выполняет шаги до 0,07 H. При исчерпании бюджета сохраняется статус «не доказано». Проверяются заданные маршруты и сочетания действий, а не все мыслимые траектории игрока. Прыжки — приближённая модель с запасом. Места подвижных объектов и неразобранные поля требуют отдельной проверки. Точный экспорт в движок и человеческая оценка читаемости сюда не входят.

The world compiler regenerates a deterministic candidate, then reports affected records. Review deltas before applying. A measured property is stronger evidence than a consumer declaration. The exterior flood sample is bounded. Finite probes cannot certify every possible bypass. The movement course tests tolerant envelopes including drop, grip, headroom, reduced speed, timing and lateral offsets. Engine physics, live playtesting and independent interpretation of architecture remain separate tasks. No online service is used at runtime.
