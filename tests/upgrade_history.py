"""Exercise update and rollback with archived skill trees, no previous code executed."""
from __future__ import annotations

import json
import os
from pathlib import Path, PurePosixPath
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import install  # noqa: E402


def check(archives: Path, versions=("2.0.0", "2.1.0")):
    with tempfile.TemporaryDirectory(prefix="strataweft-upgrade-") as tmp:
        root = Path(tmp)
        backup = root / "saves"
        commands = [sys.executable, "-B", str(ROOT / "install.py"), "both", "--backup-root", str(backup)]
        targets = {}

        def invoke(*flags):
            subprocess.run([*commands, *flags], check=True, cwd=ROOT, stdout=subprocess.PIPE,
                           env={**os.environ, "PYTHONUTF8": "1"})

        for app, v in zip(("codex", "claude"), versions, strict=True):
            dest = root / app / "skills" / install.NAME
            commands.extend(["--" + app + "-root", str(dest.parent)])
            prefix = f"strataweft-{v}/skill/{install.NAME}/"
            with zipfile.ZipFile(archives / f"strataweft-{v}.zip") as z:
                for member in z.infolist():
                    if member.is_dir() or not member.filename.startswith(prefix):
                        continue
                    rel = PurePosixPath(member.filename[len(prefix):])
                    out = dest / rel
                    if ".." in rel.parts or "\\" in str(rel) or ":" in str(rel) or not out.resolve().is_relative_to(dest):
                        raise ValueError("Unexpected archive member")
                    out.parent.mkdir(exist_ok=True, parents=True)
                    with out.open("xb") as file:
                        file.write(z.read(member))
            install.expect(dest, install.RELEASES[v])
            targets[dest] = v
        invoke("--update")
        invoke("--verify")
        invoke("--update")
        [snapshot] = backup.iterdir()
        for p in targets:
            install.expect(p, install.CURRENT)
        invoke("--rollback", snapshot.name)
        for p, v in targets.items():
            install.expect(p, install.RELEASES[v])
        return {"from": list(targets.values()), "to": install.VERSION, "repeated": True,
                "snapshotCount": 1, "restoredFiles": sum(len(install.files(p)) for p in targets)}


if __name__ == "__main__":
    source = Path(sys.argv[1]).resolve()
    result = check(source)
    if (source / "strataweft-2.2.0.zip").exists():
        result["from22"] = check(source, ("2.2.0", "2.2.0"))
    print(json.dumps(result))
