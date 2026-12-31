# Strataweft 2.3.0

**Local development version.** Try the [five route examples](skill/strataweft-2/references/routes.md). Run `node skill/strataweft-2/scripts/world.js demo --routes --out routes.html` at the repository root. Open the file, select **Analysis**, disable a skill or action and compare the paths. Public downloads and live demos below still refer to 2.2.0.

[Русский](README.ru.md) · [Live demos](https://fokusnikd.github.io/strataweft/?lang=en) · [Download the offline kit](https://github.com/Fokusnikd/strataweft/releases/download/v2.2.0/strataweft-2.2.0-offline.zip) · [Guide](docs/guide.md) · [Release notes](CHANGELOG.md)

**Turn a story into a 3D game world you can walk through.** Tell Codex or Claude Code what people believe, what they can still build and what they lost. Review the assumptions together. Strataweft builds the terrain, places, objects and paths locally, then lets you trace a design decision back to the story.

[![The Road of Two Bowls in the browser. A bridge connects the temple and the burial ground. Six points on the timeline show how the valley changed.](docs/images/cups-en.png)](https://fokusnikd.github.io/strataweft/play/cups.html?lang=en)

[Walk the Road of Two Bowls](https://fokusnikd.github.io/strataweft/play/cups.html?lang=en) · [Explore all 18 worlds](https://fokusnikd.github.io/strataweft/play/worlds.html?lang=en)

## What changes when you add one sentence?

> In a medieval valley next to the river the monks keep an archive. Students copy manuscripts and read the chronicles. **The monks carry books across the river.**

Open the [original archive](https://fokusnikd.github.io/strataweft/play/bank-en.html?lang=en) and the [version with the last sentence](https://fokusnikd.github.io/strataweft/play/ferry-en.html?lang=en). Both use seed 37. The archive stays in use. The second world gains a crossing and a walkable descent to a landing. [Switch between them on one page](https://fokusnikd.github.io/strataweft/?lang=en#story).

| Try this | Look for |
| --- | --- |
| [The Salt Bend Archive](https://fokusnikd.github.io/strataweft/play/ford.html?lang=en) | Search **Checks** for `soc.timbuktu`. Rescuing manuscripts and copying texts lead to the same set of shelves. |
| [The Bell That Still Rings](https://fokusnikd.github.io/strataweft/play/bell.html?lang=en) | Find **Surviving mechanism** in **Objects**. Compare the two periods. The keeper can still start it after the last fitter leaves. Repair knowledge is gone. |
| [The Road of Two Bowls](https://fokusnikd.github.io/strataweft/play/cups.html?lang=en) | Compare years 45 and 229, then try the two crossings in the present. |

## Three ways to start

**Explore offline.** Extract the [offline ZIP](https://github.com/Fokusnikd/strataweft/releases/download/v2.2.0/strataweft-2.2.0-offline.zip) and open `offline/strataweft-3d-2.2.html` in a browser. No install or server is required. You can switch the interface between EN and RU. Stories and place names keep their original language.

**Create with an assistant.** Open a terminal in the extracted folder or repository root. Use Python 3.10+ for installation and Node.js 18+ for generation. Choose `codex`, `claude` or `both`.

```sh
python install.py both
python install.py both --verify
```

Start a new session in your project and try this prompt.

> Use strataweft-2. The only surviving machine is worshipped as a god. Ask me what changed after the war, show which library entries fit and why, then let me review the choices before we build.

Already using 2.0 or 2.1? Use `python install.py both --update` and save the backup ID. Read [how to update and roll back](docs/guide.md#update-and-rollback) first.

**Build from the terminal.** From a clone or either release ZIP, use Node.js 18+ directly. No npm packages are needed.

```sh
node skill/strataweft-2/scripts/world.js demo ford --out archive.html
```

Open `archive.html`. The [step-by-step guide](docs/guide.md) covers a new story, review, approval, reproducible builds and inspection.

## What 2.2 adds

The compiler can use evidence from a story to select compatible practices, merge repeated results, add services to a place and carry individual properties through time. The inspector shows why an item appeared or why an alternative was declined.

The [interactive report](https://fokusnikd.github.io/strataweft/play/library.html?lang=en) distinguishes **769 individually tested observations** from **36 direct contributors** across the 18 examples. Another 27 supplied rules or properties. See [what those tests measure](CHANGELOG.md) and [what changed since the previous public release](https://github.com/Fokusnikd/strataweft/releases/tag/v2.2.0).

Strataweft produces stylized low-poly studies and structured world data. Available building families and route rules limit what it can generate. Plan for engine integration, controller tuning and playtesting separately.

## Reference

- [Skill instructions](skill/strataweft-2/SKILL.md) · [Reading a story](skill/strataweft-2/references/meaning.md) · [Authoring format](skill/strataweft-2/references/format.md) · [Viewer controls](skill/strataweft-2/references/viewer.md)
- [Evidence and limitations](skill/strataweft-2/references/sources.md) · [Contributing and testing](CONTRIBUTING.md)
- [Legacy 1.7](https://github.com/Fokusnikd/strataweft/tree/v2.2.0/legacy) remains in the repository with its own tools. Old worlds stay with their original toolchain.

[MIT](LICENSE) covers original Strataweft material. Referenced works remain with their respective rights holders.
