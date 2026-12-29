# Strataweft 1.7

> **Version 1.7.** Run the commands from `legacy/`. For the current version, see the [2.2 guide](../README.md).

[Русский](README.ru.md) · [Workshop](skill/strataweft/references/workshop.md) · [Pattern library](skill/strataweft/references/catalog.md) · [Field notes](skill/strataweft/references/research.md) · [Data reference](skill/strataweft/references/format.md)

A bilingual design skill and offline toolkit for original game worlds. Start with a belief, follow its consequences through history, and turn places into playable routes. Use it with Codex, Claude Code, or directly from Python. MIT licensed.

> The sea has loaned the city one dry day. Its old bell keeps the tide away. Why is the bell across the channel, and who still maintains the lift?

In the included **Salt on the Bells** example, the player can see the destination from the lighthouse. Restoring pressure at the bottom of a dry dock activates both a return lift and the bridge to the bell. The former signal station survives as a historical layer, without requiring a visit to the past.

![Vertical routes in the Russian tide example](docs/tide.svg)

## Install

From the extracted repository root with Python 3.10 or newer, no third-party packages required.

```sh
python install.py both
python install.py both --verify
```

Use `codex` or `claude` instead of `both` for a single client. Targets are [Codex](https://learn.chatgpt.com/docs/build-skills) at `~/.agents/skills/strataweft` and [Claude Code](https://code.claude.com/docs/en/skills) at `~/.claude/skills/strataweft` (or its configured CLAUDE_CONFIG_DIR). No changes to client settings. Restart the client or open a fresh session to refresh the list.

- **Codex** — `$strataweft I want to create a game world. Start with three myths and let me choose.`
- **Claude Code** — `/strataweft I want to create a game world. Help me design its first region.`
- Natural prompts such as “I want to create a game world” can activate the skill. Explicit invocation selects it directly.
- For persistence, specify a world directory. Keep creative projects outside the installation. Resume with “Continue the world in PATH, show the last decision and its consequences.”
- For an unchanged 1.0.0, 1.1.0, 1.2.0, 1.3.0, 1.4.0, 1.5.0 or 1.6.0 install run `python install.py both --update`, then verify. The previous directory is preserved under strataweft-backups outside skills. A modified install stops the update before either client is changed. Preserve your local edits and reconcile them separately.

## 1.7 · From a story to a place

Start with your own idea. Try “The townspeople call an ancient computer the Oracle. Help me create a game world.” The agent matches your story to the [knowledge library](skill/strataweft/references/knowledge.md), offers alternatives and asks about consequential gaps. Review the foundation before generating space. Keep several traditions, explicitly decline religion or delegate open decisions. A saved conversation can be resumed.

Explore 12 period profiles, 16 cultural practices, 10 environments, 24 myth motifs, 12 belief and civic models and 16 historical changes. The library covers 120 places in 24 families, 16 layout programmes, 50 room types, 30 connections, 80 interior and exterior details and 60 object types. See the [research notes](skill/strataweft/references/evidence.md) and [additional sources](skill/strataweft/assets/knowledge/sources.json).

**Try the institute.** Open the standalone HTML. Select the institute, collection room or transferred cabinet in the first example. Change Public to Permit and then to Systems. Inspect construction, sample access, equipment and the replaced cabinet door. Compare preserves the camera. The world menu includes a 1.7 copy of the Two Cups example.

```sh
python skill/strataweft/scripts/world.py catalog --audit
python skill/strataweft/scripts/world.py demo ../institute institute
python skill/strataweft/scripts/world.py scene ../institute --apply
python skill/strataweft/scripts/viewer.py ../strataweft-3d-1.7.html
```

See [interviews, keys and overrides](skill/strataweft/references/knowledge.md) to create a world. Source decisions remain separate from built snapshots. Library changes are previewed before application. Some fields explain history without a distinct model. Physical checks on the demonstration routes and player comprehension are separate acceptance steps.

## 1.6 · From belief to a walkable route

Build the offline HTML as described below. Select the Two Cups 1.6 example in the world menu. **World review** exposes historical layers, funding, design choices and measurements. Pick a roof or search for a cabinet. **Compare** preserves the camera between versions. **Player** starts without author markers. Press E to act nearby.

Build the example independently from the repository root

```sh
python skill/strataweft/scripts/world.py demo ../two-cups-16 procession16
python skill/strataweft/scripts/world.py scene ../two-cups-16 --apply
node skill/strataweft/scripts/spatial.js ../two-cups-16/scene.json ../two-cups-16/spatial.json
node skill/strataweft/scripts/proof.js ../two-cups-16/scene.json
```

[Generation and verification](skill/strataweft/references/generation.md) · [Research scope](skill/strataweft/references/evidence.md). Try `dispatch` for a different patronage model. Use `procession` for the preserved 1.5 example.

## 1.5 · Offline 3D inspector

Build one HTML file from the repository root. Select the 1.5 example for the two-zone procession walkthrough. Use Open or drag in a saved `scene.json`. The browser and the headless CLI share the same spatial compiler.

```sh
python skill/strataweft/scripts/viewer.py strataweft-3d.html
```

[Walkthrough, controls and data formats](skill/strataweft/references/viewer.md#en). Use 1 to orbit, 2 to fly, 3 to walk. Drain the crypt in States or change a shared design for all its instances in Style.

## 1.4 · Object model and registries

In [The Two Cups](skill/strataweft/assets/procession.json) one workshop casts two statues for different sites. Two cabinets share a design. A third has an older case with a replacement door. Change `samples.oak.values.material` in `scene-profile.json` and run `scene ../two-cups --diff` to see the two affected copies. The lock, wear and repair remain local.

```sh
python skill/strataweft/scripts/world.py demo ../two-cups procession
python skill/strataweft/scripts/world.py scene ../two-cups
python skill/strataweft/scripts/world.py scene ../two-cups --apply
python skill/strataweft/scripts/world.py scene ../two-cups --check
python skill/strataweft/scripts/world.py scene ../two-cups --instances variant:cabinet.oak
python skill/strataweft/scripts/world.py scene ../two-cups --inspect instance:author.old
python skill/strataweft/scripts/world.py scene ../two-cups --inspect effect:yard.breach
```

[Scene model, examples and extensions](skill/strataweft/references/scene.md) · [Profile](skill/strataweft/assets/scene/procession.json). The scene command accepts 1.3 worlds. It preserves `world.json` and writes choices, references and approximate sizes in hero heights to `scene.json`.

## 1.3 · Story-bearing places, room plans and 3D views

[Planning guide](skill/strataweft/references/planning.md) · [Postal example](skill/strataweft/assets/planning/en.json). Choose the few surviving structures that explain a place. The local catalog offers 120 structures and traces, 50 space types, 30 connection types and six reusable exploration techniques. A full world can keep room plans for only the zones that need them.

```sh
python skill/strataweft/scripts/world.py demo post postal
python skill/strataweft/scripts/world.py stock post --apply
python skill/strataweft/scripts/world.py plan post --profile skill/strataweft/assets/planning/en.json --zone office --apply
python skill/strataweft/scripts/world.py build post
```

Open `layout.html` beside the reported world.md. The floor view and the rotating model share one diagram. Select rooms, inspect clues and isolate a level. Room dimensions are estimates in hero heights. A verified graph still needs camera and movement tests in the target engine.

## 1.2 · Interiors and exteriors before maps

Start with [the story and its patrons](skill/strataweft/references/heritage.md). Let Strataweft propose a compact set of functional and cultural details for each place. A reusable library covers 24 place families, mixed uses, local overrides and explicit absences. Compare a temple and a family crypt in the same society.

```text
python skill/strataweft/scripts/world.py dress skill/strataweft/assets/heritage/en --summary
python skill/strataweft/scripts/world.py find detail.
```

For your own editable world, preview with `dress DIR`, set constraints in `heritage`, then run `dress DIR --apply`. Backups protect the original. Use `dress DIR --summary` for a readable brief. This pass can run before the route graph exists.

## Try an atlas

Run the following from the repository root, choosing a fresh folder. The command prefix can also point to the installed scripts/world.py.

```sh
python skill/strataweft/scripts/world.py demo my-world echo
python skill/strataweft/scripts/world.py resume my-world
python skill/strataweft/scripts/world.py stock my-world
python skill/strataweft/scripts/world.py stock my-world --apply
python skill/strataweft/scripts/world.py validate my-world
python skill/strataweft/scripts/world.py build my-world
python skill/strataweft/scripts/world.py impact my-world events.vow
python skill/strataweft/scripts/world.py find forge
```

Other samples are `tide` (Russian, stacked loops) and `postal` (English, social exploration). For an empty draft run `python skill/strataweft/scripts/world.py init another-world --title "My world" --lang en`.

Edit **world.json**. Build prints the latest atlas path. Open world.md there to browse the place-by-era matrix, linked cards, SVG views and a winning path. Snapshots preserve earlier results.

## 1.1 · Objects and quests

After stock and build, open **contents.html** beside world.md. The list, filters and XY projection work offline. Click a × group repeatedly to cycle through nearby points. This read-only view leaves flags unchanged.

Ask the skill to populate a connected map. It uses original site functions, historical evidence, gates and return routes, then offers improvements for each zone. The [placement guide](skill/strataweft/references/placement.md) covers 18 categories. All zone cards preserve empty lists. Each object records its XYZ location, approach, cue, condition, action, reward, effect and origin. Quest stages reuse object IDs.

The stock command previews the first pass. Use --apply to save it with a backup. Supply --slots on the first pass to use known positions. Unmeasured points stay provisional. See the [field contract](skill/strataweft/references/format.md) for the JSON example and verification boundaries. Previously reviewed content is preserved. A project with its own compiler must edit its source and regenerate world.json.

The checker tracks a single run at a time, counts required visits, and detects irreversible traps even when a winning route exists. Costs are Boolean. Large combinations may hit the search limit. Direction, visibility, pacing, implicit history and movement tolerances deserve manual review and blockout tests. No engine or geometry is bundled.

## Develop

Run `python -m unittest discover -s tests -v`. See [Contributing](CONTRIBUTING.md) for extension rules and behavioral checks. [MIT](LICENSE) applies to original code and documentation. Linked third-party works remain with their owners.
