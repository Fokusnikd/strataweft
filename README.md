# Strataweft 2.2.0

[Русская версия](README.ru.md) · [Skill](skill/strataweft-2/SKILL.md) · [Authoring format](skill/strataweft-2/references/format.md) · [3D controls](skill/strataweft-2/references/viewer.md)

The assistant reads your story in Codex or Claude Code, records the evidence and asks about consequential uncertainties. A local compiler selects compatible precedents and builds the landscape, buildings, contents and routes. You can repeat a build from the approved design with the same compiler and catalogue. See [how prose becomes evidence](skill/strataweft-2/references/meaning.md).

## See it first

Open `offline/worlds-2.2/ford/scene.html` to see the archive. In **Review**, search for `soc.timbuktu`. Follow its physical result to the shelves. Two observations share the same object. Compare periods to see the permit, building and repaired cabinet. The quay and exchange court are accessible additions to the school.

Open `offline/worlds-2.2/bell/scene.html` to compare a functioning device before and after the loss of repair knowledge. The ability to start it, the right to do so and its ritual meaning have separate sources.

Open `offline/strataweft-3d-2.2.html` in the offline package. No server or installation is needed. **EN** switches the interface. Descriptions and source notes retain their original language. The quarry example, *The Weights of Glass*, has an English story.

- **Road of the Two Bowls** starts on the high bank. Choose the upper temple viewpoint, select Compare and set the left year to 45. Slide the divider across the workshop and temple. The ritual starts before the temple exists. Exit comparison to inspect the old stamped cabinet.
- Switch to the spillway stair in the present. In Review, change the sluice. The same stairs become accessible. Reset and replay each round trip with the opposite crossing closed. Walk uses WASD, drag to look and E to act. M toggles markers, X cuts roofs and H frames the world.
- In the three **River Throat** examples, compare repair rights and water supply independently. Then compare three institutions in the same valley and four castles with different land and construction histories. Switch to grey with labels off to compare massing.

`offline/worlds-2.2/` contains the input, approved design and built JSON for every example. Each folder includes its review. Open a `world.json` in the viewer. Edit a copy of `story.json` or the draft before review. Keep the approved design for reproducibility.

## What the library actually changes

Open `offline/strataweft-2.2.0-coverage.html`. **Stories** shows 12 new Russian and English prompts, expected effects, extracted facts and the first and current outcomes. The assistant interpreted each story once in this development session. The first run passed 7 of 12 with these readings. All 12 later passed on replay after compiler fixes. There is a separate unassisted keyword baseline. These are regression tests, with no estimates of general language accuracy or independent human rating.

**Observations** distinguishes four different questions.

- Across the 16 legacy demos, 31 records directly determined a building or object and 28 informed effective rules or profiles. The two new demos bring the totals to 36 direct and 27 additional sources. There are 706 outside the 18 demos. Among the original 710, ten were directly used in either new demos or checked stories.
- For 398 architectural records the test with contextual traits supplies a suitable purpose, era, site and catalogue-derived traits, withholding the type ID and its name. Adding the traits changed 310 winners and raised the scores of the other 88. The older probes with a fixed building, without traits and with suggested activities are separate.
- For 371 other records the test supplies compatible evidence. Each was selected without an adoption directive, both with its original test host and with the choice of host open. Removing the cause changes a visible physical result. A refusal is checked independently for all 769.
- The 35 base rules belong to the property and traversal layers. They do not cap how many observations a story can use. The complete audit is `offline/strataweft-2.2.0-audit.json`. The compiler reasons about the recorded conditions. An unrecorded circumstance can still be missed.

Examples of the other design controls

- **Salt on the Roof** (`salt`) keeps the high entry on a small plot. Inspect the original request, the outside ascent and the later locked store. Cut away the roof to see the five spaces below.
- **Voice of the Foundry** (`voice` and `relic`) changes one fact, the ability to maintain a machine. The workshop gives way to controlled storage. Compare the older periods on the same terrain.
- **Three Orchards** (`orchards`) gives the player a choice between the hearing on the ridge and a path around it. Try both recorded trips with one path blocked.

Read the [planning guide](skill/strataweft-2/references/planning.md) for interview decisions, adaptive choices, regeneration and interpretation of these measurements. Keep your 2.0 / 2.1 tools and designs together for exact reproduction. To try 2.2, review a copy of the source and approve a separate design. Never overwrite a prior release to perform a comparison.

