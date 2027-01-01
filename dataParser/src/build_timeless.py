"""Builds renderer/public/data/timeless.json, what a Timeless Jewel can change.

Reads the data of FrZRyZe's poe2-timeless-jewels (the sockets, the notables in
their rings and the two tables of replacements) and the passive tree of Path of
Building for Path of Exile 2, which has the positions: a socket is named by the
notable nearest to it (see "Timeless Jewels" in AGENTS.md). Nothing is
downloaded here.
"""

import argparse
import json
import math
from pathlib import Path

JEWELS = ("heroic-tragedy.json", "undying-hate.json")


def positions(tree: dict) -> dict[int, tuple[float, float]]:
    angles = tree["constants"]["orbitAnglesByOrbit"]
    radii = tree["constants"]["orbitRadii"]
    groups = tree["groups"]
    found = {}
    for key, node in tree["nodes"].items():
        # groups are counted from 1
        if "group" not in node or "orbit" not in node:
            continue
        group = groups[node["group"] - 1]
        angle = angles[node["orbit"]][node["orbitIndex"]]
        radius = radii[node["orbit"]]
        found[int(key)] = (
            group["x"] + radius * math.sin(angle),
            group["y"] - radius * math.cos(angle),
        )
    return found


def build_socket(socket: dict, radius: float, tree: dict, at: dict) -> dict:
    nodes = tree["nodes"]
    here = at[socket["id"]]

    def distance(node_id: int) -> float:
        return math.dist(here, at[node_id])

    def hidden(node_id: int) -> bool:
        # a constraint without an ascendancy is for everyone: other passives unlock it
        constraint = nodes[str(node_id)].get("unlockConstraint", {})
        return constraint.get("ascendancy") == "Oracle"

    starts = [int(k) for k, node in nodes.items() if node.get("classesStart")]
    keystones = [
        int(k)
        for k, node in nodes.items()
        if node.get("isKeystone") and int(k) in at and distance(int(k)) <= radius
    ]
    nearest = min(starts, key=distance)
    return {
        "id": socket["id"],
        "index": socket["index"],
        "near": nodes[str(nearest)]["classesStart"],
        "from": round(distance(nearest)),
        "keystones": [nodes[str(k)]["name"] for k in sorted(keystones, key=distance)],
        # the nearest first: it names the socket. Those only the Oracle has come
        # last, with a 1
        "notables": [
            [n["id"], n["name"], *([1] if hidden(n["id"]) else [])]
            for n in sorted(
                socket["notables"], key=lambda n: (hidden(n["id"]), distance(n["id"]))
            )
        ],
    }


def build(rings: dict, jewels: list[dict], tree: dict) -> dict:
    at = positions(tree)
    sockets = [build_socket(s, rings["radius"], tree, at) for s in rings["sockets"]]
    return {
        "tree": rings["tree"],
        "jewels": [
            {
                "name": jewel["name"],
                "type": jewel["type"],
                "revision": jewel["revision"],
                "min": jewel["min"],
                "max": jewel["max"],
                "notables": [
                    [n["name"], n["weight"], n["stats"]]
                    for n in jewel["notables"]
                    if n["weight"] > 0
                ],
            }
            for jewel in jewels
        ],
        "sockets": sorted(sockets, key=lambda s: s["from"]),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("rings", type=Path, help="data/ of poe2-timeless-jewels")
    parser.add_argument("tree", type=Path, help="tree.json of Path of Building")
    args = parser.parse_args()

    def read(path: Path) -> dict:
        return json.loads(path.read_text(encoding="utf-8"))

    data = build(
        read(args.rings / "tree.json"),
        [read(args.rings / name) for name in JEWELS],
        read(args.tree),
    )
    out = Path(__file__).resolve().parents[2] / "renderer/public/data/timeless.json"
    out.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
