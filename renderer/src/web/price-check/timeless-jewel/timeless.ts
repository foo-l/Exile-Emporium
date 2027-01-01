import { shallowRef } from "vue";
import type { ParsedItem } from "@/parser";
import { TinyMt } from "./tiny-mt";

// What a Timeless Jewel turns the notables in its ring into. The calculation
// and most of the data are FrZRyZe's: see renderer/AGENTS.md and
// THIRD_PARTY_NOTICES.md.

/** public/data/timeless.json, written by dataParser/src/build_timeless.py. */
export interface TimelessData {
  tree: string;
  jewels: TimelessPool[];
  // the nearest to the start of a class first
  sockets: TimelessSocket[];
}

interface TimelessPool {
  name: string;
  type: number;
  revision: number;
  min: number;
  max: number;
  notables: Array<[name: string, weight: number, stats: string[]]>;
}

export interface TimelessSocket {
  id: number;
  index: number;
  near: string[];
  from: number;
  keystones: string[];
  // the nearest first; 1: only the Oracle has it
  notables: Array<[id: number, name: string, oracle?: 1]>;
}

export const SEED_STAT = "local_unique_jewel_alternate_tree_seed";

interface Conqueror {
  name: string;
  jewel: string;
  // the number of the name in the trade site's id of the seed
  option: number;
  keystone: string;
  stats: string;
}

// The name on the jewel decides the keystone, the number everything else.
const CONQUERORS: Conqueror[] = [
  {
    name: "Vorana",
    jewel: "Heroic Tragedy",
    option: 21,
    keystone: "Black Scythe Training",
    stats:
      "Gain no inherent bonus from Strength\n1% increased Energy Shield per 2 Strength",
  },
  {
    name: "Medved",
    jewel: "Heroic Tragedy",
    option: 22,
    keystone: "Circular Teachings",
    stats:
      "Gain no inherent bonus from Dexterity\n1% increased Armour per 2 Dexterity",
  },
  {
    name: "Olroth",
    jewel: "Heroic Tragedy",
    option: 23,
    keystone: "Knightly Tenets",
    stats:
      "Gain no inherent bonus from Intelligence\n1% increased Evasion Rating per 2 Intelligence",
  },
  {
    name: "Amanamu",
    jewel: "Undying Hate",
    option: 24,
    keystone: "Sacrifice of Flesh",
    stats:
      "When taking damage from Hits, 20% of Life Loss is prevented, then 150% of Life Loss prevented this way is Lost over 4 seconds",
  },
  {
    name: "Kulemak",
    jewel: "Undying Hate",
    option: 25,
    keystone: "Sacrifice of Loyalty",
    stats:
      "You deal 1% more Damage per 2 total Power of your Undead Minions\nUndead Minions have 25% less maximum Life",
  },
  {
    name: "Kurgal",
    jewel: "Undying Hate",
    option: 26,
    keystone: "Sacrifice of Mind",
    stats:
      "Mana Recovery from Regeneration Overflows maximum Mana\n50% less Mana Regeneration Rate",
  },
  {
    name: "Tecrod",
    jewel: "Undying Hate",
    option: 27,
    keystone: "Sacrifice of Blood",
    stats:
      "Regenerate 1 Life per second per 16 Life spent in the past 4 seconds\n20% more Life Cost of Skills",
  },
  {
    name: "Ulaman",
    jewel: "Undying Hate",
    option: 28,
    keystone: "Sacrifice of Sight",
    stats:
      "Projectiles do one of the following at random: Fork an additional time, Chain an additional time, Chain from Terrain an additional time, Cannot collide with targets",
  },
];

export interface TimelessJewel {
  seed: number;
  conqueror: Conqueror;
}

/** The ref of the seed's stat is English in every language and ends with the name. */
export function conquerorOf(statRef: string): Conqueror | undefined {
  const name = statRef.slice(statRef.lastIndexOf(" ") + 1);
  return CONQUERORS.find((conqueror) => conqueror.name === name);
}

export function timelessJewelOf(item: ParsedItem): TimelessJewel | undefined {
  const line = item.statsByType.find(({ stat }) => stat.id === SEED_STAT);
  const conqueror = line && conquerorOf(line.stat.ref);
  const seed = line?.sources[0]?.contributes?.value;
  return conqueror && seed != null ? { seed, conqueror } : undefined;
}

