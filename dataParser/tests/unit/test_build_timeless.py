import math

from build_timeless import build

NODES = {
    "1": {"group": 1, "orbit": 0, "orbitIndex": 0, "isJewelSocket": True},
    "2": {"group": 1, "orbit": 1, "orbitIndex": 0, "name": "Near"},
    "3": {"group": 1, "orbit": 1, "orbitIndex": 1, "name": "Oracle's"},
    "4": {"group": 2, "orbit": 0, "orbitIndex": 0, "name": "Far"},
    "5": {"group": 2, "orbit": 1, "orbitIndex": 1, "name": "Key", "isKeystone": True},
    "6": {"group": 3, "orbit": 0, "orbitIndex": 0, "name": "Out", "isKeystone": True},
    "7": {"group": 3, "orbit": 0, "orbitIndex": 0, "classesStart": ["Witch"]},
}
NODES["3"]["unlockConstraint"] = {"ascendancy": "Oracle"}
# unlocked by other passives, for everyone
NODES["2"]["unlockConstraint"] = {"nodes": [4]}
TREE = {
    "constants": {
        "orbitAnglesByOrbit": [[0], [0, math.pi]],
        "orbitRadii": [0, 10],
    },
    "groups": [{"x": 0, "y": 0}, {"x": 100, "y": 0}, {"x": 5000, "y": 0}],
    "nodes": NODES,
}
RINGS = {
    "tree": "1_0",
    "radius": 1260,
    "sockets": [
        {
            "id": 1,
            "index": 7,
            "notables": [{"id": i, "name": NODES[str(i)]["name"]} for i in (4, 3, 2)],
        }
    ],
}
JEWEL = {
    "name": "Heroic Tragedy",
    "type": 6,
    "revision": 1,
    "min": 100,
    "max": 8000,
    "notables": [
        {"id": "a", "name": "A", "weight": 5, "stats": ["1% more"]},
        {"id": "b", "name": "B", "weight": 0, "stats": []},
    ],
}


def test_socket_is_named_by_its_nearest_notable() -> None:
    [socket] = build(RINGS, [JEWEL], TREE)["sockets"]
    # what only the Oracle has comes last, with a mark
    assert socket["notables"] == [[2, "Near"], [4, "Far"], [3, "Oracle's", 1]]
    assert socket["near"] == ["Witch"]
    assert socket["from"] == 5000
    assert socket["index"] == 7


def test_keystones_are_those_in_the_ring() -> None:
    [socket] = build(RINGS, [JEWEL], TREE)["sockets"]
    assert socket["keystones"] == ["Key"]


def test_a_replacement_that_cannot_come_up_is_left_out() -> None:
    [jewel] = build(RINGS, [JEWEL], TREE)["jewels"]
    assert jewel["notables"] == [["A", 5, ["1% more"]]]
