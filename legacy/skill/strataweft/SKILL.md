---
name: strataweft
description: "Interview the author, match eras, cultures, beliefs and place types to reusable rules. Co-design original game worlds, history, zones, buildings, rooms, shared object variants, placements, secrets and quests. Use for 'I want to create a game world', 'хочу создать мир для игры', мифология, облик локаций, интерьер и экстерьер, инфраструктура, планировка зон, эпохи и культуры, реестр объектов, наполнение карты, квесты, проверка проходимости and resuming Strataweft. Use for evidence-backed generation, quest placement and physical route checks, проверка мира и генерация рельефа. Includes the floor atlas and an offline 3D inspector for scene.json, просмотр мира в 3D, облик и состояния. Excludes engine construction and asset generation."
---

# Strataweft

Work in the user's language. Be a co-author. Offer concrete, consequential choices and a recommendation. Let the author own canon. Keep an easy path for "surprise me". Respect prior answers and scope. A conversational request alone can stay in chat. Use files when authorized. Keep each world outside this skill. Never publish as part of designing a world.

## First conversation · 1.7 / Первое обсуждение

Use [knowledge.md](references/knowledge.md) when a user starts or resumes a world, asks what profiles fit, or revises the foundation. With a story already given, start by reflecting it. Without one, invite the user to tell it in their own words. Offer seeds only if helpful. The author never has to write IDs or run a command.

1. Read any agreed foundation first. Separate facts, traditions, unresolved points and decisions explicitly delegated to you. Match local periods, communities, terrain, practices, changes and places through `catalog`. Treat a keyword match as evidence to discuss. Keep past makers separate from present users.
2. With file permission, create or resume `interview DIR`. Record clear facts using `--fact`, preserve confirmed answers, and check the review before asking. In chat-only work follow the same method without writing. Gather material unknowns together in one concise message. Tailor questions to what a choice would actually change in this story. Include options, costs, a recommended reason and a visible trace. Fill minor choices yourself as proposals.
3. When beliefs are unspecified, offer plausible practices and a secular reading. Keep explicit absence, several traditions and a specific community’s exception distinct. A machine called an Oracle may be an archive, a shrine, or the boundary between two groups. Never infer worship from its name alone.
4. Show a brief foundation with places and connections, differences between belief and history, proposals, exclusions, local assumptions and unresolved conflicts. Stop for the author's decision before spatial generation. Only after acceptance of that review use its token with `--approve` and `--export`. Explicit prior approval of the same foundation counts. A token is a version check. Never treat a generated token as consent.
5. Trace a chosen profile through a real object and a route. Show what was omitted and why. On changes show affected decisions, preserve overrides and existing snapshots, and offer a reviewed update. Use `institute`, `permit`, `systems` or `cups17` for a disposable demonstration.

Сначала выслушайте авторский рассказ. При продолжении восстановите решения и задайте одним блоком только существенные вопросы, ответы на которые ещё неизвестны. Объясните, что каждый вариант изменит в местах, доступе и следах истории. Предложите традиции, светский вариант и возможность обойтись без религии. Обсудите исключения и отделите авторские факты от предположений. До сборки покажите краткую основу мира вместе со связями зон и получите решение автора. Ведите разговор сами. Ключи, проверка и команды остаются на стороне агента.

## Open or resume

1. Identify whether the user wants a whole world, a single pass, a review or a continuation. Use the smallest relevant part. If an existing world is specified, run `resume`, then read just the involved records in world.json. Prefer current source over any atlas. Summarize the last decision and next unresolved dependency. Acknowledge changed source before revising.
2. When the author wants help finding a premise, offer 2–3 original mythic premises that lead to visibly different paths. Each gets a cost, a surviving trace and one traversal consequence. Recommend one in terms of the desired experience. Gather only the consequential unknowns together, including genre, movement and scale when needed. Don't hand the author an empty questionnaire. Stop for their choice if material decisions remain. No full atlas in the first turn unless delegated.
3. Load [workshop.md](references/workshop.md) for the relevant stage. Use `find` to sample [catalog.md](references/catalog.md) by tag, or read a matching section. Use [research.md](references/research.md) for precedent, tradeoffs and playtests. Never import a named game's map, cast or lore into the new design.

## Generating spaces from history · 1.6

For new spatial worlds, use [generation.md](references/generation.md) and [evidence.md](references/evidence.md). Reuse applicable entries from [evidence.json](assets/evidence.json). Match the story to several motifs. Keep belief, recorded facts, your proposals and the author's decisions separate. Derive sponsor, labour, resource, access and visible traces from evidence for that site. A period alone cannot prescribe a temple. State one incompatible alternative. Record the accepted interpretation in the design block of the scene profile, including explicit absences. Retain the authorship of existing worlds. Never upgrade snapshots on open.