/**
 * The trade ids of the seed under every name its jewel can have, from the id
 * under one. The own name is first: the first id stands for the row.
 */
export function anyConqueror(tradeId: string, statRef: string): string[] {
  const own = conquerorOf(statRef);
  if (!own) return [tradeId];
  const [base] = tradeId.split("|");
  const idOf = ({ option }: Conqueror) => `${base}|${option}`;
  const others = CONQUERORS.filter(
    (other) => other.jewel === own.jewel && other !== own,
  );
  return [own, ...others].map(idOf);
}

export interface ConqueredNotable {
  from: string;
  to: string;
  stats: string[];
  oracle: boolean;
  wanted: boolean;
}

export interface ConqueredSocket {
  id: number;
  name: string;
  near: string;
  keystones: string[];
  notables: ConqueredNotable[];
  // how many of the wanted words it answers
  hits: number;
  // a wanted word is the whole name of a notable on the tree here: the player
  // looks for the socket
  located: boolean;
}

/** Undefined for a number the jewel cannot have: a misread, or a newer game. */
export function conqueredSockets(
  data: TimelessData,
  { seed, conqueror }: TimelessJewel,
  wanted = "",
): ConqueredSocket[] | undefined {
  const pool = data.jewels.find(({ name }) => name === conqueror.jewel);
  if (!pool || !Number.isInteger(seed) || seed < pool.min || seed > pool.max) {
    return;
  }
  const words = wanted
    .toLowerCase()
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);

  return data.sockets.map((socket) => {
    const key = [seed, pool.type, pool.revision, socket.index, 0];
    const hidden = (new TinyMt(key).word() & 0xffff) ^ 0x8000;
    const met = new Set<string>();
    const notables = socket.notables.map(([id, from, oracle]) => {
      const [to, , stats] = replacement(pool, id, hidden);
      const text = [to, ...stats].join("\n").toLowerCase();
      const found = words.filter((word) => text.includes(word));
      for (const word of found) met.add(word);
      return {
        from,
        to,
        stats,
        oracle: oracle === 1,
        wanted: found.length > 0,
      };
    });
    return {
      id: socket.id,
      name: socket.notables[0][1],
      near: socket.near.join(" / "),
      keystones: socket.keystones,
      notables,
      hits: met.size,
      located: socket.notables.some(([, from]) =>
        words.includes(from.toLowerCase()),
      ),
    };
  });
}

/** The pinned sockets first, then those that answer most of the wanted words. */
export function orderSockets(
  sockets: ConqueredSocket[],
  pinned: number[],
  onlyWanted: boolean,
): ConqueredSocket[] {
  const isPinned = ({ id }: ConqueredSocket) => pinned.includes(id);
  return sockets
    .filter(
      (socket) =>
        !onlyWanted || socket.hits > 0 || socket.located || isPinned(socket),
    )
    .sort(
      (a, b) => Number(isPinned(b)) - Number(isPinned(a)) || b.hits - a.hits,
    );
}

// every notable of the table takes the place of the one before it with the
// chance its weight gives; the last one that did stays
function replacement(pool: TimelessPool, passiveId: number, hidden: number) {
  const random = new TinyMt([passiveId, hidden, 12345]);
  random.below(101);
  let total = 0;
  let chosen = pool.notables[0];
  for (const notable of pool.notables) {
    total += notable[1];
    if (random.below(total) < notable[1]) chosen = notable;
  }
  return chosen;
}

/** What a saved or hand-edited config holds of the pins and the words. */
export function validTimeless(sockets: unknown, wanted: unknown) {
  return {
    timelessSockets: Array.isArray(sockets)
      ? sockets.filter((id): id is number => typeof id === "number")
      : [],
    timelessWanted: typeof wanted === "string" ? wanted : "",
  };
}

// undefined until the first Timeless Jewel is checked
export const timelessData = shallowRef<TimelessData>();
let loading: Promise<void> | undefined;

export function loadTimeless(): Promise<void> {
  loading ??= fetchTimeless().catch((e) => {
    // the next jewel tries again
    loading = undefined;
    throw e;
  });
  return loading;
}

async function fetchTimeless(): Promise<void> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/timeless.json`);
  if (!response.ok) throw new Error(`timeless.json: ${response.status}`);
  timelessData.value = (await response.json()) as TimelessData;
}
