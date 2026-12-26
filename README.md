# Strataweft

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
- Upgrades refuse conflicting files. Preserve local edits and move the old skill directory aside before reinstalling. To uninstall remove only the installed strataweft directory for the chosen client.

## Try an atlas

Run the following from the repository root, choosing a fresh folder. The command prefix can also point to the installed scripts/world.py.

```sh
python skill/strataweft/scripts/world.py demo my-world echo
python skill/strataweft/scripts/world.py resume my-world
python skill/strataweft/scripts/world.py validate my-world
python skill/strataweft/scripts/world.py build my-world
python skill/strataweft/scripts/world.py impact my-world events.vow
python skill/strataweft/scripts/world.py find forge
```

Other samples are `tide` (Russian, stacked loops) and `postal` (English, social exploration). For an empty draft run `python skill/strataweft/scripts/world.py init another-world --title "My world" --lang en`.

Edit **world.json**. Build prints the latest atlas path. Open world.md there to browse the place-by-era matrix, linked cards, SVG views and a winning path. Snapshots preserve earlier results. Authoring needs a human or AI, the CLI only processes explicit data.

The checker tracks a single run at a time, counts required visits, and detects irreversible traps even when a winning route exists. Costs are Boolean. Large combinations may hit the search limit. Direction, visibility, pacing, implicit history and movement tolerances deserve manual review and blockout tests. No engine or geometry is bundled.

## Develop

Run `python -m unittest discover -s tests -v`. See [Contributing](CONTRIBUTING.md) for extension rules and behavioral checks. [MIT](LICENSE) applies to original code and documentation. Linked third-party works remain with their owners.
