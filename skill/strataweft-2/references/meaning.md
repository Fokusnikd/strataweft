# От рассказа к предмету · From prose to a physical result

[Формат · Format](format.md) · [Архив · Archive](../examples/ford.json) · [Машина · Machine](../examples/bell.json)

## Сценарий для соавтора

1. Автор свободно рассказывает историю. Покажите две-три связи между причиной и устройством мест. Например, река определяет берег, переписка книг требует места для письма, перевозка через реку требует спуска к воде. Вера в машину объясняет знак почитания. Чтобы её чинить, нужны также знания и люди.
2. Если автор попросил файлы, создайте черновик командой `interview`. Замените неточные предложения в `draft.source`. Проверьте порядок периодов, владельцев, географию, имена, основное назначение и привязку `player.start`. Не принимайте упоминание уже сгоревшего рынка за заказ нового. Уберите из черновика ошибочные площадки и исправьте все зависимые ссылки. Для нового участка не заимствуйте готовые занятия или идентификаторы из ожидаемой карточки.
3. Разберите рассказ сами. Сверьте распознанные фразы, в том числе отрицания. Перенесите существенные факты в `meaning.facts`. Сохраните слова автора в `story` дословно. При необходимости добавьте к рассказу уточнение автора и используйте его фразу. Делегированные мелочи заполните с указанием причин. Пометьте предположения о датах и общественном строе также в комментариях к соответствующим записям. `catalog --concepts` даёт словарь, допустимые основные назначения и перечень служб. `catalog --concepts grain` сужает список слов. `catalog --inheritance` показывает правила изменения свойств.
4. После проверки установите `meaning.readBy` в `agent`. В `meaning.debate` вынесите ещё не решённые крупные развилки. Задайте одним сообщением оставшиеся вопросы `questions draft.json`. Предложите обоснованное решение с видимым последствием для каждого пункта. Смена власти, новая вера или возвращение потерянного умения требуют ответа, если их нет в истории. Добавьте ответы в `draft.answers` по выданным ключам и отразите решения в данных. Замените вопрос утверждением, запретом или неизвестным. Удалите разрешённую развилку, сохранив решение. Текст ответа сам по себе не меняет фактов.
5. Прежде чем утверждать, покажите существенные изменения, допущения, спорные места, потерю функции при замене и один пример от фразы до доступного объекта. Уточнить полезно, например, кто выдаёт пропуск. Список из сотен наблюдений согласования не требует. Сохраняйте основной смысл локации. Для осмотра оставшейся части мира при конфликте укажите `--view` на стадии `review`. Если доступных мест нет, показывается диагностика.
6. При изменении истории возьмите авторский черновик или `design.authored` и передайте `--against` на стадии проверки. Сравните `changes.affected`, `added`, `removed` и `protection`. Не переносите автоматически созданные поля `reading`, `recurrence`, `services` и `attachment` в авторские решения. Не удаляйте закреплённое условие для прохождения проверки. Сохраните заданные автором даты, старые отказы, точки входа, предметы, поправки и независимые участки.

## Shared contract · Поля

Place `meaning` beside `sites` in the story or under `source` in a draft. All claims use one stable ID and one exact passage. This fragment illustrates the data shape of a river crossing. Its containing story must include the quote and declare the referenced site and phase.

```json
{
  "version": 1,
  "readBy": "agent",
  "facts": [
    {
      "id": "delivery",
      "quote": "Монахи переправляют книги через реку.",
      "site": "house", "from": "court", "actor": "Монахи",
      "role": "service", "stance": "stated",
      "purpose": "transport", "tags": ["crossing", "harbor"],
      "required": true
    }
  ]
}
```

