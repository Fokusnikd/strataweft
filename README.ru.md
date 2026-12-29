# Strataweft

[English](README.md) · [Методика](skill/strataweft/references/workshop.md) · [Библиотека решений](skill/strataweft/references/catalog.md) · [Разборы игр](skill/strataweft/references/research.md) · [Формат данных](skill/strataweft/references/format.md)

Двуязычный навык и автономные инструменты для проектирования игровых миров. Начните с мифа, проведите его последствия через историю и превратите места в игровые маршруты. Библиотека работает в Codex, Claude Code и отдельно через Python. Лицензия MIT.

> Море одолжило городу один день суши. Старый колокол сдерживает прилив. Почему колокол оказался на другом берегу и кто до сих пор обслуживает лифт?

В примере **«Соль на колоколах»** цель видна с маяка. Восстановление давления на дне осушенного дока запускает лифт обратно и открывает мост к колоколу. Старый сигнальный пост остаётся историческим слоем, для его изучения достаточно следов в настоящем.

![Высоты и маршруты примера «Соль на колоколах»](docs/tide.svg)

## Установка

Выполните из корня распакованного проекта. Нужен Python 3.10 или новее. Внешних зависимостей нет.

```sh
python install.py both
python install.py both --verify
```

Для одного клиента замените `both` на `codex` или `claude`. Папки установки — [Codex](https://learn.chatgpt.com/docs/build-skills) в `~/.agents/skills/strataweft` и [Claude Code](https://code.claude.com/docs/en/skills) в `~/.claude/skills/strataweft` с поддержкой CLAUDE_CONFIG_DIR. Настройки клиентов сохраняются. Для обновления списка откройте новую сессию или перезапустите клиент.

- **Codex** — `$strataweft Хочу создать мир для игры. Предложи три мифа и дай мне выбрать.`
- **Claude Code** — `/strataweft Хочу создать мир для игры. Помоги спроектировать первый регион.`
- Навык может сработать по обычной просьбе «Хочу создать мир для игры». Для точного выбора укажите его явно.
- Для сохранения укажите отдельную папку вне установки. Для продолжения напишите «Продолжи мир в ПУТЬ, покажи последнее решение и его последствия».
- Для обновления неизменённой версии 1.0.0, 1.1.0, 1.2.0, 1.3.0, 1.4.0, 1.5.0 или 1.6.0 используйте `python install.py both --update`, затем --verify. Предыдущая версия сохраняется в strataweft-backups вне каталога навыков. При ручных правках установка остановится до замены обеих копий. Перенесите свои изменения отдельно.

## 1.7 · От рассказа к конкретному месту

Начните со своего замысла. Например, «Жители называют старую вычислительную станцию Оракулом. Хочу создать мир для игры». Агент сопоставит рассказ с [библиотекой](skill/strataweft/references/knowledge.md), предложит варианты, задаст уточняющие вопросы и покажет основу мира перед сборкой. Можно отказаться от религии, совместить несколько традиций или поручить выбор агенту. Незавершённое обсуждение можно продолжить.

В каталоге 12 профилей эпох, 16 культурных укладов, 10 профилей среды, 24 мифологических мотива, 12 моделей верований и общественных практик, 16 типов исторических изменений. Для 24 семейств предусмотрено 120 типов мест. Их дополняют 16 программ планировки, 50 типов помещений, 30 видов связей, 80 деталей и 60 типов предметов. [Происхождение решений](skill/strataweft/references/evidence.md) и [новые источники](skill/strataweft/assets/knowledge/sources.json) доступны отдельно.

**Попробуйте «Тень полудня».** Откройте автономный HTML. В панели мира выберите институт, коллекционный кабинет или перенесённый шкаф. Сначала переключите «Публичный» на «Пропуск». Затем выберите «Техника». Сравните материалы, доступ к приборам, оборудование и дверцу старого шкафа. Кнопка «Сравнить» сохраняет ракурс. В списке миров доступна также «Дорога двух чаш» 1.7.

```sh
python skill/strataweft/scripts/world.py catalog --audit
python skill/strataweft/scripts/world.py demo ../institute institute
python skill/strataweft/scripts/world.py scene ../institute --apply
python skill/strataweft/scripts/viewer.py ../strataweft-3d-1.7.html
```

Для собственного мира см. [интервью, ключи и исключения](skill/strataweft/references/knowledge.md). Исходные решения хранятся отдельно от снимка. Пересборка после изменения библиотеки требует явного применения. Свойство в карточке может быть исторической справкой без отдельной модели. Проходимость контролируемых примеров и восприятие эпохи человеком проверяют отдельно.

## 1.6 · От предания к маршруту

Откройте автономный HTML из следующего раздела. Выберите «Дорога двух чаш · 1.6» в списке миров. **Проверка мира** показывает историю, заказчиков, источники решений и измерения. Нажмите на крышу или найдите шкаф по названию. **Сравнить** меняет версию на том же ракурсе. **Игрок** начинает путь без авторских меток. Действие рядом с объектом выполняется клавишей E.

Чтобы собрать пример отдельно, выполните из корня проекта

```sh
python skill/strataweft/scripts/world.py demo ../two-cups-16 procession16
python skill/strataweft/scripts/world.py scene ../two-cups-16 --apply
node skill/strataweft/scripts/spatial.js ../two-cups-16/scene.json ../two-cups-16/spatial.json
node skill/strataweft/scripts/proof.js ../two-cups-16/scene.json
```

[Как работает генерация и что проверять](skill/strataweft/references/generation.md) · [Источники и границы исследования](skill/strataweft/references/evidence.md). Другой пример — `dispatch`. Формат 1.5 по-прежнему доступен через `procession`.

## 1.5 · Мир в 3D

Соберите автономный файл из корня репозитория. Откройте его двойным щелчком. Для прежнего примера выберите «Дорога двух чаш · 1.5». Для своего мира выберите «Открыть» и укажите `scene.json`. В браузере работает тот же расчёт геометрии, что и в командной строке.

```sh
python skill/strataweft/scripts/viewer.py strataweft-3d.html
```

[Маршрут по храму и склепу, управление и форматы](skill/strataweft/references/viewer.md#ru). Используйте 1 для обзора, 2 для полёта, 3 для прогулки. В «Состояниях» можно отвести воду, а в «Облике» изменить один образец сразу для всех его копий.

## 1.4 · Объектная модель и реестры

В [«Дороге двух чаш»](skill/strataweft/assets/procession.json) одна мастерская отлила статуи для храма и погоста. В храме стоят три шкафа. Два сделаны по одному образцу, у третьего старинный корпус и новая дверца. Измените `samples.oak.values.material` в `scene-profile.json` и запустите `scene ../two-cups --diff`. Увидите два зависимых экземпляра. Замок, потёртости и переделка третьего шкафа сохранятся.

```sh
python skill/strataweft/scripts/world.py demo ../two-cups procession
python skill/strataweft/scripts/world.py scene ../two-cups
python skill/strataweft/scripts/world.py scene ../two-cups --apply
python skill/strataweft/scripts/world.py scene ../two-cups --check
python skill/strataweft/scripts/world.py scene ../two-cups --instances variant:cabinet.oak
python skill/strataweft/scripts/world.py scene ../two-cups --inspect instance:author.old
python skill/strataweft/scripts/world.py scene ../two-cups --inspect effect:yard.breach
```

[Как устроена модель и как её расширять](skill/strataweft/references/scene.md) · [Профиль](skill/strataweft/assets/scene/procession.json). Команда `scene` читает и миры версии 1.3. Исходник `world.json` остаётся прежним. Результат `scene.json` хранит решения, связи и приблизительные размеры в единицах роста героя.

## 1.3 · Инфраструктура, планировка и объёмный просмотр

[Как устроена планировка](skill/strataweft/references/planning.md) · [Пример маяка](skill/strataweft/assets/planning/ru.json). Навык отбирает уцелевшие места, по которым можно понять историю. В локальной библиотеке 120 вариантов сооружений и следов, 50 типов пространств, 30 типов связей и шесть приёмов исследования. Можно описать весь мир и детализировать только выбранные зоны.

```sh
python skill/strataweft/scripts/world.py demo cape tide
python skill/strataweft/scripts/world.py stock cape --apply
python skill/strataweft/scripts/world.py plan cape --profile skill/strataweft/assets/planning/ru.json --zone beacon --apply
python skill/strataweft/scripts/world.py build cape
```

Рядом с полученным world.md откройте `layout.html`. Переключайте ярусы, вращайте модель и выбирайте комнаты. Схема и модель читают общие данные. Размеры даны приблизительно в ростах героя. Для проверки камеры и физики нужен макет в движке.

## 1.2 · Интерьер и экстерьер до создания карты

Начните с [истории места и его заказчиков](skill/strataweft/references/heritage.md). Навык предложит минимум предметов и следов эпохи для 24 семейств мест и их сочетаний. Он учитывает местные условия, обычаи и авторские отказы. Сравните храм и семейный склеп одной культуры.

```text
python skill/strataweft/scripts/world.py dress skill/strataweft/assets/heritage/ru --summary
python skill/strataweft/scripts/world.py find detail.
```

Для своего мира посмотрите предложения через `dress DIR`, уточните условия в `heritage` и запишите с резервной копией через `dress DIR --apply`. Команда `dress DIR --summary` выводит читаемую сводку. Создавать маршруты для этого не нужно.

## Пример атласа

Запускайте из корня проекта и укажите новую папку. Можно также обратиться к scripts/world.py из каталога установленного навыка.

```sh
python skill/strataweft/scripts/world.py demo my-world tide
python skill/strataweft/scripts/world.py resume my-world
python skill/strataweft/scripts/world.py stock my-world
python skill/strataweft/scripts/world.py stock my-world --apply
python skill/strataweft/scripts/world.py validate my-world
python skill/strataweft/scripts/world.py build my-world
python skill/strataweft/scripts/world.py impact my-world events.crack
python skill/strataweft/scripts/world.py find кузница
```

Другие примеры — `echo` с путешествием в прошлое и `postal` с мирным исследованием. Пустой черновик создаётся командой `python skill/strataweft/scripts/world.py init another-world --title "Мой мир" --lang ru`.

Редактируйте **world.json**. Команда build выводит путь к новому атласу. В его world.md находятся таблица «место × эпоха», связанные карточки, схемы SVG и путь к цели. Старые версии сохраняются.

## 1.1 · Объекты и задания

После заполнения и сборки откройте **contents.html** рядом с world.md. Список, фильтры и проекция XY работают локально. Группа × объединяет соседние точки, повторное нажатие перебирает их. Авторский просмотр не меняет флаги.

Попросите навык наполнить связную карту. Он использует прежнее назначение места, следы событий, условия доступа и пути возврата, затем предлагает, что улучшить в каждой зоне. [Правила размещения](skill/strataweft/references/placement.md) охватывают 18 категорий. В карточках зон остаются и пустые списки. У каждого объекта есть XYZ, подход, подсказка, условия, действие, награда, последствие и происхождение. Этапы заданий ссылаются на ID объектов.

Команда stock показывает первые предложения. Для записи с резервной копией добавьте --apply. Готовые точки плана передайте при первом запуске через --slots. Без измеренного плана координаты предварительные. [Описание полей](skill/strataweft/references/format.md) содержит пример JSON и границы проверки. Предыдущие решения сохраняются. Если проект сам собирает world.json, редактируйте исходник проекта и пересобирайте мир.

Проверка отслеживает отдельные прохождения, обязательные посещения и тупики даже при наличии успешного маршрута. Условия представлены логическими флагами. При большом числе комбинаций возможна остановка по лимиту. Ориентацию, видимость, темп, смысл истории и доступность прыжков нужно проверять вручную и на макете. Строительство в движке остаётся отдельным этапом.

## Разработка

Запуск тестов — `python -m unittest discover -s tests -v`. [Правила расширения и проверки](CONTRIBUTING.md). [MIT](LICENSE) охватывает оригинальные материалы библиотеки. Сторонние источники сохраняют собственные условия.
