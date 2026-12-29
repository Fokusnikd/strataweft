# От исследования к проверке · Evidence to tests

[Машиночитаемый указатель / Local index](../assets/evidence.json) · [Расчёт и воспроизведение / How to run](generation.md)

## 1.7 · Как читать карточки источников / How to read the new source cards

[Дополнительный указатель](../assets/knowledge/sources.json) содержит наблюдения на двух языках. Поле `note` ограничивает утверждение конкретным наблюдением. Привязка `sources` у шаблона с `status=design` указывает контекст авторской интерпретации. Размеры, головоломки, обязанности вымышленных общин и численные параметры движения заданы библиотекой. Их проверяют на игровых примерах. У оригинальных решений без внешнего источника указано `provenance=strataweft`.

The [additional index](../assets/knowledge/sources.json) states a limited observation per source. A template’s context explains the inspiration behind an authored design. Distances, mechanics, invented social practices and game balance are design choices. `provenance=strataweft` marks original choices without external references. Inspect entries with `catalog source.ri` or `catalog knowledge.era.enlightenment`.

| Наблюдение / Observation | Решение в библиотеке / Interpretation | Проверка / Test |
| --- | --- | --- |
| [Публичные лекции и исследования / Public demonstrations and research](https://www.rigb.org/about-us/our-history) · [Механическая модель / Mechanical model](https://www.hsm.ox.ac.uk/orrery) | Соседство зала опытов и коллекции. / Neighbouring lecture and collection rooms. | Вход в крыло меняется отдельно от эпохи. / Change access independently of date. |
| [Вход с кровли / Roof access](https://whc.unesco.org/en/list/1405) | Спуск к жилому ярусу в `roofhouse`. / Descend to the occupied tier. | Проверить перепад и обратный подъём. / Check rise and return. |
| [Обряд в святилище / Sanctuary rituals](https://www.metmuseum.org/de/essays/greek-gods-and-religious-practices) · [Ориентация молитвы / Prayer direction](https://www.metmuseum.org/it/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-one/the-mosque) | Выбор обряда, порога и направления независимо от показной пышности. / Select rite, orientation and threshold independently of ornament. | Светский вариант не требует святилища. / A secular world requires no shrine. |
| [Dark Souls, перевод интервью / translated interview](https://soulslore.wikidot.com/das1-design-works) | Функция места переживает смену внешней темы. / Preserve function across a change in visual language. | При смене эпохи институт сохраняет назначение. / The institute keeps its purpose. |
| [Bloodborne](https://blog.playstation.com/2015/03/23/bloodborne-24-tips-for-survival/) · [Sekiro](https://gameinformer.com/interview/2018/08/21/hidetaka-miyazaki-on-sekiro-shadows-die-twice) | Выход с обратной стороны и разнесённые по высоте пути. / A return release and paths on different levels. | Проверить путь с закрытым вторым подходом. / Walk each route with the other one closed. |
| [Queen’s Domain, карта сообщества / community map](https://allthings.how/queens-domain/map/) | Предмет, комната и ярус связаны. / Associate a discovery with its room and tier. | Проверить опору предмета и подход к нему. / Check the carrier and usable approach. |

[Интервью и модель / Interview and data](knowledge.md) · [Воспроизведение / Reproduction](generation.md). Карты, иллюстрации и модели из источников не входят в поставку. / The distribution contains no maps, images or models from the cited games.

## Охват / Coverage

| Игра / Game | Записей / Rows | Путь или состояние / Route or state | Описание / Description | Только индекс / Index only |
|---|---:|---:|---:|---:|
| Dark Souls Remastered | 29 | 18 | 4 | 7 |
| Bloodborne | 16 | 7 | 2 | 7 |
| Queen’s Domain | 15 | 6 | 4 | 5 |
| Sekiro | 10 | 10 | 0 | 0 |
| Всего / Total | 70 | 41 | 10 | 19 |

Единица учёта — запись указателя. Размеры областей и масштаб карт различаются. У 65 источников есть адрес, вид свидетельства, место проверки и собственная краткая заметка. В базе 26 правил. Открывайте `area` → `source` → `sources`, затем `rule` → `rules`. В `edition` отмечена редакция, если она известна. Неустановленный патч остаётся неизвестным. Материалы Remastered и дополнений не доказывают идентичность версий. Перепечатка, иной этаж и другой язык одного сайта не дают независимого подтверждения. Счётчик коллекций учитывает домены, не независимость авторов.

Each row describes a named area in a consulted index. The atlas scale, date and game build vary. Use the specific edition, source section and uncertainty before applying a rule. A guide can establish a path without establishing intent. A creator interview can explain an intention without establishing reachable geometry. A single counterexample can overturn a proposed universal rule. No claimed whole-game frequencies.

## Как устроены маршруты / Traversal cases

- **Dark Souls I.** [Разбор исходного замысла в переводе](https://www.barnardtranslations.com/post/dark-souls-design-works) объясняет, зачем менять положение места отдыха. [Храм Огня](https://darksouls.wikidot.com/firelink-shrine) и [окрестности прихода](https://darksouls.wikidot.com/undead-parish) дают пример повторного входа с другой высоты. Вводимое правило — измерять возврат между одними и теми же точками после отпирания. [Изменение уровня воды](https://darksouls.wikidot.com/new-londo-ruins/noredirect/true) требует проверки по состояниям. [Озеро](https://darksouls.wikidot.com/ash-lake) даёт контрпример обязательному кольцу. Для длинного берега имеет смысл отдых на разных концах.
- **Bloodborne.** [Интервью о городе](https://www.gigazine.net/gsc_news/en/20150402-bloodborne-miyazaki-hidetaka-interview) даёт культурный контекст. [Маршрут через дом](https://bloodborne.org/map/central-yharnam/) и [уличные ворота](https://bloodborne.wikidot.com/central-yharnam) подсказывают, как совместить городской проход и возвращение к знакомой точке. [Этажи учебного корпуса](https://bloodborne.wikidot.com/lecture-building) различаются ролью в продвижении. Поэтому соседство на плане само по себе не даёт доступ. По [смене состояния района](https://bloodborne.wikidot.com/hypogean-gaol) проверяем, что знакомый адрес может перестать быть доступным обычным способом.
- **Sekiro.** [Обсуждение вертикальности](https://stevivor.com/features/interviews/hidetaka-miyazaki-on-sekiros-level-design-verticality/) и [интервью о движении](https://blog.playstation.com/2018/07/13/interview-miyazaki-on-the-limbs-and-lore-of-sekiro-shadows-die-twice/) обосновывают внимание к местам посадки. [Верхний подход к замку](https://www.powerpyx.com/sekiro-shadows-die-twice-ashina-castle-walkthrough/), [проём со стороны обрыва](https://www.powerpyx.com/sekiro-shadows-die-twice-ashina-reservoir-walkthrough/) и [возвращение в изменённый узел](https://www.psu.com/news/sekiro-shadows-die-twice-ashina-castle-invaded-walkthrough/) разбираются отдельно. Разрешение двигаться над препятствием требует свободного пространства и пути после посадки. Резерв в 25% — наша настройка, в источниках такого норматива нет.
- **Queen’s Domain.** [Объяснение создателей](https://blog.playstation.com/2026/12/02/how-the-design-of-queens-domain-created-a-vast-secret-filled-world/) связывает обучение с наблюдаемым действием. [Карта храма](https://queensdomainmap.wiki/maps/obmuer-temple/) отдельно указывает поверхность и два подземных слоя. [Указатель замка](https://queensdomainatlas.com/areas/siraatsu-castle.html) и [указатель пещеры](https://queensdomainatlas.com/areas/rotting-cavern.html) различают сундуки и двери, их соотношения различны. Подсказка не обещает добычу за каждой стеной. Разрешаем осознанно пустую категорию. Метка для автора отделена от подсказки игроку.

| Решение / Design choice | Проверяемое следствие / Observable outcome | Когда отклонить / Reject when |
|---|---|---|
| Верхний путь и русло / High and low ways | Разные входы, общий ориентир, реальный просвет / Distinct doors, shared reference, headroom | Обход снимает обязательный замок / Skips a progression lock |
| Возврат / Return | Сравнимые прогулки до и после / Compare both walks | Новая дверь увеличивает путь / Longer return |
| Обманная стенка / Secret panel | Видимый дефект, физическая ниша, выход тем же путём / Cue, usable space, exit | Преграда ничего не меняет / No physical effect |
| Затопление / Flood | До осушения нет доступа к нижней метке / No lower clue until drained | Видимое дно уже доступно / Premature access |
| Посадка / Landing | Устойчивость при отклонении по времени, скорости и ширине / Tolerances | Можно проще или мешает потолок / Easier alternative or low headroom |

## Миф и заказчик / Myth and patronage

Мотив выбирается как гипотеза. У [Атрахасиса](https://www.metmuseum.org/art/collection/search/321999) от катастрофы остаётся память о спасении. В [исходе из пустыни и рассказе о воде](https://www.biblegateway.com/passage/?search=Exodus+17%3A1-7&version=NLT%3BNET%3BNIV%3BNKJV%3BKJV) важен дар. [Правила сбора пищи](https://bible.usccb.org/bible/exodus/16) ограничивают накопление и вводят календарное исключение. В [предписании об обязательствах](https://bible.usccb.org/bible/deuteronomy/15) спорно толкование срока взыскания. [Гимн Деметре](https://www.uh.edu/~cldue/texts/demeter.html) даёт сюжет утраты и обусловленного возвращения. Одно предание может оставить общую меру и след ремонта без храма. Запрет можно выразить расписанием, правом доступа или изменением маршрута. Любая новая правка авторского канона требует рассмотрения.

[Средневековое паломничество](https://www.metmuseum.org/es/essays/pilgrimage-in-medieval-europe) объясняет поток людей и значение реликвий. На [Бали](https://whc.unesco.org/en/list/01194/) культовые места связаны с коллективным управлением водой. [Шуштер](https://whc.unesco.org/en/list/1315) показывает рабочие сооружения на перепаде высоты, а [кяризы](https://whc.unesco.org/en/list/1506/) позволяют читать скрытое направление по следам на поверхности. Пример [долины Деруэнта](https://whc.unesco.org/en/list/1030) связывает промышленное строительство с трудом и водой. [Реестр Банка Англии](https://historicengland.org.uk/listing/the-list/list-entry/1079134?section=overview) показывает сохранение частей разных периодов. [Описание вычислительных центров самого оператора](https://datacenters.google/discovering-data-centers/how-does-google-design-its-data-centers/) даёт инженерный контекст одной организации. Силуэты шахт, пилонов, хранилищ и рёбер охлаждения в примерах Strataweft — авторские условности.

A useful chain starts with a need and a local account. Identify who controls resources, who builds, who performs the rite and who repairs the place later. Compare at least two compatible interpretations, such as procession versus distributed water maintenance. Reject the temple if the story gives no evidence of worship. Try a marker, common store or maintenance shaft. Keep a transported object's earlier fabric distinct from a later repair. The demo's fictional patrons, machines, architecture and rewards are original design decisions.

## Границы / Limits

В `gaps` сохранены ссылки с ограниченным доступом. Для [записи прохождения](https://www.youtube.com/watch?v=0RXuGFHg80o) указатель глав выделяет 08:10, 19:35 и 37:10. Видеоряд не проверен покадрово. Интерактивные WebGL-планы частично доступны лишь текстом. В браузере проверены элементы выбора слоёв храма, геометрия сторонней карты не измерялась. До использования непроверенного фрагмента выберите точную сборку, установите этаж и состояние, проверьте путь в обе стороны, сопоставьте рукописную схему с независимым источником. При расхождении оставьте обе версии и статус «не проверено».

The evidence file includes locators and original notes. Entries marked index only or video chapter only must remain proposals until the route and state are independently checked. No borrowed maps, meshes, dialogue, game images or translations ship with this package. The MIT license covers Strataweft contributions. Linked material remains subject to its own terms.
