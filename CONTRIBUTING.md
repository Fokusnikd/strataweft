# Contributing · Участие в разработке

## English

When `--previous-dir` also contains `strataweft-2.2.0.zip`, both temporary clients test upgrade and rollback from 2.2.

Start with the [authoring guide](docs/guide.md) and [catalogue sources](skill/strataweft-2/references/sources.md). Keep changes reproducible from the checked-in data. For a new rule, show a story where the cause changes a physical result and a case where the rule should stay out. For a user-facing change, update both languages. Include only original or appropriately licensed material, with evidence links and limitations. Keep personal projects, transcripts, credentials and build results out of commits.

Use Node.js 18+ and Python 3.10+ from the root. Use a fresh output directory. No package installation is required.

```sh
python -B tests/test_install.py
node tests/verify.js work/audit.json
node tools/coverage-report.js work/audit.json work/library.html
node tools/route-report.js work/audit.json work/routes.html
```

Create `work` first if it does not exist. For a release, the following commands perform the checks again inside the source archive, build the offline ZIP, verify disposable installations and generate a public static subset. Use separate empty output folders.

```sh
python -B tools/release.py --out work/release
node tools/site.js work/release work/site
```

To include historical upgrade tests, pass `--previous-dir PATH` to the release command. Supply the original `strataweft-2.0.0.zip` and `strataweft-2.1.0.zip` there. For a new skill version update the version and its verified installation fingerprint together. Keep old fingerprints for supported upgrades. Test the archive, the gallery links under the project path, both languages and the offline viewer before publishing. Serve only the generated site directory.

The [1.7 suite](https://github.com/Fokusnikd/strataweft/tree/v2.2.0/legacy) lives in the full repository. From `legacy/` run `python -B -m unittest discover -s tests -q`. Keep its formats independent.

For route-only work, run `node tools/pack_topology.js` to compare the runtime catalogue against the research, then `node tests/route-suite.js work/routes.json`. The report accepts either the full audit or that route result. For a fresh baseline use `node tests/route-baseline.js PATH_TO_2.2_SKILL work/reference.json` on the archived 2.2.0 skill.

## Русский

Если в каталоге `--previous-dir` есть и `strataweft-2.2.0.zip`, проверка дополнительно выполняет обновление с 2.2 и откат для обоих временных клиентов.

Для маршрутов отдельно выполните `node tools/pack_topology.js` и `node tests/route-suite.js work/routes.json`. Отчёт принимает результат всей проверки или этого набора. Сравнение с предыдущей версией воспроизводится командой `node tests/route-baseline.js ПУТЬ_К_НАВЫКУ_2.2 work/reference.json` на архиве 2.2.0.

Начните с [руководства](docs/guide.ru.md) и [источников](skill/strataweft-2/references/sources.md). Для нового правила покажите историю, в которой причина меняет физический результат, и случай, где правило неприменимо. Обновляйте пользовательский текст на двух языках. Указывайте источники, права и ограничения материалов. Оставляйте личные проекты, переписку, ключи и результаты сборки за пределами коммитов.

Выполняйте команды выше в корне проекта с Node.js 18+ и Python 3.10+. Заранее создайте папку `work`. Первый блок проверяет установку и генерацию, затем создаёт отчёт. Второй повторяет проверки в распакованном архиве, собирает автономный комплект, проверяет временные установки и готовит сайт. Для результатов нужны отдельные пустые каталоги.

Для проверки обновления добавьте к команде выпуска `--previous-dir PATH` с путём к исходным архивам `strataweft-2.0.0.zip` и `strataweft-2.1.0.zip`. При смене версии навыка обновите его проверенную контрольную сумму и сохраните суммы поддерживаемых версий. Перед публикацией проверьте архивы, ссылки в подкаталоге проекта, обе локализации и автономный просмотр. Для сайта публикуйте только файлы собранного каталога.

Версия 1.7 доступна в полном репозитории. Проверяйте её отдельно из `legacy/` командой `python -B -m unittest discover -s tests -q`.
