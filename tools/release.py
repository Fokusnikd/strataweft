"""Build and test version 2 in isolation. Never install to a user's skill directories."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
VERSION = "2.3.0"
NAME = f"strataweft-{VERSION}"
EDITION = VERSION.rsplit(".", 1)[0]
HTML = f"strataweft-3d-{EDITION}.html"
REPORT = NAME + "-audit.json"
SKILL = "skill/strataweft-2"


def run(cwd, *args, capture=False, rejected=False):
    p = subprocess.run(list(map(str, args)), cwd=cwd, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1",
                     "PYTHONUTF8": "1", "NODE_PATH": ""}, text=True, encoding="utf8",
                     stdout=subprocess.PIPE if capture else None,
                     stderr=subprocess.PIPE if rejected else None)
    if not rejected and p.returncode:
        raise RuntimeError(f"Check failed {args!r}")
    if rejected and p.returncode != 2:
        raise RuntimeError(f"Expected a protected installation {args!r}")
    return p.stdout or ""


def sha(data):
    return hashlib.sha256(data).hexdigest()


def index(root):
    return {p.relative_to(root).as_posix(): sha(p.read_bytes()) for p in sorted(root.rglob("*")) if p.is_file()
            and not set(p.parts) & {".git", "__pycache__", "node_modules"}}


def write(path, obj):
    path.write_bytes((json.dumps(obj, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))


def archive(file, root):
    with ZipFile(file, "x", ZIP_DEFLATED, compresslevel=9) as z:
        for name in index(root):
            item = ZipInfo(NAME + "/" + name, date_time=(2026, 12, 29, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            z.writestr(item, (root / name).read_bytes(), ZIP_DEFLATED, 9)
    with ZipFile(file) as z:
        if z.testzip() is not None:
            raise RuntimeError(f"Invalid ZIP {file}")


def prepare(folder):
    for item in ("skill", "tests", "research", "tools", "site", "docs"):
        shutil.copytree(ROOT / item, folder / item, ignore=shutil.ignore_patterns("__pycache__", "*.pyc", ".DS_Store", "node_modules"))
    for item in ("LICENSE", "README.md", "README.ru.md", "CHANGELOG.md", "CHANGELOG.ru.md", "CONTRIBUTING.md", "install.py"):
        shutil.copyfile(ROOT / item, folder / item)
    if (folder / "LICENSE").read_bytes() != (folder / SKILL / "LICENSE").read_bytes():
        raise RuntimeError("Missing MIT notice")
    source = index(folder)
    run(folder, sys.executable, "-B", "tools/pack_research.py")
    run(folder, "node", "tools/pack_topology.js")
    if source != index(folder):
        raise RuntimeError("The evidence import changed the package")
    for f in [*(folder / SKILL).rglob("*.md"), *(folder / "research").glob("*.md"),
              *(folder / "docs").rglob("*.md"), *folder.glob("*.md")]:
        for link in re.findall(r"\]\(([^)]+)\)", f.read_text(encoding="utf8")):
            if link.startswith(("http:", "https:", "#", "mailto:")):
                continue
            if not (f.parent / link.split("#")[0]).exists():
                raise RuntimeError(f"Broken relative link in {f.name}: {link}")


def install_both(folder, temp):
    base = ("install.py", "both", "--codex-root", temp / "codex", "--claude-root", temp / "claude")
    for root in (temp / "codex", temp / "claude"):
        previous = root / "strataweft"
        previous.mkdir(parents=True)
        (previous / "SKILL.md").write_text("legacy", encoding="utf8")
    run(folder, sys.executable, "-B", *base)
    run(folder, sys.executable, "-B", *base, "--verify")
    verified = {}
    for app in ("codex", "claude"):
        root = temp / app / "strataweft-2"
        if (temp / app / "strataweft/SKILL.md").read_bytes() != b"legacy":
            raise RuntimeError("Sibling modified")
        if index(root) != index(folder / SKILL):
            raise RuntimeError("Installed skill mismatch")
        examples = {}
        for label in ("cups", "ford", "bell"):
            project = folder / f"offline/worlds-{EDITION}" / label
            p = temp / (app + "." + label + ".world.json")
            view = temp / (app + "." + label + ".html")
            run(root, "node", "scripts/world.js", "build", project / "design.json",
                "--out", p, "--view", view, capture=True)
            run(root, "node", "scripts/world.js", "check", p, capture=True)
            if p.read_bytes() != (project / "world.json").read_bytes():
                raise RuntimeError(f"Installed generator output changed for {label}")
            if (project / "scene.html").exists() and view.read_bytes() != (project / "scene.html").read_bytes():
                raise RuntimeError(f"Viewer changed for {label}")
            if label == "ford":
                why = json.loads(run(root, "node", "scripts/world.js", "inspect", p, "--site", "house",
                                    "--phase", "oath", "--why", "soc.community-copies", capture=True))
                if not (why["basis"] and why["sources"] and why["entity"] and why["with"]):
                    raise RuntimeError("Missing merged provenance in installed CLI")
            examples[label] = {"worldSHA256": sha(p.read_bytes()), "standaloneSHA256": sha(view.read_bytes())}
        verified[app] = {"files": len(index(root)), **examples["cups"], "examples": examples, "siblingPreserved": True}
    if verified["codex"] != verified["claude"]:
        raise RuntimeError("Cross-install mismatch")
    edit = temp / "claude/strataweft-2/SKILL.md"
    edit.write_bytes(b"local changes")
    run(folder, sys.executable, "-B", *base, rejected=True, capture=True)
    if edit.read_bytes() != b"local changes":
        raise RuntimeError("Local changes overwritten")
    return verified


def release(out, previous=None):
    out = out.resolve()
    out.mkdir(exist_ok=True, parents=True)
    if any((out / p).exists() for p in (NAME + ".zip", NAME + "-offline.zip", HTML, REPORT, f"worlds-{EDITION}", f"routes-{EDITION}", f"strataweft-routes-{EDITION}.html", NAME + "-routes.html")):
        raise ValueError("Preserving the old distribution. Select an empty output folder.")
    with tempfile.TemporaryDirectory(prefix="strataweft-build-") as tmp:
        work = Path(tmp)
        folder = work / "source" / NAME
        staging = work / "out"
        staging.mkdir()
        prepare(folder)
        sourceZip = staging / (NAME + ".zip")
        archive(sourceZip, folder)
        # All build and verification commands run from the unpacked ZIP. Neither tree includes 1.7.
        extracted = work / "clean"
        with ZipFile(sourceZip) as z:
            z.extractall(extracted)
        clean = extracted / NAME
        if index(clean) != index(folder):
            raise RuntimeError("Source ZIP differs from its payload")
        tool = clean / SKILL
        for p in sorted(clean.rglob("*.js")):
            if "survey" not in p.parts:
                run(clean, "node", "--check", p, capture=True)
        run(clean, sys.executable, "-B", "tests/test_install.py")
        previous_report = None
        if previous is not None:
            previous_report = json.loads(run(clean, sys.executable, "-B", "tests/upgrade_history.py",
                                             previous.resolve(), capture=True))
        report = work / "audit.json"
        run(clean, "node", "tests/verify.js", report)
        output = clean / "offline"
        run(clean, "node", "tools/bundle.js", output)
        data = json.loads(report.read_bytes())
        data["isolatedInstalls"] = install_both(clean, work / "hosts")
        data["installationHistory"] = previous_report
        data["sourceZIP"] = sha(sourceZip.read_bytes())
        data["standalone"] = sha((output / HTML).read_bytes())
        data["proof"] = "Fresh source ZIP -> checks -> offline HTML -> two temporary installs -> same world bytes"
        write(output / REPORT, data)
        run(clean, "node", "tools/coverage-report.js", output / REPORT, output / (NAME + "-coverage.html"))
        run(clean, "node", "tools/route-report.js", output / REPORT, output / (NAME + "-routes.html"))
        write(output / (NAME + "-checksums.json"), index(output))
        offline = staging / (NAME + "-offline.zip")
        archive(offline, clean)
        with ZipFile(offline) as z:
            if sha(z.read(NAME + "/offline/" + HTML)) != data["standalone"]:
                raise RuntimeError("Wrong packaged viewer")
        shutil.copytree(output, staging, dirs_exist_ok=True)
        for name in (sourceZip, offline, staging / HTML):
            Path(str(name) + ".sha256").write_bytes((sha(name.read_bytes()) + "  " + name.name + "\n").encode("utf8"))
        files = index(staging)
        for name, signature in files.items():
            if (out / name).exists():
                raise ValueError(f"Existing file preserved {out / name}")
        for name, signature in files.items():
            target = out / name
            target.parent.mkdir(exist_ok=True, parents=True)
            with target.open("xb") as f:
                f.write((staging / name).read_bytes())
            if sha(target.read_bytes()) != signature:
                raise RuntimeError(f"Distribution mismatch {target}")
        print(f"Verified {len(files)} files at {out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True, help="Unused directory for a new distribution")
    parser.add_argument("--previous-dir", type=Path, help="Directory with 2.0 and 2.1 ZIPs, plus 2.2 if available")
    args = parser.parse_args()
    release(args.out, args.previous_dir)