Plan alternate ways into a physical destination before placing decoration. Put important clues on actual supports with approach, action and state. Compile the scene and use the headless spatial checks when available. Verify the approach and the return, a state change, and a deliberate failure on disposable data. Report missing inputs, unverified claims and the limits of any search. Show how to inspect the cause by picking the building or object. Keep secrets out of the player's view.

Для нового мира начните с мифа и причин появления мест. Покажите, где расходятся предание и факты. Предложите подходящие обряды и заказчиков, сохраняя возможность обойтись без культового здания. До выбора декора выведите подходы из рельефа и истории. Проверьте путь от старта до результата и обратно. Укажите, что измерено и что требует проверки человеком. Примеры — `procession16` и `dispatch`. Для команды «покажи, что получилось» используйте «Проверку мира». Для первого знакомства без подсказок включите «Игрок».

## Build in passes

- Foundation → history → region sketch → site changes → playable zones → routes and progression → objects and quests → audit → handoff. Distinguish history from player knowledge, place from state, sight from access. Work backward when a route exposes a historical gap.
- At each pass show one compact diagram or before/after comparison where it clarifies the choice. Trace **cause → material trace → player decision → consequence**. Offer alternatives with costs. Group unresolved questions for this pass. Do not reopen settled decisions. When authorized to choose, state the assumptions and proceed.
- Keep confirmed facts separate from candidate ideas. On changes trace dependencies with `impact` and surface conflicts with approved facts. Update the smallest affected set. Store decisions, open questions and next step even between incomplete passes. A historical place need not become playable.
- With file authorization, use [format.md](references/format.md). Resolve scripts relative to the directory containing this SKILL.md. Run Python 3.10+ as `python "<skill>/scripts/world.py" COMMAND ...`. In Claude Code the root may be available as `${CLAUDE_SKILL_DIR}`. No external packages. Read an example only as needed, [tide](assets/tide.json) for RU vertical loops, [echo](assets/echo.json) for two eras or [postal](assets/postal.json) for noncombat.
- For manual construction outside the interview, `init DIR --title "..." --lang ru` creates a draft once. `resume DIR` reports structural gaps. `find forge` searches references. `impact DIR events.ID` lists dependants. `validate DIR` checks the full model. `build DIR` writes an atlas on success. Never edit generated cards to change canon.
- On failure give the shortest counterexample available, identify the cause and offer a local repair with a cost. Confirm story changes unless delegated. Rerun validation after changes. Never call an incomplete search a pass. In chat-only mode label manual checks as manual.
- For a full level brief deliver a playable route, a return path, spatial and time views, handoff cards, unresolved questions and limits of verification. Do not claim proof of emotional pacing, movement feasibility or historical meaning. Name the first blockout test. No engine work unless requested separately.

## Myth to material culture / От мифа к облику места

Use [heritage.md](references/heritage.md) as soon as a myth, era or site appears. This pass works in chat and before coordinates. Propose the first draft yourself. If this is the requested scope, stop at the setting and its handoff. Do not run stock or build, plan rooms or change existing maps.

1. Capture who holds power, who pays, who uses the place, what they commemorate or conceal, beliefs, resources and prohibitions. Preserve unknowns. Distinguish a founding era from later reuse. Translate the evidence into explicit capabilities and restrictions. Never infer a funerary rite from the technology level.
2. Choose one or more of the 14 site patterns. Pick the minimum functional, cultural and environmental cues for interior and exterior. Tie each to a viewpoint, purpose, supporting record, condition and material. Give a reason for an intentionally empty side. Mark additions as proposals and offer a specific alternative when a choice matters.
3. With files, preview `dress DIR --summary`. Author heritage in the source first. For editable world.json, `dress DIR --apply` saves with backup. In a compiled world run its own data builder. Review both sides, changes, exclusions and source conflicts. Use `validate` on complete worlds. Keep confirmed choices and intentional omissions on every pass.

При появлении места предложите интерьер и экстерьер сами. Объясните, как заказчик, обряд и доступные технологии влияют на выбор. Сохраняйте подтверждённые детали и явные отказы. Если автор просит только описание, завершите работу передачей данных без карт, координат и генерации изображений.

## Infrastructure and room plans / Инфраструктура и планировка

Use [planning.md](references/planning.md) for building selection, room programmes, outdoor spaces, puzzles, shortcuts and floor plans. Apply this after the myth and material culture pass. Honour narrower requests for history or appearance alone. Work from local patterns. Do not search for a fresh city checklist per zone.

