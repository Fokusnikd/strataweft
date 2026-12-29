"""Stage local exports beside their destination, inheriting the same access rules."""
from contextlib import contextmanager
from pathlib import Path
import shutil
from uuid import uuid4


@contextmanager
def stage(parent):
    # Python's private temporary directories can pass a creator-only Windows ACL
    # on to files even after rename. Use normal creation inside the user's folder.
    parent = Path(parent).resolve(strict=True)
    folder = parent / (".strataweft-" + uuid4().hex)
    folder.mkdir()
    try:
        yield folder
    finally:
        if folder.exists() and not folder.is_symlink() and folder.resolve() == folder:
            shutil.rmtree(folder)
