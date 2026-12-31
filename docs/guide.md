# From a story to a walkable scene

**Local version 2.3.** See the [route guide](../skill/strataweft-2/references/routes.md) for new interview fields, examples, status definitions and limits of the verifier. The linked public package is 2.2.

[Русский](guide.ru.md) · [Overview](../README.md) · [Release files and checksums](https://github.com/Fokusnikd/strataweft/releases/tag/v2.2.0)

## Choose a starting point

| Goal | Start here | Requirements |
| --- | --- | --- |
| Explore a world | [Online gallery](https://fokusnikd.github.io/strataweft/?lang=en) or extract the [offline kit](https://github.com/Fokusnikd/strataweft/releases/download/v2.2.0/strataweft-2.2.0-offline.zip) and open `offline/strataweft-3d-2.2.html` | Desktop browser |
| Try an interview | Install the skill from either ZIP or the repository | Codex or Claude Code, Python 3.10+ for setup, Node.js 18+ for generation |
| Use the command line | Extract [the 2.2 source ZIP](https://github.com/Fokusnikd/strataweft/releases/download/v2.2.0/strataweft-2.2.0.zip), use the offline kit or clone the repository | Node.js 18+, no npm dependencies |

Run commands from the directory containing `install.py`. Use `python3` in place of `python` if needed. The compiler and exported HTML work locally. The assistant uses the model and connection configured in your client.

## Find a decision in 3D

1. Open [The Salt Bend Archive](https://fokusnikd.github.io/strataweft/play/ford.html?lang=en) or `offline/worlds-2.2/ford/scene.html`. Choose **EN** if needed.
2. In **Checks**, type `soc.timbuktu`. Expand the result, follow the object link and focus the camera on the shelves. One group of manuscripts came from a fire, others were copied here. Two reasons share the same storage.
3. Open [The Bell That Still Rings](https://fokusnikd.github.io/strataweft/play/bell.html?lang=en) or `offline/worlds-2.2/bell/scene.html`. In **Objects**, search for `Surviving mechanism`. Change periods. The winter keeper still has permission to operate the machine. Its last repairer has left.

[![Inspector focused on the archive shelves with two records in the side panel](images/shelf-en.png)](https://fokusnikd.github.io/strataweft/play/ford.html?lang=en)

In **Orbit**, drag to rotate and scroll to zoom. In **Walk**, move with WASD, drag to look and press E to interact. Press M for markers, X for a cutaway and H to frame the world. **Compare** keeps the viewpoint while you drag the divider between periods. [Full controls](../skill/strataweft-2/references/viewer.md).

## Install and start an interview

Choose one target. Replace `both` with `codex` or `claude` to install just that client.

```sh
python install.py both
python install.py both --verify
```

The installer adds `strataweft-2` under `~/.agents/skills` and `~/.claude/skills`. A configured `CLAUDE_CONFIG_DIR` changes the second parent to its `skills` directory. The older `strataweft` folder can stay alongside it. Start a new client session in the folder where you want your world files.

**Example conversation**

> **Author** — Use strataweft-2. In a medieval valley the monks keep an archive beside a river. Students copy manuscripts there. Show me which facts affect the layout. Ask about important gaps together.
>
> **Assistant** — Copying suggests writing desks and shared storage. Does the river only mark the edge of the site, or do books travel across it? Who has to reach the water?
>
> **Author** — The monks carry books across the river. Keep the archive. Let the player start there and reach the landing. Save a draft in my project. Show me your assumptions and a preview before approval.

The assistant checks actors, dates, beliefs and capabilities against your words. You can delegate smaller decisions. Ask it to explain the loss from any substitution. Once the review matches your intent, ask it to approve, build and verify the world. Keep your project outside the installed skill.

## Try the same story in a terminal

The [short story](examples/ferry-en.txt) and two reviewed readings, [bank](examples/bank-en.json) and [crossing](examples/ferry-en.json), are included. The local interview suggests keywords. Read the draft before deciding who acts or whether a statement is true. For example, the students copy the manuscripts and the monks transport them.

```sh
node skill/strataweft-2/scripts/world.js interview docs/examples/ferry-en.txt --en --seed 37 --out work/draft.json
node skill/strataweft-2/scripts/world.js questions work/draft.json
```

To continue with your own draft, record the answers under `answers` and apply them to `source`. Check the quoted facts in `source.meaning.facts`. Mark `source.meaning.readBy` as `author` after your own review or let the assistant record its reading as `agent`. Keep open choices visible. [How to read a story](../skill/strataweft-2/references/meaning.md) · [Field reference](../skill/strataweft-2/references/format.md).

To follow a known example, use the included structured story below. For your own project substitute the reviewed draft in the first command. Use new output paths on each run.

```sh
node skill/strataweft-2/scripts/world.js review docs/examples/ferry-en.json --out work/review.json --view work/preview.html
```

Open `work/preview.html` and read `work/review.json`. Expect an archive and a connected crossing. Resolve any conflicts or open questions in the input, then review again. To try the original bank, repeat with `bank-en.json` and a different output path. The same seed is used in both.

**After accepting the review**, build the scene.

```sh
node skill/strataweft-2/scripts/world.js approve work/review.json --out work/design.json
node skill/strataweft-2/scripts/world.js build work/design.json --out work/world.json --view work/world.html
node skill/strataweft-2/scripts/world.js check work/world.json
```

Open `work/world.html`, or load `world.json` with **Open** in the viewer. Save the approved design and the exact generator and catalogue version for repeat builds. To revise a world, edit a copy of the input. Add `--against work/design.json` to a new review and inspect the differences before approving it.

### Inspect a larger example

```sh
node skill/strataweft-2/scripts/world.js example ford --out work/ford.json
node skill/strataweft-2/scripts/world.js review work/ford.json --out work/ford.review.json --view work/ford.preview.html
```

After checking the preview, run the following commands.

```sh
node skill/strataweft-2/scripts/world.js approve work/ford.review.json --out work/ford.design.json
node skill/strataweft-2/scripts/world.js build work/ford.design.json --out work/ford.world.json --view work/ford.html
node skill/strataweft-2/scripts/world.js inspect work/ford.world.json --site house --phase oath --why soc.timbuktu
```

Look for `mode` set to `merged`, `with` containing `soc.community-copies` and `entity` equal to `mark:house.use.interior-shelf-current`. The offline kit also includes the input, review, design and world JSON for all 18 examples under `offline/worlds-2.2/`.

## Update and rollback

Use the **new** installer. An ordinary install preserves a different version. An explicit update accepts an unchanged 2.0.0 or 2.1.0 installation, installs any missing selected target and skips an identical 2.2.0. Close active work and keep personal projects separately.

```sh
python install.py both --update
python install.py both --verify
```

Save the printed backup ID and path. The default is `~/.strataweft/backups`. Repeating an up-to-date install creates no new backup. To restore, replace `BACKUP_ID` with the exact ID. Use the same target and custom paths as for the update.

```sh
python install.py both --rollback BACKUP_ID
```

A previously missing target returns to its absent state. If the installer detects local changes, an unknown version or a damaged backup, keep the files and compare them with the matching release. A failed second replacement triggers recovery of the first. The 2.2 `--verify` command checks for 2.2.0. After a rollback use the matching older tools.

Custom parent paths use `--codex-root` and `--claude-root`. Keep `--backup-root` outside both clients’ skill directories. The backup covers installed skill files only.

For a 2.0 or 2.1 project, keep its original toolchain and build a separate 2.2 design from a copy of its input. For earlier projects, use [the 1.7 tools in legacy/](https://github.com/Fokusnikd/strataweft/tree/v2.2.0/legacy) from a full repository checkout. Installing the skill does not convert world files.
