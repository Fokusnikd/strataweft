# Offline viewer / Автономный просмотр

Open the HTML directly. No server, CDN, account or world-generation service is required. Use the top left menu for bundled examples or **Open** for an exported `strataweft.world/2` JSON. The viewer never writes back to the source. A draft, design or 1.7 scene requires the corresponding builder. Switch interface language with RU/EN. World text and source notes stay in their authored language.

Откройте HTML как обычный локальный файл. Вверху слева — выбор мира, под ним — ориентиры. Вкладка **Объекты** ищет по названию, свойству или идентификатору. Выберите предмет и нажмите **Показать в 3D**. В карточке доступны история, создатели, общий образец, локальная правка и раздел **Где это видно**. Щелчок в самой сцене тоже открывает карточку. Значок панели справа вверху освобождает место для карты.

| Control | Action / Действие |
|---|---|
| Orbit / Обзор | Drag to orbit, right drag or Shift-drag to pan, wheel to zoom. Левая кнопка вращает, правая перемещает, колесо меняет масштаб |
| Fly / Полёт | WASD and mouse drag, Q down, E up, Shift faster. Свободный осмотр без коллизий |
| Walk / Прогулка | WASD, drag to look, E to interact, Space to jump. Shift dashes only if available. R возвращает на старт с сохранением действий |
| Inspect / Осмотр | Hover, select, search, focus. Поиск и подробная карточка |
| X, M, H | Roof cut, discovery markers, frame world. Срез, метки, общий вид |
| Layers / Слои | Ground level and marker filters. Фильтры категорий позволяют оставить только нужные находки |
| Review / Проверка | Play a recorded walkthrough, preview a gate or water state, reset. Меняйте запоры и уровень воды независимо от даты |
| Compare / Сравнить | Left selector controls the reference date. Drag the divider or use arrows. Цветом можно отметить добавления, изменения и утраты |

## Дорога двух чаш

1. Сначала выберите **Храм верхней чаши**. Нажмите **Сравнить**. В левом списке поставьте 45, на нижней шкале 229. Передвиньте разделитель. Слева появятся корпуса цеха, справа — храм с башней. В 88 году спасённый шкаф уже на верхнем складе. Обет 148 года предшествует храму 151 года.
2. Завершите сравнение. Найдите **Старый шкаф с клеймом**. У него железный корпус и поздняя деревянная дверца. У двух статуй общий образец. У одной повреждена рука.
3. Выберите **Ступени водосброса**. В **Проверке** включите **Отвести воду**. Ступени останутся на месте, станет доступен впуск. Отключение предварительного просмотра затвора снимает зависимые эффекты. В 157 году затопления после прорыва ещё нет.
4. Для самостоятельной прогулки смотрите на храм со старта. Служебный запор открывается изнутри. Подсказка у шва ведёт к ларцу. На другом берегу найдите верхнюю площадку лестницы за боковым помещением. Спустите воду, пройдите до маховика и вернитесь. Для проверки независимости отключите одну переправу. Проход по руслу возможен без ларца и сбора улик.
5. В **Проверке** есть два повтора. Каждый показывает запись прохода контролируемого тела и список пройденных точек в данных `walks`. После закрытия повтора восстанавливается прежний ракурс и состояние. Повтор не является доказательством удобства управления для игрока.

## Reading the evidence

A historic snapshot records a site state. The timeline is for observation. Walking resumes in the present. A dry crypt is a gameplay state of the same model. When comparing, the left is the reference snapshot without player flags. Reset on the right for a purely historical comparison. A bright marker on a hidden item is an inspection aid. Turn markers off to judge the spatial clue alone.

Each route uses graph selection followed by physical sweeps. The independent controller test sends continuous directional input at three sampling rates with both special abilities disabled. It checks actual contact with the chosen deck, interactions, end position and falls. Do not infer player wayfinding quality from a green test. The scene is a stylized model and uses simplified proxies. It is not a full character or combat simulation.

## Из библиотеки · Library use

Вкладка **Проверка** показывает решения для выбранного периода. В ней можно перейти к записи, увидеть прямое применение, дополнительные основания и замену. В карточке здания раскройте причины выбора, отличительные признаки, доступ и происхождение предметов. При сравнении сначала выберите точку обзора. Для проверки действий героя вернитесь в настоящее.

В **Соли на кровле** осмотрите Соляную скалу. Сравните святилище и склад, включите разрез и проверьте, на какой стороне входа доступен знак допуска. В двух вариантах **Голоса плавильни** меняется право на обслуживание. В **Границе трёх садов** второй подход проходит вокруг среднего участка. Неполный предварительный просмотр помечает исключённые места и не разрешает утверждение.

In **Review**, look at library use for the selected date. Follow an adoption or substitution to the building and check its supporting evidence and access. In **Salt on the Roof**, compare the early shrine with the store from the same viewpoint. Cut away the top and check the credential before the locked door. In the two **Voice of the Foundry** examples, compare workshop access and guarded storage. In **Three Orchards**, follow the second path around the middle site. A diagnostic preview may omit a conflicting site or connection.

## Почему здесь этот предмет · Following a decision

В автономной сцене `ford` откройте «Проверку». В поле «Фраза, название, признак или ключ» укажите `soc.timbuktu`, выберите архив и раскройте результат. Ссылка на полки ведёт к предмету в сцене. В карточке зоны доступны фразы, спорные и исключённые варианты, решения и происхождение свойств. Переключение на другой период меняет область поиска. Сравните `item:case` с полками. Отремонтированная дверца шкафа и исходный корпус имеют разные даты.

In the `bell` example follow the keeper’s permission, then switch periods. The drive controls persist after the repair station is lost. **Review** offers a site selector, filter and search for new worlds with `meaning`. Click an implemented result to inspect its physical owner. Purely hypothetical and excluded decisions can have an explanation without a mesh. Older demos retain the evidence originally recorded in them.
