# Interview and revision / Интервью и пересборка

## Начало разговора

Если автор сказал только «хочу создать мир», начни с образа, который он уже видит. Пример первой реплики — «Расскажи, что здесь когда-то случилось и с чем герой столкнётся в первые минуты. Можно начать с одной сцены. Если пока есть только настроение, я предложу три отправные точки». Не спрашивай про движок, текстуры и размер прыжка, когда обсуждается миф.

Сверь выделенные [факты](meaning.md) и покажи краткий пересказ и раздели его на подтверждённые события, память жителей, решения автора, допущения и неизвестное. Число упомянутых изобретений не определяет число эпох. Одна новая возможность становится основанием для выделения периода, если она меняет доступное строительство или устройство общества. Повторение уровня ремесла после войны даёт новый период с собственным ID. Оставь неизвестным год, если важна только последовательность.

| Развилка | Что проверить | Что это меняет |
|---|---|---|
| Война и утрата системы | Могут ли люди только пользоваться или ещё и изготовить? | Действующий артефакт может пережить завод. Профиль возможностей посёлка остаётся ремесленным |
| Вера и интересы | Кто удостоверяет рассказ и есть ли публичный обряд? | Место сверки, процессия, частный знак или гражданская версия |
| Слои | Что снесли, что засыпали, что раскрыли позже? | Уцелевший фундамент, отсутствие помещения или ход со своим возрастом |
| Власть | Кто платит за обслуживание и кому разрешён вход? | Очередь, двор, общая школа или окно с решёткой |
| Исследование | Цель, доступные направления, необязательные находки | Переходы, преграды, постоянные сокращения, условия сброса воды |

Формируй один блок существенных вопросов. Дай свой вариант и его цену, укажи, что можно оставить неизвестным. Если автор уже ответил, пропусти вопрос. Используй `catalog --lens 43` или другой номер из `questions` для подготовки. Для религиозной версии и гражданской альтернативы сравни источники местной памяти, место передачи и оставшийся материальный след. Проверяй, что у каждого предлагаемого обряда есть носители. Не приписывай реальным сообществам вымышленные практики.

Для каждого существенного выбора покажи цепочку. Пример для прав ремонта в «Горле реки» — `craft` допускает местную замену втулки. Полное производство отсутствует. При `rights=school` и `teach=true` правило `repair.open` даёт класс с образцами. При монополии `repair.house` ставит окно до запертой решётки. Дорога к нижнему берегу остаётся независимой. При отключении подачи меняется вода. Чудесная версия происхождения может сохраниться.

## Authoring protocol

- Read only what is needed. From the installed skill directory, use `node scripts/world.js catalog --audit` for scope, `catalog burial` or `catalog "архив"` for discovery, `catalog --id arch.rockchurch` for the observation and `catalog --id craft` for the capability profile. Inspect the returned family ID separately for a plan, section, contraindications and evidence. Compare evidence quality before recommending a type.
- Use `interview story.txt --out draft.json --en` for an English story. The first pass proposes provisional claims. Follow [meaning.md](meaning.md) to verify roles and scope. It can miss a negation or split an episode incorrectly. Put the corrected order, names, site histories, users, permissions and routes into `source`. Record each answer under its question ID in `answers` as a non-empty string, or an object with `answer` and `applied`. The generator reads the structured source. It does not infer the meaning of free text at build time.
- Combine the remaining questions from `questions draft.json`. Avoid making the author fill a questionnaire. Explain a material consequence, recommend one option, keep a meaningful alternative and label delegated choices. Where chronology is uncertain, keep a partial account and use the array order without adding dates. Do not promote a proposal to a fact just to clear a question.
- Preserve one stable site ID through each change. Explicitly name the institution that can afford exceptional scale. Decide which rooms and thresholds matter, how differing users circulate and which evidence could be misread by the player. Put author-specific exceptions into local extensions or explicit properties. Avoid using shared catalogue files to implement one story.
- Read `review.json` before seeking acceptance. Include unresolved questions, assumptions, selected and rejected alternatives, missing support, site limits, protected changes and independent walks. If `check` fails, trace the named edge, item, phase or property. Propose compatible options without quietly discarding intent. Use previous approval when it applies.
- Keep changes local. A different snapshot ID is a different time, a different site ID is a different place. A moved item retains its original identity and age. To revise, edit the source in a new draft, run `review new.json --against previous.design.json --out diff.json` and inspect `changes` and `protection`. After acceptance use fresh names for the design, generated data and HTML.
- If an author requests only a design discussion or only a catalogue, stop there. Working with an existing 1.7 scene stays on the 1.7 path.

## Быстрый контроль

Перед передачей укажи, что проверено автоматически, что просмотрено глазами, где сохранились допущения. Для главного пути проверь подход к действию, его доступ с нужной стороны, физическое изменение и возврат. Отключай альтернативы по одной. В проекте с секретами продемонстрируй, что обязательная цель достижима без их сбора. Переключение даты в просмотрщике не равно путешествию во времени.

## Задания для мест · Site decisions

Follow [the 2.3 planning guide](planning.md) for detailed field meanings. Distinguish a required entry from a preferred way to reach it. Ask about actual work performed here when several candidates receive the same score. An author who delegates that choice can accept a seeded alternative. Explain a material compromise before approval.

Применяйте [правила 2.3](planning.md). Сначала уточните занятия и последствия для пути. Если важен вход сверху, закрепите его через `needs`. Оставьте способ подъёма свободным, если автор не выбрал конкретный марш. Отдельно покажите, какие возможности потеряны при замене. Те же сведения доступны в `review.json`, в карточке сооружения и в отчёте о применении библиотеки.
