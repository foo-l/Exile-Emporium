import json
from pathlib import Path

import pytest

from build_tiers import build_tiers

DATA = Path("tests/data/tiers")

STATS = [
    ("additional_strength", ["# to Strength"]),
    ("base_maximum_life", ["# to maximum Life"]),
    ("local_minimum_added_physical_damage", ["Adds # to # Physical Damage"]),
    (
        "self_bleed_duration_+%",
        [
            "#% increased Duration of Bleeding on You",
            "#% reduced Duration of Bleeding on You",
        ],
    ),
]
NAMES = {"Sapphire Ring", "Soldier Cuirass", "Warmonger Bow"}


@pytest.fixture
def mods():
    return json.loads((DATA / "mods.json").read_text(encoding="utf-8"))


@pytest.fixture
def bases():
    return json.loads((DATA / "base_items.json").read_text(encoding="utf-8"))


def build(mods, bases, names=NAMES):
    return build_tiers(mods, bases, dict(STATS), names, "1.2.3")


def ladder(out, base, key):
    if base not in out["bases"]:
        return None
    index = out["groups"][out["bases"][base]].get(key)
    return None if index is None else out["ladders"][index]


def test_lists_the_tiers_a_base_can_roll_best_first(mods, bases):
    out = build(mods, bases)

    assert out["version"] == "1.2.3"
    assert ladder(out, "Soldier Cuirass", "prefix base_maximum_life") == [
        [80, [[225, 250]]],
        [65, [[160, 179]]],
        [60, [[140, 159]]],
        [54, [[120, 139]]],
    ]
    # of these a ring rolls only the first, and one tier is no ladder
    assert ladder(out, "Sapphire Ring", "prefix base_maximum_life") is None


def test_a_line_with_two_values_keeps_both_ranges(mods, bases):
    tiers = ladder(
        build(mods, bases),
        "Warmonger Bow",
        "prefix local_minimum_added_physical_damage",
    )

    assert [len(ranges) for _, ranges in tiers] == [2, 2]


def test_a_reduced_line_is_written_low_to_high(mods, bases):
    out = build(mods, bases)

    assert ladder(out, "Soldier Cuirass", "suffix self_bleed_duration_+%") == [
        [mods["ReducedBleedDuration2"]["required_level"], [[41, 45]]],
        [mods["ReducedBleedDuration1"]["required_level"], [[36, 40]]],
    ]


def test_two_families_with_one_stat_are_left_out(mods, bases):
    other = {
        f"Other{k}": {**mods[k], "type": "Other"} for k in ("Strength1", "Strength2")
    }
    key = "suffix additional_strength"

    assert ladder(build(mods, bases), "Sapphire Ring", key) is not None
    assert ladder(build({**mods, **other}, bases), "Sapphire Ring", key) is None


def test_a_family_with_a_text_the_app_does_not_know_is_left_out(mods, bases):
    odd = {**mods["Strength2"], "text": "Something else"}

    out = build({**mods, "Strength2": odd}, bases)

    assert ladder(out, "Sapphire Ring", "suffix additional_strength") is None


def test_only_the_named_items_are_kept(mods, bases):
    out = build(mods, bases, {"Sapphire Ring"})

    assert list(out["bases"]) == ["Sapphire Ring"]


def test_a_name_with_two_sets_of_modifiers_is_left_out(mods, bases):
    twin = {"name": "Sapphire Ring", "domain": "item", "tags": ["bow"]}

    out = build(mods, {**bases, "twin": twin})

    assert "Sapphire Ring" not in out["bases"]