| Field | Как читать · Meaning |
|---|---|
| `readBy` | `offline` для предварительного разбора по словам, `agent` после проверки соавтором, `author` для ручного ввода. Agent and author readings replace generic keyword questions with the explicit remaining decisions. |
| `id, quote, actor` | Уникальный ключ, дословная фраза, субъект, когда он известен. Name the actor when it matters to the claim. |
| `site`, `region`, `culture` | Выберите ровно одну область. `site: "*"` означает общее правило. Use an exact region name or a site or culture ID. |
| `from, until` | Идентификаторы периодов. Начало включительно, конец исключительно. Omit the end for an ongoing practice. A capability profile can recur without repeating history. |
| `role` | `place` окружение, `activity` занятие, `practice` обычай, `belief` вера, `memory` память, `change` перемена, `skill` навык, `access` вход, `rule` власть или порядок, `service` служба. Give each independent predicate a separate fact. |
| `stance` | `stated` подтверждено, `inferred` допущение с обязательным `why`, `tradition` предание, `denied` отрицание, `unknown` неизвестно, `question` требуется выбор. A claim about belief does not establish a technical ability. |
| `tags` | Смысловые признаки из `catalog --concepts`. Use the words supported by the passage. Never put observation IDs here. A river in a location description is not a job. |
| `skill` | По одной записи на `mode` из `trace, use, repair, make, teach, understand`. `state` describes an observed machine as `operating, idle, broken, remnant`. `right` is permission. `subject` identifies the specific thing or process. Use the same subject on a belief about it. Include `machine` only for an actual device. |
| `access` | `access: public, key, permit`. Вход и право пользоваться устройством различаются. A locked entrance needs a reachable credential. |
| `service` | `purpose` выбирается из `services` в каталоге. Use one of the 14 service roles. A site’s main `history[].purpose` can also use a specialised group listed under `purposes`. |
| `required` | Проверяется хотя бы одно воплощение факта в его области. Split several mandatory consequences into separate facts. For required entry or service, use that role directly. |
| `debate` | Список объектов `{id, question, why, options?}` в `meaning`. Collect unresolved choices affecting the foundations of the story. An answer uses the key returned by `questions`. |

## English operating steps

Start from the author’s own words. Separate current use, memory and proposed detail. Use the offline draft to start an interview. Correct its chronology, site list, purposes, geography and references, including the spawn. Map claims to scoped concepts from the vocabulary. The assistant does this interpretation in Codex or Claude Code. No API key or language model is needed for local selection or repeat builds.

Set `readBy` to `agent` only after checking the claims. In one batch ask about consequential choices the account does not settle. Include reasons and a recommended option. Store answers by question key, apply their consequences to the facts and clear resolved debates. Offer the short review with important assumptions, physical effects, conflicts, substitutions and one trace from a quote to a working object. Obtain the author's approval before sealing the design. An unconfirmed draft or partial inspection cannot serve as a final world.

A site can keep its core use and gain a room, annex or linked site. When the story explicitly requires a service, record that service directly. A change of authority may leave a building’s grid and a cabinet’s body intact while replacing the door and its custodian. Preserve intended links and existing overrides. Omit `links` and `actions` to request proposals. Empty arrays prohibit automatic additions to those lists.

## Управление и проверка · Controls and verification

- Для выбора автором задайте `history[].type` как закреплённый тип, `prefer` как предпочтение и `rejectedTypes` как исключения. A dated `influences` entry with `ref`, `why` and `decision: reject` declines a practice. Use `adopt` only for an intentional local choice with the requisite evidence. `consider` records a proposal. Ordinary supported practices need no explicit adoption.
- При пересборке задайте `review next.draft.json --against prior.design.json --out next.review.json --view preview.html`. Inspect the affected records, geometry, access paths and actions. Use new filenames for new decisions. A lock change requires fresh review with the current compiler and catalogue.
- `inspect world.json --site house --phase oath --why soc.community-copies` показывает причины и общий предмет. `inspect world.json --audit --site house --phase oath` gives the local tally. `inspect world.json --id item:case --phase oath` shows the repaired cabinet. Use `ford` for these examples. `bell` separates switching on from repair.
- `zone.evidence` хранит результаты и ссылки на фразы. Отсутствующие частные решения восстанавливаются из `lexicon.records` как «другое назначение» или «мало оснований». `inspect --why` and the viewer share the same resolver. Missing evidence, author refusal, unmet prerequisites, alternatives, adaptations, replacements and merges are distinct. An adapted item may have moved or changed scale while keeping its function.
- Для проверки причин уберите один факт и повторите сборку с тем же `seed`. Сначала убирайте подтверждения по одному, затем все. Two surviving independent grounds can explain one shelf. Check the actual item, entrance, action and path. Never measure story quality by maximizing the number of records per place.
