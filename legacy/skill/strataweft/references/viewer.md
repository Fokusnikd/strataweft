# Strataweft 1.7 · Автономный 3D-интерпретатор / Offline 3D inspector

[RU](#ru) · [EN](#en) · [scene.json](scene.md)

**1.7** · [Основа мира и образцы / Foundation and examples](knowledge.md). При запуске открыт институт. Кнопки «Публичный», «Пропуск», «Техника» меняют демонстрацию. «Сравнить» сохраняет ракурс. В режиме «Проверка мира» выберите в карточке мира институт, коллекционный кабинет или старый шкаф. Режим «Игрок» скрывает подсказки. В «Тени полудня» отличайте условные годы мира от исторических дат реальных прототипов.

The institute opens first. Use Public, Permit and Systems in World review. Compare preserves the camera. The three shortcuts lead to the building, a collection room and the old cabinet. Player mode hides the author’s notes. The dates belong to the fictional world.

**1.6** · [Два пути, действия, режимы знания и сравнение / Alternate routes, actions, knowledge and comparison](generation.md). Select `procession16` for the previous revised demo. Select the 1.5 entry for the legacy walkthrough below. Выберите «Дорога двух чаш · 1.6» для прежнего сравнения. Для прежнего маршрута ниже выберите версию 1.5 в списке миров. Ограничения геометрии ниже относятся к формату `spatial/1`.

## RU

Откройте готовый `strataweft-3d.html` двойным щелчком. Интернет, сервер, Python и учётная запись для просмотра не нужны. В исходном проекте соберите HTML один раз командой ниже. Сборщик требует Python 3.10+ и отказывается заменять другой файл. Запускайте из каталога навыка `skill/strataweft` или его установленной копии. Путь вывода укажите вне установки.

```sh
python scripts/viewer.py PATH/strataweft-3d.html
```

**Первый маршрут.** Выберите «Дорога двух чаш · 1.5» в верхнем меню. Нажмите «Открыть» или перетащите собственный `scene.json` версии `strataweft.scene/1` или `strataweft.scene/2`. Исходный мир, планировка, предыдущий атлас и объекты останутся как были. Для подготовки нового снимка используйте [команду scene](scene.md).

1. Уберите крыши клавишей R. В разделе «Объекты» выберите Верхний город. При наличии нескольких ярусов выберите нужный. Щелчок по геометрии открывает карточку. F наводит камеру на выбор. Домик возвращает общий вид.
2. Введите в поиск `instance:author.old`. В карточке сравните керамический корпус с дверцей из дерева. Решение о замене относится к 151 году. Для двух дубовых шкафов найдите `cabinet.oak`. Измените материал в разделе «Облик» с областью «Весь образец». Вторая копия получит тот же материал. У каждой сохранятся её замок, износ и история. У древнего шкафа свой образец.
3. Для прогулки от входа найдите `room:city.entry` и нажмите 3. Пройдите к `room:city.out`. Мост `connection:world.bridge` шириной 2 H спускается с отметки 4 H до входа на погост. Нажмите 2 для осмотра с любой стороны. Полёт не меняет условия.
4. В «Состояниях» снимите засов. Сокращение `connection:city.back` откроется для движения в обе стороны. Для проверки воды выберите `room:yard.spill` и переключите шлюз на той же панели. Сравните тот же ракурс. Если вода или закрытая дверь оказались под ногами, камера перейдёт на доступную площадку. «Сбросить состояния» возвращает исходные флаги.
5. У переходов с особым движением проверяйте площадки, направление, условия и кнопку применения. Попробуйте лифт в `tide`, ожидание и паром в `postal`, посадку и смену доступных путей в `echo`.

| Режим | Управление |
|---|---|
| 1 · Обзор | Тяните левой кнопкой для вращения, правой для сдвига. Колесо меняет масштаб |
| 2 · Полёт | WASD и перетаскивание мышью, Q/E для высоты, Shift для ускорения |
| 3 · Прогулка | WASD и перетаскивание мышью, Shift для ускорения. Учитываются проёмы, доступ, вода и габариты предметов |

**Сохранение.** В меню «Экспорт» каждый файл сохраняется отдельно. В следующий раз сначала откройте исходный снимок, затем через «Открыть» укажите геометрию или настройки. Смена мира сбрасывает временные состояния и внешний вид. Сохраните профиль перед переключением. Переключатель EN/RU переводит интерфейс. Авторский текст остаётся на языке мира.

- `scene.json` содержит исходные решения. Для загруженного файла сохраняется его исходный текст.
- `spatial.json` содержит рассчитанную геометрию. Версия компилятора, ссылка на снимок и воспроизведённый результат должны совпасть. Для пересчёта повторно откройте `scene.json`. При ошибке обратитесь к списку предупреждений. Выбор проблемной связи покажет её концы.
- `visual-profile.json` хранит свет, подмены стилей эпох, материалов и форм по ID. Приоритет каждого параметра у экземпляра, затем у образца и типа. Далее используются сохранённая форма и местные переделки. Неизвестная форма получает подпись и габаритный объём. Устаревшие ссылки профиля пропускаются с предупреждением.

## EN

Open the standalone `strataweft-3d.html` locally. Viewing needs no server, network or Python installation. To build the file once from source, run `python scripts/viewer.py PATH/strataweft-3d.html` from the skill directory with Python 3.10+. Use a fresh output path outside the installation. To bring your own world, open or drop a [saved scene.json](scene.md). The viewer keeps the original model intact. Use EN/RU to switch the interface. World text stays in its original language.

1. Select the two-zone `procession` demo (1.5). Press 1 for overview. Drag to orbit, right-drag to pan and scroll to zoom. R toggles the cutaway. Select a zone for its available floors. Click geometry to inspect. F focuses the selection. Home restores the overview.
2. Find `instance:author.old` and inspect the ceramic cabinet with its replacement timber door. Find `cabinet.oak`. In Style change the material for the shared variant. Check both copies, their local wear and lock, and the unaffected older cabinet.
3. Find `room:city.entry` and press 3 to walk. Use WASD, drag to look and hold Shift for speed. Reach `room:city.out` and cross the 2 H wide bridge from 4 H to 0 H. Press 2 to fly and use Q/E for altitude. Flight grants no flags.
4. In States, unbar the return link. Focus `room:yard.spill` and toggle the sluice. Compare before and after from the same viewpoint. A closed passage or rising water can move the walker to a safe landing. Reset restores initial conditions. Check the lift in `tide`, the tide and boat in `postal` and planting in `echo`.
5. Export source, geometry or style as separate files. Save your style before changing worlds. Open the source before the derived geometry or style. Reopening the source recomputes geometry. A mismatch is reported. Stale style keys are skipped. Each display property resolves from instance, shared variant, type and saved representation, with local changes applied to the result.

## Форматы / Data contracts

```sh
node scripts/spatial.js PATH/scene.json PATH/spatial.json
```

Дополнительно можно вызвать модуль без браузера через Node.js 18+. Выходной файл должен быть новым. При пропуске пути выводится JSON. Ненулевой код означает ошибку или нерешённые конфликты. / Optional headless use with Node.js 18+. Output goes to a new file or stdout. An error or unresolved problem returns a nonzero status.

| API / JSON | Назначение / Meaning |
|---|---|
| `Spatial.compile(scene)` | `strataweft.spatial/1` · `version`, `scene` = source integrity ID, `catalog`. Одна реализация для CLI и браузера / Same implementation in browser and CLI |
| `zones`, `spaces` | Смещение локальных планов в мировые координаты, улицы, дворы и комнаты / World offsets and hosts. +X east, +Y south, +Z up. H = hero height. `p` = base centre, `s` = width, depth, height |
| `parts`, `ports`, `edges` | Стены, проёмы, крыши, пролёты, ломаные, направление и условия / Stable IDs, source owner, rule, widths, landings, path and conditions. `walk`, `transfer`, `action`, `gap` |
| `items`, `markers` | Экземпляры, исходная точка `stand` и доступная `approach`. Отдельные игровые отметки и приводы / Placed objects, requested and clear stand points, separate game points and controls |
| `collisions`, `problems` | Габариты и блокировки. Разрыв сохраняет оба конца и исключает проход / Body limits, solid and conditional IDs. Failed joins retain both endpoints and deny traversal |
| `Spatial.context(scene, geometry)` | Временные флаги и движение / Transient `open`, `toggle`, `apply`, `safe`, `move`, `reset` |
| `strataweft.look/1` | `scene`, `light`, `eras`, `types`, `variants`, `instances`. Визуальные изменения без флагов / Style overrides only |

**Границы.** До 64 МиБ на входной файл. Дальность обзора и быстродействие зависят от компьютера. Программный 3D-рендерер использует Canvas 2D и буфер глубины. Рельеф и фасады схематичны. Зоны размещены по контурам планов, географические расстояния между ними условны. Способности и лифты представлены площадками и проверкой условий. Для проверки целостности снимка используйте `python scripts/world.py scene DIR --check`. В браузере проверяются структура и ссылки. Игровую физику и видимость проверяют при переносе в движок.

**Limits.** Files up to 64 MiB. The software renderer uses a depth buffer and Canvas 2D. Performance depends on scene complexity. Zone spacing, terrain and façades are schematic. Special moves and lifts use paired landings and requirements. The viewer checks structure and references. Use `python scripts/world.py scene DIR --check` to verify snapshot integrity. Test final physics and visibility in the destination engine.

Из корня репозитория с Node.js запустите `python tests/test_viewer.py`. Отчёт в stdout различает проверку отображения, сопоставление правил и текстовые записи. / Run `python tests/test_viewer.py` from the repository root with Node.js available. Its JSON report distinguishes mesh checks, rule mappings and catalog-only entries. All included geometry and rendering code are part of the MIT project.
