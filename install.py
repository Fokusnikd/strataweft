"""Install a complete snapshot without touching agent configuration."""
import argparse
import hashlib
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
SKILL = HERE/"skill"/"strataweft"
PREVIOUS = {"24d37c4a8192b7980c1872a5f15cc355995d2ee88c307f0f5894c0a012ba31e9":"1.0.0",
            "7fa3ff7abfd04c306a4574fcf2aadab5c87f09ce1b0d0f727098093ee826aab1":"1.1.0",
            "073e7b7f36162aed0867d33c42869a590549f39a01f8027f363deb43f0adc95d":"1.2.0"}


def digest(data):
    blob = b"".join(k.encode()+b"\0"+hashlib.sha256(v).digest() for k,v in sorted(data.items()))
    return hashlib.sha256(blob).hexdigest()


def snapshot(folder):
    files = {}
    for p in folder.rglob("*"):
        if p.is_symlink() or getattr(p,"is_junction",lambda:False)():
            raise ValueError(f"refusing linked file or directory {p}")
        if p.is_file() and not (p.suffix==".pyc" and p.parent.name=="__pycache__"):
            files[p.relative_to(folder).as_posix()] = p.read_bytes()
    return files


def payload():
    files = {"LICENSE": (HERE/"LICENSE").read_bytes()}
    for p in SKILL.rglob("*"):
        if p.is_symlink():
            raise ValueError(f"unexpected symlink {p}")
        if p.is_file() and p.suffix in (".md",".py",".json",".yaml",".html"):
            files[p.relative_to(SKILL).as_posix()] = p.read_bytes()
    for name in ("SKILL.md","scripts/world.py","references/format.md","references/placement.md",
                 "scripts/contents.py","scripts/stock.py","scripts/contents.html",
                 "scripts/setting.py","scripts/motifs.py","references/heritage.md",
                 "scripts/patterns.py","scripts/planning.py","scripts/layouts.py",
                 "scripts/wings.py","scripts/layout.html","references/planning.md"):
        if name not in files:
            raise ValueError(f"missing {name}")
    return files


def install(dirs, verify=False, update=False):
    data = payload()
    pending = {}
    if update and verify:
        raise ValueError("choose --update or --verify")
    for dst in dirs:
        if dst.is_symlink() or getattr(dst,"is_junction",lambda:False)():
            raise ValueError(f"refusing symlink destination {dst}")
        if not dst.exists():
            if verify:
                raise ValueError(f"missing {dst}")
            pending[dst] = None
            continue
        current=snapshot(dst)
        if current==data:
            continue
        old = digest(current)
        if not update or old not in PREVIOUS or dst.name!="strataweft":
            raise ValueError(f"different files at {dst}, preserve local edits before installing")
        pending[dst]=old
    for dst,old in pending.items():
        dst.parent.mkdir(parents=True,exist_ok=True)
        with TemporaryDirectory(dir=dst.parent) as temp:
            src = Path(temp)/"strataweft"
            for p,v in data.items():
                f = src/p
                f.parent.mkdir(parents=True,exist_ok=True)
                f.write_bytes(v)
            if snapshot(src)!=data:
                raise ValueError("staging failed")
            if old is None:
                src.rename(dst)
                continue
            vault = dst.parent.parent/"strataweft-backups"
            if vault.is_symlink() or getattr(vault,"is_junction",lambda:False)():
                raise ValueError(f"refusing linked backup folder {vault}")
            vault.mkdir(exist_ok=True)
            backup = vault/(PREVIOUS[old]+"-"+Path(temp).name)
            if backup.exists() or digest(snapshot(dst))!=old:
                raise ValueError(f"changed while updating {dst}")
            dst.rename(backup)
            try:
                src.rename(dst)
            except OSError:
                if not dst.exists():
                    backup.rename(dst)
                raise
            print(f"Previous installation: {backup}")
    for dst in dirs:
        for p,v in data.items():
            if (dst/p).read_bytes()!=v:
                raise ValueError(f"verification failed for {dst/p}")
        print(f"OK {len(data)} files: {dst}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("target",choices=["codex","claude","both"])
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--verify",action="store_true")
    mode.add_argument("--update",action="store_true",help="upgrade a known unmodified release with a backup")
    args = parser.parse_args()
    paths = {"codex":Path.home()/".agents"/"skills"/"strataweft",
             "claude":Path(os.getenv("CLAUDE_CONFIG_DIR") or Path.home()/".claude")/"skills"/"strataweft"}
    try:
        install(list(paths.values()) if args.target=="both" else [paths[args.target]],args.verify,args.update)
    except (OSError,ValueError) as e:
        sys.exit(str(e))
