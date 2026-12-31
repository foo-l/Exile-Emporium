"""Builds renderer/public/data/tiers.json, the tiers of each modifier per base item.

Reads the mods.json and base_items.json of the RePoE fork's Path of Exile 2
export (see "Modifier tiers" in AGENTS.md). Nothing is downloaded here.

The renderer finds a ladder with what it knows of a row: the base item's name,
then "<prefix or suffix> <id of the stat in stats.ndjson>". Where that names
more than one family of modifiers, the ladder is left out.

A text without tiers names neither the affix nor the modifier, so for a tier
worked out from the value "unsure" lists, per group, the keys whose stat comes
from more than one family that the base can have: a hybrid modifier, the other
affix, a desecrated modifier. "implicits" lists the stats of a base's own
implicit modifiers, which a screen read does not tell from the rolled ones.
"""

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

# equipment; flasks and charms. The modifiers of jewels ("misc") have one tier.
DOMAINS = {"item", "flask"}
GENERATIONS = {"prefix", "suffix"}
DESECRATED = "desecrated"

# "[Armour|Armour]" and "[Spell]" are links in the game's texts
LINK = re.compile(r"\[(?:[^|\]]*\|)?([^\]]*)\]")
NUMBER = r"-?\d+(?:\.\d+)?"
VALUE = rf"[+-]?(?:\(({NUMBER})-({NUMBER})\)|({NUMBER}))"


def read_ranges(text: str, matchers: list[str]) -> list[list[float]] | None:
    """The [low, high] of each "#" of the matcher the text is written with."""
    plain = LINK.sub(r"\1", text)
    for matcher in matchers:
        pattern = VALUE.join(re.escape(part) for part in matcher.split("#"))
        match = re.fullmatch(pattern, plain)
        if not match:
            continue
        groups = match.groups()
        return [
            sorted(_number(value) for value in ((fixed, fixed) if fixed else (a, b)))
            for a, b, fixed in zip(groups[::3], groups[1::3], groups[2::3], strict=True)
        ]
    return None


def _number(text: str) -> float:
    value = float(text)
    return int(value) if value.is_integer() else value


def _rolls_on(mod: dict, tags: set[str]) -> bool:
    # the first tag of the list that the item has decides
    weights = (w["weight"] for w in mod["spawn_weights"] if w["tag"] in tags)
    return next(weights, 0) > 0


def _ladder(family: list[dict], stats: dict[str, list[str]]):
    """The stat id of a family and its tiers, best first; None when unsure."""
    ids = {
        tuple(s["id"] for s in mod["stats"] if s["id"] in stats) for mod in family
    }
    levels = {mod["required_level"] for mod in family}
    if len(ids) != 1 or len(levels) != len(family) or len(family) < 2:
        return None
    known = ids.pop()
    if len(known) != 1:
        return None
    tiers = []
    for mod in sorted(family, key=lambda mod: -mod["required_level"]):
        ranges = read_ranges(mod["text"] or "", stats[known[0]])
        if not ranges:
            return None
        tiers.append([mod["required_level"], ranges])
    return known[0], tiers


def _group(
    domain: str, tags: set[str], mods: list[dict], stats: dict[str, list[str]]
) -> dict[str, list]:
    families = defaultdict(list)
    for mod in mods:
        if mod["domain"] == domain and _rolls_on(mod, tags):
            families[mod["generation_type"], mod["type"]].append(mod)

    # every stat of every family counts, so a second family makes a key unsure
    owners = defaultdict(set)
    for (generation, kind), family in families.items():
        for mod in family:
            if "\n" not in (mod["text"] or ""):
                for stat in mod["stats"]:
                    owners[f"{generation} {stat['id']}"].add(kind)

    out = {}
    for (generation, _), family in families.items():
        ladder = _ladder(family, stats)
        if ladder and len(owners[f"{generation} {ladder[0]}"]) == 1:
            out[f"{generation} {ladder[0]}"] = ladder[1]
    return out


