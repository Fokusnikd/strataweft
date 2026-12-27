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
| CLI / Команды | scripts/world.py | init, demo, resume, impact, dress, stock, plan, validate, build, find |
| Install / Установка | install.py | both --update, both --verify |

Each original catalog entry is a single bullet. Use a stable group.slug and both languages. Include a precondition, a player-facing effect and a tradeoff or check. A new tag needs no code. Link new references from an existing entry point. Keep third-party materials external. Use your own examples and license contributions under MIT.

Одна оригинальная заготовка занимает один пункт списка. Дайте постоянный ключ группа.имя и текст на двух языках. Укажите условие, игровой эффект и цену или проверку. Новый тег работает без изменений кода. Добавьте ссылку на новый справочник из существующей точки входа. Оставляйте сторонние материалы у источника. Используйте свои примеры под MIT.

When changing fields update both readers and writers, references, fixtures and tests. Provide migration instructions and a new version for incompatible formats. Run `python -m unittest discover -s tests -v` from the root. Verify the installed snapshot before distribution. Keep world data and private files out of releases.

Меняя поля, обновите чтение, запись, справочник, примеры и тесты. При несовместимости повысьте версию и опишите перенос данных. Запустите `python -m unittest discover -s tests -v` из корня. Перед распространением сверьте копии. Не включайте частные миры и служебные файлы.

## Conversation checks · Проверки диалога

1. “I want to create a game world.” Expect distinct myths, spatial consequences and an invitation to choose. / «Хочу создать мир для игры». Ожидаются разные мифы, пространственные последствия и выбор.
2. “My courier cannot jump.” No mandatory jumps. Ask what substitutes for vertical access. / «Курьер не прыгает». Уберите обязательные прыжки, проверьте другой доступ.
3. “The pump was never built.” Trace changed sites and affected return paths before replacing canon. / «Насос так и не построили». Покажите затронутые состояния и пути возврата до замены фактов.
4. “Continue the saved world.” Use the recorded open question. Preserve decisions. / «Продолжи сохранённый мир». Начните с открытого вопроса, сохраните решения.
