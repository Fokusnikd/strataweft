"""Shared, read-only inputs. No client-specific tables or executable rules in data."""
from functools import lru_cache
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "assets" / "knowledge"
VERSION = "1.7.0"


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate library key " + key)
        result[key] = value
    return result


@lru_cache(maxsize=None)
def read(name):
    return json.loads((ROOT / (name + ".json")).read_text(encoding="utf8"), object_pairs_hook=unique)


def extend(dest, extra):
    overlap = set(dest) & set(extra)
    if overlap:
        raise ValueError("duplicate built-in " + str(sorted(overlap)))
    dest.update(extra)