def _unsure(
    domain: str, tags: set[str], mods: list[dict], ladders: dict[str, list]
) -> set[str]:
    """The keys whose stat more than one family of modifiers can put on the base."""
    owners = defaultdict(set)
    for mod in mods:
        if mod["domain"] in (domain, DESECRATED) and _rolls_on(mod, tags):
            for stat in mod["stats"]:
                owners[stat["id"]].add(
                    (mod["domain"], mod["generation_type"], mod["type"])
                )
    return {key for key in ladders if len(owners[_stat_of(key)]) > 1}


def _stat_of(key: str) -> str:
    return key.split(" ", 1)[1]


def build_tiers(
    mods: dict[str, dict],
    bases: dict[str, dict],
    stats: dict[str, list[str]],
    names: set[str],
    version: str,
) -> dict:
    """`stats` maps a stat id to its matcher texts, `names` are the bases to keep."""
    rollable = [
        mod
        for mod in mods.values()
        if mod["domain"] in DOMAINS and mod["generation_type"] in GENERATIONS
    ]
    untagged = rollable + [
        mod
        for mod in mods.values()
        if mod["domain"] == DESECRATED and mod["generation_type"] in GENERATIONS
    ]
    by_tags: dict[tuple, dict] = {}
    by_name = defaultdict(list)
    unsure_by_tags: dict[tuple, set[str]] = {}
    unsure_by_name = defaultdict(set)
    implicits_by_name = defaultdict(set)
    for base in bases.values():
        if base["domain"] in DOMAINS and base["name"] in names:
            key = (base["domain"], frozenset(base["tags"]))
            if key not in by_tags:
                by_tags[key] = _group(key[0], set(key[1]), rollable, stats)
                unsure_by_tags[key] = _unsure(
                    key[0], set(key[1]), untagged, by_tags[key]
                )
            unsure_by_name[base["name"]] |= unsure_by_tags[key]
            implicits_by_name[base["name"]].update(
                stat["id"]
                for implicit in base.get("implicits", [])
                for stat in mods[implicit]["stats"]
            )
            if by_tags[key] not in by_name[base["name"]]:
                by_name[base["name"]].append(by_tags[key])

    ladders: list = []
    groups: list = []
    unsure = defaultdict(set)
    implicits = {}
    out_bases = {}
    for name, found in sorted(by_name.items()):
        if len(found) != 1 or not found[0]:
            continue
        group = {
            key: _index(ladders, tiers) for key, tiers in sorted(found[0].items())
        }
        out_bases[name] = _index(groups, group)
        unsure[out_bases[name]] |= unsure_by_name[name]
        own = implicits_by_name[name] & {_stat_of(key) for key in group}
        if own:
            implicits[name] = sorted(own)
    return {
        "version": version,
        "bases": out_bases,
        "groups": groups,
        "ladders": ladders,
        "unsure": [sorted(unsure[index]) for index in range(len(groups))],
        "implicits": implicits,
    }


def _index(values: list, value) -> int:
    if value not in values:
        values.append(value)
    return values.index(value)


def _read_ndjson(path: Path) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mods", type=Path)
    parser.add_argument("base_items", type=Path)
    parser.add_argument("--version", required=True, help="game version of the export")
    parser.add_argument("--data", type=Path, default=Path(__file__).resolve().parents[2] / "renderer/public/data")
    args = parser.parse_args()

    stats = {
        stat["id"]: [matcher["string"] for matcher in stat["matchers"]]
        for entry in _read_ndjson(args.data / "en/stats.ndjson")
        for stat in entry.get("stats", [entry])
        if stat.get("id")
    }
    names = {
        item["refName"]
        for item in _read_ndjson(args.data / "en/items.ndjson")
        if item["namespace"] == "ITEM"
    }
    mods = json.loads(args.mods.read_text(encoding="utf-8"))
    bases = json.loads(args.base_items.read_text(encoding="utf-8"))
    out = build_tiers(mods, bases, stats, names, args.version)
    (args.data / "tiers.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
