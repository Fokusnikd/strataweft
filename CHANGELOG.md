# What changed in Strataweft

## 2.3.0 · Unreleased

- The [route planner](skill/strataweft-2/references/routes.md) connects 132 techniques in 15 families to history, survey data, terrain and abilities. Review unlock order and corrections before approval.
- A present-day layer stores passages, actions, shared conditions, shortcuts and replay commands. Search detects traps and verifies movement including jumps, timed gates, platforms, swimming, flight, cargo and escorts.
- Compare approaches and change a condition in **Analysis**. Four new stories accompany the Road of Two Bowls. A bilingual report distinguishes original, independent and new stories from targeted tests.

[Русский](CHANGELOG.ru.md) · [Guide](docs/guide.md) · [2.2.0 downloads](https://github.com/Fokusnikd/strataweft/releases/tag/v2.2.0)

## 2.2.0

**A story can change what gets built.** The [two river scenes](https://fokusnikd.github.io/strataweft/?lang=en#story) have the same seed. Adding a sentence about transporting books adds a crossing while the archive keeps its purpose.

- **Story interpretation.** The assistant records quotes, actors, sites, periods and uncertainty. A claim about a god can explain a ritual. Operating or repairing a device needs separate evidence. The local interview command supplies a preliminary reading.
- **Knowledge selection.** The generator considers compatible evidence without requiring a list of observation IDs. It can combine two reasons into one physical result, distribute services between sites and show which alternatives it rejected. Try `soc.timbuktu` in the [archive](https://fokusnikd.github.io/strataweft/play/ford.html?lang=en).
- **Continuity.** Each property has its own inheritance rules. In [the bell example](https://fokusnikd.github.io/strataweft/play/bell.html?lang=en), permission to operate a machine survives the loss of repair knowledge.
- **Space and review.** Supporting facilities can add reachable areas around a core activity. Check assumptions and substitutions before approval. Inspect the resulting objects and compare a revision with an earlier design.
- **Delivery.** The 2.2 tools now live at the repository root. Both clients support explicit updates with a backup, verification and [rollback](docs/guide.md#update-and-rollback). The bilingual gallery and offline kit include 18 example worlds and a searchable report.

### How to read the numbers

The [interactive report](https://fokusnikd.github.io/strataweft/play/library.html?lang=en) separates observations exercised in controlled scenarios from the ones selected by a particular story.

| Test | Result | Interpretation |
| --- | --- | --- |
| Individual observations | 769 | Each was tested in a suitable context, with a separate rejection check. |
| Architectural selection | 398 | Tests supplied purpose, place, time and catalogue-derived traits while withholding the type ID and name. Adding the traits changed 310 winners and increased the scores of 88 others. |
| Other observations | 371 | Compatible facts triggered a result without an explicit adoption instruction. Removing the cause changed a physical result. |
| 18 bundled worlds, 40 historical snapshots | 36 direct, 27 additional sources, 706 outside these worlds | The first 16 examples used 31 directly. A story uses a subset. The 35 base rules govern properties and traversal. They are a different measure. |
| 12 Russian and English stories | 7 passed initially, 12 passed on replay | The same interpretations were checked again after corrections. This measures regression on those examples. It gives no estimate of success with unfamiliar prose. |

Open `offline/strataweft-2.2.0-audit.json` for the full offline evidence. Route checks cannot tell you whether new players will notice a shortcut. The catalogue constrains layouts and geometry.

## Since the last public release

[1.3.0](https://github.com/Fokusnikd/strataweft/releases/tag/v1.3.0) was the preceding public release. The intervening work is included here.

- The 1.4–1.7 line introduced shared object variants, an offline viewer, traversable terrain, historical layers and an adaptive interview. The [complete 1.7 toolkit](https://github.com/Fokusnikd/strataweft/tree/v2.2.0/legacy) stays separate for existing worlds.
- The 2.0–2.1 work introduced the Node.js pipeline from story to approved design, a research catalogue, building families, alternative paths, secrets, traversal checks and comparison of historical snapshots. The current catalogue includes 325 building families. A family can support multiple building types.
- The `strataweft-2` skill can coexist with `strataweft`. The updater preserves known previous installations. Keep your older projects with the version that produced them. Use a copy of their source for a new 2.2 review.

[Full comparison from 1.3.0](https://github.com/Fokusnikd/strataweft/compare/v1.3.0...v2.2.0) · [MIT](LICENSE)