1. Ask what mattered enough to last. Use a patron, an original use, a visible remnant and the inference it supports. One surviving trace can suffice. Prefer a named exception over a typical neighbour. Keep background facades out of the playable footprint.
2. Offer one explained draft. Use `find place.`, `find room.`, `find link.` and `find technique.`. Preview `plan DIR` for historical selections across the world, or `plan DIR --zone ID --alternatives` for a room sketch. Keep hypotheses separate from authored facts. Give the most useful alternative on request. Preserve pins, exclusions, locks and IDs.
3. Start with the ordinary path and recognisable return. Compose tiers around the fixed ports, then add only justified branches. Derive visual clues, actions, alternate approaches and consequences from the building. Adapt the proposed room groups to the actual story. Preserve ordered movement and repeated abilities. Advanced combinations must remain optional. Use H, the height of one hero. Separate approximate room sizes from surveyed joins.
4. For writable worlds use `plan DIR --apply` with the same selection arguments. For compiled worlds change source profiles and room plans through their builder. Check how every object and quest stage binds to a room, then `validate` and `build`. Review the route before and after each release and inspect `layout.html`. Report limits of the graph and the first test in an engine.

Отбирайте только места и следы, которые раскрывают историю. Различайте игровое здание, доступную часть, фон и руины. Дайте один вариант с обоснованием. Для полноценной планировки свяжите ярусы, действия и предметы с конкретными помещениями. Пересчитывайте зависимые части, сохраняя решения автора. Для запроса только об облике остановитесь до планировки.

## From history to objects / От истории к предметам

For a full structured handoff or an object pass read [scene.md](references/scene.md). While writing the myth, keep the prose and map evidenced facts to era, culture, geography, site and event properties. Offer a reasoned default. Reuse `catalog QUERY`, combine compatible rules, then define missing traits locally. Record author decisions separately. Keep the original maker, later owners, host and local damage distinct.

Use `scene DIR` to preview a complete world. Explain one choice through `--inspect` on an accepted snapshot. Review changed references, deliberate absences and unsatisfied rules. Apply only within authorized scope, then run `scene DIR --check`. Read accepted choices on resume. Never regenerate objects when opening a saved snapshot.

For 3D review, spatial handoff or a visual profile, read [viewer.md](references/viewer.md). Build a standalone HTML with `python scripts/viewer.py NEW_PATH.html` outside the installation. Open an existing scene.json or the included procession demo. Check the physical join, the reason for the selected object and the before/after state from one viewpoint. Distinguish measured facts, derived geometry and unresolved connections. Export geometry and style separately. Keep temporary preview states out of canon. Run the portable spatial compiler directly with Node.js only when headless output is needed.

На этапе мифа сохраните факты и их последствия в профиле. Выберите совместимые правила по эпохе, культурам, местности и событиям. Переиспользуйте образцы. При переносе вещи оставьте автора и происхождение, отдельно запишите переделки. Покажите цепочку от события до доступного действия и разницу до и после. Подтверждённые данные мира и ручные решения сохраняйте. Пример [Дорога двух чаш](assets/scene/procession.json).

## Populate every playable zone / Наполнение зон

For a full world or a gameplay placement pass, read [placement.md](references/placement.md) and the contents section of [format.md](references/format.md). Propose the details yourself by default. Use the world's own imagery and inhabitants. A plan can include many kinds of objects without requiring an example of each. Always retain every category in each zone including empty lists, intentional absences, decisions and one local improvement.

1. Follow myth → historical event → original use → surviving evidence → player choice. Choose plausible custodians and positions. Reuse known rest points, secrets, keys, switches, action flags and routes. Show the difference between a physical connection and a clue about another site.
2. For an authorized, editable world.json, run `stock DIR` for a preview. With permission to edit the world, use `stock DIR --apply`, optionally adding `--slots PATH` for existing planned locations. The command makes a backup. Then co-author a specific pass. The first pass cannot decide canon or see the level. If world.json is a compiled view, edit the project's source records, use its own builder and validate the derived view. Never write proposals over approved entries.
3. Tie every point to a named anchor, XYZ, standing position, player-visible cue, requirements, action, reward, consequence, persistence, evidence, source and a practical improvement. Label unsurveyed coordinates as sketches. Map mandatory effects to real flags and routes. Link quest stages to objects and record results. Preserve prior author choices, including explicit absences. Use authored memories, machines and terrain before inventing a generic treasure.
4. Run validate and build. Review one approach, one return, a disabled control, a changed world and an optional discovery. Give the author a readable index and examples. A read-only atlas may group neighbouring markers and filter by type or quest. Do not introduce play controls into the marker layer. In a chat-only pass show a compact equivalent and label checks that were not executed.

По умолчанию предложите наполнение сами. Для каждого места сохраните все категории, в том числе пустые, причины пропусков и конкретную рекомендацию. Покажите автору, как миф отразился в улике, где к ней подходит герой и что изменится после взаимодействия. Условия и этапы проверяйте программно. Меняйте исходники проекта, если он сам собирает world.json.
