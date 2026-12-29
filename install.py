"""Install one additional Strataweft 2 skill. Standard library only."""
from __future__ import annotations

import argparse
import hashlib
import os
from pathlib import Path
import shutil
import sys
import tempfile

NAME = "strataweft-2"
SOURCE = Path(__file__).resolve().parent / "skill" / NAME
SKIP = {"__pycache__", ".DS_Store", "node_modules"}


def files(folder: Path) -> dict[str, str]:
    result = {}
    if folder.is_symlink():
        raise ValueError(f"Symbolic link at skill root / Ссылка вместо каталога {folder}")
    for path in sorted(folder.rglob("*")):
        rel = path.relative_to(folder)
        if any(part in SKIP for part in rel.parts) or path.suffix == ".pyc":
            continue
        if path.is_symlink():
            raise ValueError(f"Unexpected symbolic link / Ссылка в комплекте {rel}")
        if path.is_file():
            result[rel.as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    return result


def install(roots: list[Path], verify: bool = False) -> None:
    manifest = files(SOURCE)
    for name in ("SKILL.md", "LICENSE", "scripts/world.js", "viewer/index.html",
                 "agents/openai.yaml", "assets/evidence.json", "examples/cups.json"):
        if name not in manifest:
            raise ValueError(f"Incomplete distribution / Неполный комплект {name}")
    pending = []
    targets = list(dict.fromkeys(r.expanduser().resolve() / NAME for r in roots))
    for target in targets:
        if SOURCE in target.parents or target in SOURCE.parents:
            raise ValueError(f"Target overlaps the package / Каталоги пересекаются {target}")
        if target.is_symlink() or (target.exists() and not target.is_dir()):
            raise ValueError(f"Occupied path / Путь уже занят {target}")
        if target.exists():
            live = files(target)
            stale = sorted(key for key in set(live) | set(manifest) if live.get(key) != manifest.get(key))
            if stale:
                raise ValueError(f"Existing skill differs. Files preserved / Копия отличается. Файлы сохранены {target} {stale[:4]}")
        elif verify:
            raise ValueError(f"Missing installation / Нет установки {target}")
        else:
            pending.append(target)
    for target in pending:
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix=".strataweft-", dir=target.parent) as stage:
            tmp = Path(stage) / NAME
            shutil.copytree(SOURCE, tmp, ignore=shutil.ignore_patterns(*SKIP, "*.pyc"))
            if files(tmp) != manifest or target.exists() or target.is_symlink():
                raise ValueError(f"Install conflict / Конфликт установки {target}")
            tmp.rename(target)
    for target in targets:
        if files(target) != manifest:
            raise ValueError(f"Copy verification failed / Ошибка копирования {target}")
        print(f"Verified / Проверено {target} ({len(manifest)})")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=("codex", "claude", "both"))
    parser.add_argument("--codex-root", type=Path, default=Path.home() / ".agents" / "skills",
                        help="Parent directory of the new skill / каталог навыков")
    parser.add_argument("--claude-root", type=Path, default=Path(os.getenv("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "skills",
                        help="Parent directory of the new skill / каталог навыков")
    parser.add_argument("--verify", action="store_true", help="Read only / Только проверка")
    args = parser.parse_args()
    roots = {"codex": args.codex_root, "claude": args.claude_root}
    try:
        install(list(roots.values()) if args.target == "both" else [roots[args.target]], args.verify)
    except (OSError, ValueError) as exc:
        print(exc, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
