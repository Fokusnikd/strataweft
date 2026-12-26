"""Install a complete snapshot without touching agent configuration."""
import argparse
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
SKILL = HERE/"skill"/"strataweft"


def payload():
    files = {"LICENSE": (HERE/"LICENSE").read_bytes()}
    for p in SKILL.rglob("*"):
        if p.is_symlink():
            raise ValueError(f"unexpected symlink {p}")
        if p.is_file() and p.suffix in (".md",".py",".json",".yaml"):
            files[p.relative_to(SKILL).as_posix()] = p.read_bytes()
    for name in ("SKILL.md","scripts/world.py","references/format.md"):
        if name not in files:
            raise ValueError(f"missing {name}")
    return files


def install(dirs, verify=False):
    data = payload()
    missing = []
    for dst in dirs:
        if dst.is_symlink():
            raise ValueError(f"refusing symlink destination {dst}")
        if not dst.exists():
            if verify:
                raise ValueError(f"missing {dst}")
            missing.append(dst)
        elif any(not (dst/p).is_file() or (dst/p).read_bytes()!=v for p,v in data.items()):
            raise ValueError(f"different files at {dst}, preserve or move the previous installation first")
    for dst in missing:
        dst.parent.mkdir(parents=True,exist_ok=True)
        with TemporaryDirectory(dir=dst.parent) as temp:
            src = Path(temp)/"strataweft"
            for p,v in data.items():
                f = src/p
                f.parent.mkdir(parents=True,exist_ok=True)
                f.write_bytes(v)
            src.rename(dst)
    for dst in dirs:
        for p,v in data.items():
            if (dst/p).read_bytes()!=v:
                raise ValueError(f"verification failed for {dst/p}")
        print(f"OK {len(data)} files: {dst}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("target",choices=["codex","claude","both"])
    parser.add_argument("--verify",action="store_true")
    args = parser.parse_args()
    paths = {"codex":Path.home()/".agents"/"skills"/"strataweft",
             "claude":Path(os.getenv("CLAUDE_CONFIG_DIR") or Path.home()/".claude")/"skills"/"strataweft"}
    try:
        install(list(paths.values()) if args.target=="both" else [paths[args.target]],args.verify)
    except (OSError,ValueError) as e:
        sys.exit(str(e))
