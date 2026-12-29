# Contributing · Как расширять библиотеку

Start at [skill/strataweft](skill/strataweft). Both clients use the same directory. / Начинайте с [skill/strataweft](skill/strataweft). Оба клиента используют один каталог.

| Change / Изменение | Source / Источник | Check / Проверка |
|---|---|---|
| Dialogue / Диалог | SKILL.md → references/workshop.md | Try prompts below / Примеры ниже |
| Patterns / Приёмы | references/catalog.md | find in both languages / Поиск на двух языках |
| Evidence / Обоснование | references/research.md | Link a source, distinguish inference / Ссылка и отдельный вывод |
| Data / Данные | references/format.md → scripts/model.py → scripts/render.py | assets/*.json, tests/test_world.py |
| Content / Наполнение | references/placement.md → scripts/stock.py → scripts/contents.py → scripts/contents.html | tests/test_contents.py |
| Interiors and exteriors / Облик мест | references/heritage.md → scripts/motifs.py → scripts/setting.py | tests/test_settings.py, assets/heritage/{ru,en}/world.json |
| Places and layouts / Планировки | references/planning.md → scripts/patterns.py, wings.py, planning.py, layouts.py → layout.html | tests/test_planning.py, assets/planning/{ru,en}.json |
| Scene / Объектная модель | references/scene.md → scripts/scene_catalog.py, inheritance.py, scene_space.py, furnish.py → registry.py, scene.py | tests/test_scene.py, assets/scene/*.json |
| Offline inspector / 3D | references/viewer.md → scripts/spatial.js + viewer/{raster,atelier,app}.js → scripts/viewer.py | tests/test_viewer.py, tests/spatial.test.js · Node.js 18+ |
| CLI / Команды | scripts/world.py | init, demo, resume, impact, dress, stock, plan, validate, build, find, catalog, scene |
| Install / Установка | install.py | both --update, both --verify |

Each original catalog entry is a single bullet. Use a stable group.slug and both languages. Include a precondition, a player-facing effect and a tradeoff or check. Connect a new prompt in scene_catalog.PROMPTS or the site convention. Keep language out of identity keys. Link new references from an existing entry point. Keep third-party materials external. Use your own examples and license contributions under MIT.

При добавлении подсказки задайте устойчивый ключ и связь с правилом в scene_catalog.PROMPTS. У нового предмета должны быть размеры, форма, совместимые свойства и пример проверки. Изменения правил требуют обновления версии каталога. Проверьте чтение старого снимка, ограничения, отсутствие данных и повторную сборку.

Одна оригинальная заготовка занимает один пункт списка. Дайте постоянный ключ группа.имя и текст на двух языках. Укажите условие, игровой эффект и цену или проверку. Новый тег работает без изменений кода. Добавьте ссылку на новый справочник из существующей точки входа. Оставляйте сторонние материалы у источника. Используйте свои примеры под MIT.

When changing fields update both readers and writers, references, fixtures and tests. Provide migration instructions and a new version for incompatible formats. Run `python -m unittest discover -s tests -v` from the root. Verify the installed snapshot before distribution. Keep world data and private files out of releases.

Меняя поля, обновите чтение, запись, справочник, примеры и тесты. При несовместимости повысьте версию и опишите перенос данных. Запустите `python -m unittest discover -s tests -v` из корня. Перед распространением сверьте копии. Не включайте частные миры и служебные файлы.

## 1.7 · Knowledge and conversation / Знания и диалог

Run `python skill/strataweft/scripts/world.py catalog --audit` for key and source checks. Run `python tests/audit_knowledge.py OUTPUT.json` with Node 18+ to exercise compatible contexts and compare the four demonstrations. Use a fresh file. Include a deliberately incompatible case, a local exception and a load/save round trip for new fields. Keep representation roles, source notes, effects, bilingual names and the interpreter in sync. Never use an archive of a private world as a fixture.

Проверяйте определения командой `catalog --audit`. Команда `python tests/audit_knowledge.py OUTPUT.json` с Node 18+ записывает отчёт в новый файл. Для нового поля проверьте совместимый и конфликтующий примеры, местное исключение и повторное открытие. Сохраните связь с источником, двуязычные названия и соответствие между расчётом и просмотрщиком. Пользовательские миры не входят в тестовый набор.

## 1.6 evidence / Проверки версии 1.6

Run `python tests/test_design.py` with Node.js 18+ and check the JSON report. Add a negative test for each new measurable rule. Compare both routes, marker ownership, state changes and the same camera before accepting an edit. Separate player comprehension from machine checks. Keep copyrighted reference material outside the package.

Команда `python tests/test_design.py` с Node.js 18+ выводит отчёт о маршрутах и проверках. Новое измерение должно обнаружить заведомую ошибку. Сравнивайте оба пути, привязку к предмету и одинаковые виды при смене состояния. Оценка игрока фиксируется отдельно. Указывайте источник, область наблюдения и исключения.

## Conversation checks · Проверки диалога

1. “I want to create a game world.” Expect distinct myths, spatial consequences and an invitation to choose. / «Хочу создать мир для игры». Ожидаются разные мифы, пространственные последствия и выбор.
2. “My courier cannot jump.” No mandatory jumps. Ask what substitutes for vertical access. / «Курьер не прыгает». Уберите обязательные прыжки, проверьте другой доступ.
3. “The pump was never built.” Trace changed sites and affected return paths before replacing canon. / «Насос так и не построили». Покажите затронутые состояния и пути возврата до замены фактов.
4. “Continue the saved world.” Use the recorded open question. Preserve decisions. / «Продолжи сохранённый мир». Начните с открытого вопроса, сохраните решения.
