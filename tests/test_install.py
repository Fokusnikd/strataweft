"""Release and rollback tests, using temporary client roots only."""
from contextlib import redirect_stdout, redirect_stderr
from io import StringIO
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import install as m  # noqa: E402


def write(folder, contents):
    folder.mkdir(parents=True)
    (folder / "SKILL.md").write_bytes(contents)


class Transaction(unittest.TestCase):
    def setUp(self):
        clean = tempfile.TemporaryDirectory()
        self.addCleanup(clean.cleanup)
        root = self.home = Path(clean.name)
        self.roots = {"codex": root / "first" / "skills", "claude": root / "second" / "skills"}
        self.backup = root / "outside backups"
        self.dst = [x / m.NAME for x in self.roots.values()]
        self.old = [b"older release", b"later release"]
        for path, content in zip(self.dst, self.old):
            write(path, content)
            write(path.parent / "strataweft", b"1.x private edits")
        self.initial = [m.inspect(p) for p in self.dst]
        # Small, distinct release fixtures. Never accept these outside this process.
        self.enter(patch.dict(m.RELEASES, dict(zip(("fixture-A", "fixture-B"), self.initial))))
        self.enter(redirect_stdout(StringIO()))

    def enter(self, cm):
        cm.__enter__()
        self.addCleanup(cm.__exit__, None, None, None)

    def run_install(self, **options):
        return m.install(self.roots, self.backup, **options)

    def versions(self):
        return [m.inspect(p) for p in self.dst]

    def tearDown(self):
        for root in self.roots.values():
            self.assertEqual((root / "strataweft/SKILL.md").read_bytes(), b"1.x private edits")
            self.assertFalse(list(root.glob(".strataweft-stage-*")))

    def update(self):
        self.run_install(update=True)
        self.assertEqual(self.versions(), [m.CURRENT] * 2)
        return next(self.backup.iterdir())

    def test_mixed_roundtrip_and_noop(self):
        with self.assertRaises(ValueError):
            self.run_install()
        self.assertFalse(self.backup.exists())
        saved = self.update()
        self.run_install(update=True)
        self.run_install(verify=True)
        self.assertEqual(list(self.backup.iterdir()), [saved])
        self.assertEqual([m.inspect(saved / k) for k in self.roots], self.initial)
        self.run_install(rollback=saved.name)
        self.assertEqual(self.versions(), self.initial)
        self.run_install(rollback=saved.name)
        self.assertEqual(self.versions(), self.initial)
        self.assertEqual(json.loads((saved / "manifest.json").read_bytes())["status"], "restored")

    def test_absent_client_returns_to_absent(self):
        self.dst[0].rename(self.home / "other")
        with self.assertRaises(ValueError):
            self.run_install(verify=True)
        self.assertFalse(self.backup.exists() or self.dst[0].exists())
        saved = self.update()
        self.run_install(rollback=saved.name)
        self.assertEqual(self.versions(), [None, self.initial[1]])

    def test_mixed_current_and_stale(self):
        self.dst[0].rename(self.home / "other")
        shutil.copytree(m.SOURCE, self.dst[0])
        saved = self.update()
        self.assertFalse((saved / "codex").exists())
        self.run_install(rollback=saved.name)
        self.assertEqual(self.versions(), [m.CURRENT, self.initial[1]])

    def test_every_unknown_file_or_version_blocks_both(self):
        other = self.dst[1] / "private"
        other.write_bytes(b"unknown")
        with self.assertRaises(ValueError):
            self.run_install(update=True)
        self.assertEqual(m.inspect(self.dst[0]), self.initial[0])
        self.assertFalse(self.backup.exists())
        self.assertEqual(other.read_bytes(), b"unknown")
        other.unlink()
        (self.dst[1] / "SKILL.md").write_bytes(b"customized")
        with self.assertRaises(ValueError):
            self.run_install(update=True)
        self.assertFalse(self.backup.exists())
        (self.dst[1] / "SKILL.md").unlink()
        with self.assertRaises(ValueError):
            self.run_install(update=True)
        self.assertEqual(m.inspect(self.dst[0]), self.initial[0])

    def test_file_changes_after_update_block_rollback(self):
        saved = self.update()
        (self.dst[1] / "SKILL.md").write_bytes(b"keep me")
        live = self.versions()
        with self.assertRaises(ValueError):
            self.run_install(rollback=saved.name)
        self.assertEqual(live, self.versions())

    def test_corrupt_snapshot_and_foreign_selection(self):
        saved = self.update()
        for key in ("../bad", "0", saved.name + "x"):
            with self.assertRaises(ValueError):
                self.run_install(rollback=key)
        with self.assertRaises(ValueError):
            m.install({"codex": self.roots["codex"]}, self.backup, rollback=saved.name)
        with self.assertRaises(ValueError):
            m.install(dict(reversed(list(self.roots.items()))), self.backup, rollback=saved.name)
        (saved / "claude/SKILL.md").write_bytes(b"corrupt")
        with self.assertRaises(ValueError):
            self.run_install(rollback=saved.name)
        self.assertEqual(self.versions(), [m.CURRENT] * 2)

    def test_failure_after_displacing_second_client(self):
        old = Path.rename

        def fail(path, dst):
            if path.name == "new" and dst == self.dst[1]:
                raise PermissionError("injected second-client error")
            return old(path, dst)

        with patch.object(Path, "rename", fail), self.assertRaisesRegex(PermissionError, "injected"):
            self.run_install(update=True)
        self.assertEqual(self.versions(), self.initial)
        saved = next(self.backup.iterdir())
        self.assertEqual([m.inspect(saved / k) for k in self.roots], self.initial)

    def test_final_check_failure_restores_both(self):
        orig = m.save_state

        def fail(path, data, status):
            if status == "applied":
                raise OSError("injected final error")
            orig(path, data, status)

        with patch.object(m, "save_state", fail), self.assertRaisesRegex(OSError, "final error"):
            self.run_install(update=True)
        self.assertEqual(self.versions(), self.initial)

    def test_reject_overlap(self):
        root = self.roots["codex"]
        for second in [root, self.dst[0] / "skills", m.SOURCE, m.SOURCE.parent]:
            with self.assertRaises(ValueError):
                m.install({"codex": root, "claude": second}, self.backup, update=True)
        with self.assertRaises(ValueError):
            m.install(self.roots, root / "backups", update=True)
        self.assertEqual(self.versions(), self.initial)
        self.assertFalse(self.backup.exists())

    def test_reject_directory_link(self):
        outside = self.home / "other"
        self.dst[1].rename(outside)
        link = self.dst[1]
        if os.name == "nt":
            subprocess.run(["cmd.exe", "/d", "/c", "mklink", "/J", str(link), str(outside)],
                           check=True, stdout=subprocess.DEVNULL)
        else:
            link.symlink_to(outside, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "junction"):
            self.run_install(update=True)
        self.assertFalse(self.backup.exists())
        self.assertEqual(m.inspect(outside), self.initial[1])

    def test_custom_claude_home_and_cli_modes(self):
        cfg = self.home / "custom"
        with patch.dict(os.environ, {"CLAUDE_CONFIG_DIR": str(cfg)}):
            with redirect_stderr(StringIO()):
                self.assertEqual(m.main(["claude", "--verify"]), 2)
                self.assertFalse(cfg.exists())
                with self.assertRaises(SystemExit):
                    m.main(["claude", "--verify", "--update"])
            self.assertEqual(m.main(["claude"]), 0)
            self.assertEqual(m.main(["claude", "--verify"]), 0)
            self.assertEqual(m.inspect(cfg / "skills" / m.NAME), m.CURRENT)


if __name__ == "__main__":
    unittest.main()