## Build locally

The commands below start at the root of this source package. Use Node.js 18+ with no npm dependencies. Use fresh paths in a writable directory. The first command alone builds the whole tour if you only have source.

```sh
node skill/strataweft-2/scripts/world.js demo --out tour.html
node skill/strataweft-2/scripts/world.js example ford --out work/story.json
node skill/strataweft-2/scripts/world.js review work/story.json --out work/review.json --view work/preview.html
```

Inspect assumptions, invalid paths and effects. After accepting the review, build a single world.

```sh
node skill/strataweft-2/scripts/world.js approve work/review.json --out work/design.json
node skill/strataweft-2/scripts/world.js build work/design.json --out work/world.json --view work/world.html
node skill/strataweft-2/scripts/world.js check work/world.json
node skill/strataweft-2/scripts/world.js inspect work/world.json --audit
node skill/strataweft-2/scripts/world.js inspect work/world.json --why soc.community-copies --site house --phase oath
node skill/strataweft-2/scripts/world.js catalog --concepts
node skill/strataweft-2/scripts/world.js catalog --inheritance
```

For a new story, start with `interview story.txt --out draft.json --en` and `questions draft.json` on the same tool. The first pass uses keyword suggestions. An author or agent resolves intent and records the answers in the draft and its structured source. Follow [the workflow](skill/strataweft-2/references/workflow.md). Review changes with `review revised.json --against work/design.json --out changes.json`. Resolve conflicting edits first. A missing date can remain unknown. Build commands consume approved data. No conversation transcript is required at runtime.
For a new world use [the claim contract](skill/strataweft-2/references/meaning.md). The initial draft is a provisional lexical reading. Set `source.meaning.readBy` to `agent` after checking the interpretation. A local build uses structured claims without sending the text to a service.


## Optional skill installation

Python 3.10+ standard library suffices for installation and packaging. Run `python install.py codex`, `python install.py claude` or `python install.py both`. Use `--verify` for a read-only comparison. The new name is `strataweft-2`, under `~/.agents/skills` for Codex and `~/.claude/skills` for Claude Code, respecting `CLAUDE_CONFIG_DIR`. Override the parent folders with `--codex-root` and `--claude-root`. A different existing copy is preserved. Invoke `$strataweft-2` or `/strataweft-2` in a new session.

Keep your earlier `strataweft` installation and files for format 1.7. Open those worlds in `strataweft-3d-1.7.html` or build them with that release's `world.py`. The new package is independent. [Comparison landmarks](research/continuity.md) document the earlier route and the facts carried forward.

## Evidence and scope

`catalog --audit` reports 769 observations in ten chapters. The 398 architectural records map to 325 families. Seven original forms cover additional gameplay needs. Related families share spatial operations. A yard, network or open precinct can have no interior. The 15 capability profiles can recur in different periods. Local history, society, terrain and resources qualify their effects. Inspect [evidence roles and limits](skill/strataweft-2/references/sources.md), [buildings](research/architecture.md), [complexes](research/complexes.md), [modern systems](research/modern.md) and [wayfinding](research/wayfinding.md).

This release builds stylized low-poly study scenes. Site placement uses an ordered set of adjoining parcels. Path and shape choices are bounded by the supplied families, ports and rules. A new city layout or new capability may need a further family or rule. The measurements are game design choices. Some are analogies with limited historic evidence. Detailed engineering, combat, automatic conversion of legacy scenes and engine-specific exports remain outside this release.

## Reproduce the checks

```sh
node tests/verify.js audit.json
node tools/coverage-report.js audit.json library.html
python tools/release.py --out local-release
```

Use a new report name and release directory. The final command includes the checks, unpacks the source into a clean directory, runs the suite there, builds all examples, tests two disposable skill installs and writes ZIPs, SHA-256 values and the report. The source archive includes the underlying survey. In the development tree it is read from the adjacent `docs/research` in the repository root. No 1.7 code or scene is needed. Check the visual results separately in the offline viewer. Programmatic checks cover representative cases and cannot determine how a new player finds the route.

[MIT license](LICENSE) for original material. Publications, games and other referenced works retain their respective rights. Source links describe the evidence and may change.
