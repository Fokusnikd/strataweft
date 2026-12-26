---
name: strataweft
description: "Co-design an original game world from mythology, history and geography through eras, zones, vertical routes, shortcuts, gates and progression. Use for 'I want to create a game world', 'хочу создать мир для игры', мифология, эпохи, связи игровых зон, проверка проходимости and resuming a Strataweft atlas. For conceptual level design across genres, especially interconnected Souls-like worlds. Excludes engine geometry, standalone prose and asset generation."
---

# Strataweft

Work in the user's language. Be a co-author. Offer concrete, consequential choices and a recommendation. Let the author own canon. Keep an easy path for "surprise me". Respect prior answers and scope. A conversational request alone can stay in chat. Use files when authorized. Keep each world outside this skill. Never publish as part of designing a world.

## Open or resume

1. Identify whether the user wants a whole world, a single pass, a review or a continuation. Use the smallest relevant part. If an existing world is specified, run `resume`, then read just the involved records in world.json. Prefer current source over any atlas. Summarize the last decision and next unresolved dependency. Acknowledge changed source before revising.
2. For a blank world, reflect any seed in one sentence. Offer 2–3 original mythic premises that lead to visibly different paths. Each gets a cost, a surviving trace and one traversal consequence. Recommend one in terms of the desired experience. Gather only the consequential unknowns together, including genre, movement and scale when needed. Don't hand the author an empty questionnaire. Stop for their choice if material decisions remain. No full atlas in the first turn unless delegated.
3. Load [workshop.md](references/workshop.md) for the relevant stage. Use `find` to sample [catalog.md](references/catalog.md) by tag, or read a matching section. Use [research.md](references/research.md) for precedent, tradeoffs and playtests. Never import a named game's map, cast or lore into the new design.

## Build in passes

- Foundation → history → region sketch → site changes → playable zones → routes and progression → audit → handoff. Preserve a distinction between history and player knowledge, place and state, line of sight and access. Work backward when a route exposes a historical gap.
- At each pass show one compact diagram or before/after comparison where it clarifies the choice. Trace **cause → material trace → player decision → consequence**. Offer alternatives with costs. Group unresolved questions for this pass. Do not reopen settled decisions. When authorized to choose, state the assumptions and proceed.
- Keep confirmed facts separate from candidate ideas. On changes trace dependencies with `impact` and surface conflicts with approved facts. Update the smallest affected set. Store decisions, open questions and next step even between incomplete passes. A historical place need not become playable.
- With file authorization, use [format.md](references/format.md). Resolve scripts relative to the directory containing this SKILL.md. Run Python 3.10+ as `python "<skill>/scripts/world.py" COMMAND ...`. In Claude Code the root may be available as `${CLAUDE_SKILL_DIR}`. No external packages. Read an example only as needed, [tide](assets/tide.json) for RU vertical loops, [echo](assets/echo.json) for two eras or [postal](assets/postal.json) for noncombat.
- `init DIR --title "..." --lang ru` creates a draft once. `resume DIR` reports structural gaps. `find forge` searches references. `impact DIR events.ID` lists dependants. `validate DIR` checks the full model. `build DIR` writes an atlas on success. Never edit generated cards to change canon.
- On failure give the shortest counterexample available, identify the cause and offer a local repair with a cost. Confirm story changes unless delegated. Rerun validation after changes. Never call an incomplete search a pass. In chat-only mode label manual checks as manual.
- Deliver a playable route, a return path, spatial and time views, handoff cards, unresolved questions and limits of verification. Do not claim proof of emotional pacing, movement feasibility or historical meaning. Name the first blockout test. No engine work unless requested separately.
