"""Install Strataweft 2, update known releases, or restore a verified snapshot."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import sys
import tempfile
from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import uuid4

NAME = "strataweft-2"
SOURCE = Path(__file__).resolve().parent / "skill" / NAME
VERSION = "2.3.0"
# SHA-256 of the canonical path -> SHA-256 inventory of each published skill.
# Keep this outside the installation. No update code or state goes in user worlds.
RELEASES = {
    "2.0.0": "3d675cbad3f55de23948a6e73281376432f5f1b8065df79bbcb63c58c0a4e073",
    "2.1.0": "dc949751b65166de5fcf5b59c2e15c075be89eb0cfc846f9f7ee72ef8f4c37c8",
    "2.2.0": "e2829034f0f0216c0abf5c4a9f05cc963f3918c1257c92fbccaec54972f3b6e5",
    "2.3.0": "242ce2fb77c6672ba1b8490c3d4bdd257e9b8cf0e24b25f8c6e977185de64423",
}
CURRENT = RELEASES[VERSION]
ID = re.compile(r"[0-9]{8}T[0-9]{6}Z-[a-f0-9]{12}")


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def plain(path: Path) -> None:
    """Do not follow a symbolic link or a Windows reparse point, even on 3.10."""
    try:
        info = path.lstat()
    except FileNotFoundError:
        return
    if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
        raise ValueError(f"Link or junction / Ссылка вместо каталога или файла {path}")


def root(path: Path) -> Path:
    result = path.expanduser().absolute()
    plain(result)
    return result.resolve()


def files(folder: Path) -> dict[str, str]:
    plain(folder)
    require(folder.is_dir(), f"Missing directory / Нет каталога {folder}")
    inventory = {}

    def visit(parent):
        entries = sorted(parent.iterdir())
        require(bool(entries), f"Empty directory / Пустой каталог {parent}")
        for path in entries:
            plain(path)
            if path.is_dir():
                visit(path)
            else:
                require(path.is_file(), f"Unexpected entry / Необычный файл {path}")
                inventory[path.relative_to(folder).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()

    visit(folder)
    return inventory


def fingerprint(manifest: dict) -> str:
    data = json.dumps(manifest, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(data.encode("utf8")).hexdigest()


def inspect(folder: Path) -> str | None:
    plain(folder)
    return fingerprint(files(folder)) if folder.exists() else None


def name_of(digest):
    if digest is None:
        return "absent"
    return next((v for v, code in RELEASES.items() if code == digest), "modified")


def overlaps(a: Path, b: Path) -> bool:
    return a == b or a in b.parents or b in a.parents


@dataclass
class Slot:
    app: str
    target: Path
    before: str | None
    after: str | None
    source: Path | None
    stage: Path | None = None
    displaced: bool = False
    placed: bool = False

    def record(self):
        return dict(app=self.app, path=str(self.target), before=self.before, after=self.after,
                    previousVersion=name_of(self.before), version=name_of(self.after))


def expect(folder, checksum):
    require(inspect(folder) == checksum, f"Unexpected content / Содержимое изменилось {folder}")


def copy_checked(source, dest, checksum):
    expect(source, checksum)
    shutil.copytree(source, dest, symlinks=True)
    expect(dest, checksum)


def save_state(folder, data, status):
    data["status"] = status
    temp = folder / ("manifest-" + uuid4().hex + ".tmp")
    plain(folder / "manifest.json")
    with temp.open("x", encoding="utf8") as file:
        json.dump(data, file, ensure_ascii=False, indent=2)
        file.flush()
        os.fsync(file.fileno())
    temp.replace(folder / "manifest.json")


def snapshot(slots, backup):
    ident = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ-") + uuid4().hex[:12]
    folder = backup / ident
    folder.mkdir(parents=True, mode=0o700)
    for slot in slots:
        if slot.before is not None and slot.before != slot.after:
            copy_checked(slot.target, folder / slot.app, slot.before)
    data = {"format": 1, "skill": NAME, "id": ident, "targets": [s.record() for s in slots]}
    data["inventory"] = fingerprint(data)
    save_state(folder, data, "prepared")
    print(f"Backup / Резервная копия {ident}  {folder}", flush=True)
    return folder, data


def plan_restore(slots, backup, ident):
    require(bool(ID.fullmatch(ident)), "Invalid backup ID / Неверный идентификатор")
    folder = backup / ident
    plain(folder)
    manifest = folder / "manifest.json"
    plain(manifest)
    data = json.loads(manifest.read_text(encoding="utf8"))
    error = f"Invalid or unrelated backup / Проверьте копию и выбранные каталоги {folder}"
    require(isinstance(data, dict) and data.get("format") == 1 and data.get("skill") == NAME and
            data.get("id") == ident and data.get("status") in ("applied", "prepared", "restored"), error)
    require(data.get("inventory") == fingerprint({k: v for k, v in data.items() if k not in ("inventory", "status")}), error)
    rows = data.get("targets")
    require(isinstance(rows, list) and len(rows) == len(slots), error)
    for slot, row in zip(slots, rows):
        # Only current CLI targets can be written. Recorded paths are comparison data.
        require(isinstance(row, dict) and row.get("app") == slot.app and
                row.get("path") == str(slot.target) and row.get("after") == CURRENT and
                "before" in row and row["before"] in (None, *RELEASES.values()), error)
        old = row["before"]
        require(row.get("previousVersion") == name_of(old) and row.get("version") == VERSION, error)
        accepted = {"applied": (CURRENT,), "restored": (old,), "prepared": (CURRENT, old)}[data["status"]]
        require(slot.before in accepted,
                f"Changed after update / Копия после обновления изменилась {slot.target}")
        slot.after = old
        slot.source = None
        if old is not None and old != CURRENT:
            slot.source = folder / slot.app
            expect(slot.source, old)
    return folder, data


def switch(slot):
    """Both renames stay on the target filesystem. Never overwrite a changed tree."""
    expect(slot.target, slot.before)
    if slot.before is not None:
        slot.target.rename(slot.stage / "old")
        slot.displaced = True
        expect(slot.stage / "old", slot.before)
    if slot.after is not None:
        expect(slot.target, None)
        (slot.stage / "new").rename(slot.target)
        slot.placed = True


def undo(slot):
    if slot.placed:
        expect(slot.target, slot.after)
        slot.target.rename(slot.stage / "reverted")
    if slot.displaced:
        expect(slot.target, None)
        (slot.stage / "old").rename(slot.target)
    expect(slot.target, slot.before)


def commit(slots, record, restoring):
    changes = [slot for slot in slots if slot.before != slot.after]
    retained = []
    try:
        for slot in changes:
            parent = slot.target.parent
            parent.mkdir(parents=True, exist_ok=True)
            slot.stage = Path(tempfile.mkdtemp(prefix=".strataweft-stage-", dir=parent))
            if slot.after is not None:
                copy_checked(slot.source, slot.stage / "new", slot.after)
        for slot in slots:
            expect(slot.target, slot.before)
        for slot in changes:
            switch(slot)
        for slot in slots:
            expect(slot.target, slot.after)
        if record:
            save_state(*record, "restored" if restoring else "applied")
    except BaseException as error:
        for slot in reversed(changes):
            if slot.displaced or slot.placed:
                try:
                    undo(slot)
                except (ValueError, OSError):
                    retained.append(slot.stage)
        if retained:
            raise OSError("Manual recovery / Сохранены каталоги для восстановления " +
                          ", ".join(map(str, retained))) from error
        raise
    finally:
        for slot in changes:
            path = slot.stage
            if path and path not in retained:
                try:
                    # Only remove this invocation's private staging directory.
                    plain(path)
                    require(path.resolve().parent == slot.target.parent and path.name.startswith(".strataweft-stage-"),
                            f"Unsafe temp path / Проверьте временный каталог {path}")
                    if (path / "old").exists():
                        expect(path / "old", slot.before)
                    shutil.rmtree(path)
                except (ValueError, OSError) as error:
                    print(f"Inspect staging directory / Проверьте каталог {path} ({error})", file=sys.stderr)


def install(roots, backup_root, *, verify=False, update=False, rollback=None):
    expect(SOURCE, CURRENT)
    parents = {k: root(v) for k, v in roots.items()}
    backup = root(backup_root)
    require(not any(overlaps(root(p), backup) for p in (Path.home() / ".agents" / "skills",
                Path(os.getenv("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "skills")),
            f"Keep backups outside skill directories / Храните копии отдельно от навыков {backup}")
    slots = []
    for app, parent in parents.items():
        target = parent / NAME
        require(not overlaps(target, SOURCE) and not overlaps(parent, backup)
                and not overlaps(backup, SOURCE)
                and not any(overlaps(parent, s.target.parent) for s in slots),
                f"Overlapping paths / Каталоги пересекаются {target} {backup}")
        slots.append(Slot(app, target, inspect(target), CURRENT, SOURCE))

    record = None
    if rollback is not None:
        record = plan_restore(slots, backup, rollback)
    else:
        for slot in slots:
            if verify:
                require(slot.before == CURRENT, f"Missing or different / Проверьте установку {slot.target}")
            if slot.before not in (None, CURRENT):
                require(update and slot.before in RELEASES.values(),
                        f"Files preserved / Файлы сохранены {slot.target} ({name_of(slot.before)}). "
                        "Use --update only for an unmodified release / Обновить можно только неизменённый выпуск")
        if update and any(s.before != s.after for s in slots):
            record = snapshot(slots, backup)

    if not verify and any(s.before != s.after for s in slots):
        commit(slots, record, rollback is not None)
    for slot in slots:
        print(f"Verified / Проверено {slot.app} {name_of(slot.after)}  {slot.target}")
    if record and rollback is not None:
        print(f"Restored / Восстановлено {rollback}")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=("codex", "claude", "both"))
    parser.add_argument("--codex-root", type=Path, default=Path.home() / ".agents" / "skills",
                        help="Parent directory of skills / каталог навыков")
    parser.add_argument("--claude-root", type=Path, default=Path(os.getenv("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "skills",
                        help="Parent directory of skills / каталог навыков")
    parser.add_argument("--backup-root", type=Path, default=Path.home() / ".strataweft" / "backups",
                        help="Outside skill discovery directories / отдельно от навыков")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--verify", action="store_true", help="Read only / Только проверка")
    mode.add_argument("--update", action="store_true", help="Save previous releases and update / Обновить с резервной копией")
    mode.add_argument("--rollback", metavar="ID", help="Restore the saved clients / Вернуть прежние установки")
    args = parser.parse_args(argv)
    roots = {"codex": args.codex_root, "claude": args.claude_root}
    selected = roots if args.target == "both" else {args.target: roots[args.target]}
    try:
        install(selected, args.backup_root, verify=args.verify, update=args.update, rollback=args.rollback)
    except (OSError, ValueError, RuntimeError) as exc:
        print(exc, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
