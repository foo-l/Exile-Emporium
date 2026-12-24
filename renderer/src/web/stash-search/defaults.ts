import type { StashSearchWidget } from "./widget.js";

type Entry = StashSearchWidget["entries"][number];

/** The longest text the game's search box accepts, as docs/features/stash-search.md says. */
export const STASH_SEARCH_LIMIT = 250;

/** A heading, then the searches under it as [name, text for the game's search]. */
type Column = [heading: string, ...searches: Array<[string, string]>];

function entries(columns: Column[]): Entry[] {
  return columns
    .flatMap(([heading, ...searches]) => [[heading, ""], ...searches])
    .map(([name, text], index) => ({
      id: index + 1,
      name,
      text,
      hotkey: null,
    }));
}

// The texts are the words of the game, checked against the game data by
// specs/web/stash-search-defaults.test.ts. Which modifiers roll on waystones:
// poe2db.tw/us/Waystones and the waystone list of poe2.re (2026-12-18).
export const MAP_ROLLING = (): Entry[] =>
  entries([
    [
      "Rewards",
      ["Item Rarity", '"Item Rarity"'],
      ["Pack Size", '"Pack Size"'],
      ["Monster Rarity", '"Monster Rarity"'],
      ["Monster Effectiveness", '"Monster Effectiveness"'],
      ["Waystone Drop Chance", '"Waystone Drop Chance"'],
      ["Rares with more modifiers", '"additional Modifiers"'],
      ["Tier 15 and 16", '"Tier 1[56]\\)"'],
      ["Not corrupted", "!Corrupted"],
    ],
    [
      "Player hazards",
      ["Temporal Chains", '"Temporal Chains"'],
      ["Enfeeble", '"Enfeeble"'],
      ["Elemental Weakness", '"Elemental Weakness"'],
      ["Less recovery", '"less Recovery Rate"'],
      ["Less cooldown recovery", '"less Cooldown Recovery Rate"'],
      ["Fewer flask charges", '"reduced Flask Charges"'],
      ["Lower maximum resistances", '"maximum Player Resistances"'],
      ["Ignited Ground", '"Ignited Ground"'],
      ["Chilled Ground", '"Chilled Ground"'],
      ["Shocked Ground", '"Shocked Ground"'],
      ["Mana Siphoning Ground", '"Mana Siphoning Ground"'],
      ["Periods of no damage", '"deal no damage"'],
      ["Marked for Death", '"Marked for Death"'],
    ],
    [
      "Monster damage",
      ["Extra chaos damage", '"Extra Chaos"'],
      ["Extra elemental damage", '"Extra Fire|Extra Cold|Extra Lightning"'],
      ["More damage", '"increased Monster Damage"'],
      ["Penetration", '"Penetrates"'],
      ["Critical hits", '"Critical Hit Chance"'],
      ["Faster monsters", '"Attack, Cast and Movement Speed"'],
      ["Additional projectiles", '"additional Projectiles"'],
      ["Larger areas", '"increased Area of Effect"'],
      ["Poison and bleeding", '"Poison on Hit|Bleeding on Hit"'],
      ["Armour break", '"Break Armour"'],
      ["Stun buildup", '"Stun Buildup"'],
      ["Ailment application", '"Elemental Ailment Application"'],
      ["Grasping Vines", '"Grasping Vines"'],
    ],
    [
      "Monster defences",
      ["More life", '"more Monster Life"'],
      ["Elemental resistances", '"Monster Elemental Resistances"'],
      ["Armoured or evasive", '"Armoured|Evasive"'],
      ["Energy shield", '"Extra maximum Energy Shield"'],
      ["Less curse effect", '"less effect of Curses"'],
      ["Resist critical hits", '"reduced Extra Damage from Critical Hits"'],
      ["Stun and ailment threshold", '"Ailment Threshold|Stun Threshold"'],
    ],
  ]);

export const DUMP_SORTING = (): Entry[] =>
  entries([
    [
      "Kinds of item",
      ["Currency", "Currency"],
      ["Waystones", "Waystone"],
      ["Tablets", "Tablet"],
      ["Jewels", "Jewel"],
      ["Rings, amulets and belts", '"Class: (Rings|Amulets|Belts)"'],
      ["Trials", "Trials:"],
      ["Normal items", '"Rarity: Normal"'],
      ["Uniques", '"Rarity: Unique"'],
      ["With quality", '"Quality: \\+"'],
      ["With sockets", '"Sockets: S"'],
      ["Corrupted", "Corrupted"],
    ],
    [
      "Defence and utility",
      ["Movement speed", '"increased Movement Speed"'],
      ["Spirit", "Spirit"],
      ["Item rarity", '"Rarity of Items found"'],
      ["Maximum life", '"to maximum Life"'],
      ["Maximum mana", '"to maximum Mana"'],
      ["Energy shield", '"maximum Energy Shield"'],
      ["Resistances", "Resistance"],
      ["Chaos resistance", '"Chaos Resistance"'],
      ["All attributes", '"to all Attributes"'],
      ["Mana regeneration", '"Mana Regeneration Rate"'],
      ["Charm slots", '"Charm Slot"'],
    ],
    [
      "Damage",
      ["Skill levels", '"to Level of all"'],
      ["Attack speed", '"increased Attack Speed"'],
      ["Cast speed", '"increased Cast Speed"'],
      ["Critical hit chance", '"Critical Hit Chance"'],
      ["Critical damage", '"Critical Damage Bonus"'],
      ["Physical damage", '"increased Physical Damage"'],
      ["Spell damage", '"increased Spell Damage"'],
      ["Elemental attack damage", '"Elemental Damage with Attacks"'],
      ["Accuracy", '"to Accuracy Rating"'],
      ["Leech", "Leeches"],
    ],
  ]);

/** The widgets the app starts with, and what each held before (for the upgrade of a saved config). */
export const SHIPPED_SEARCHES = [
  {
    title: "Map rolling",
    entries: MAP_ROLLING,
    anchor: { x: 35, y: 6 },
    before: {
      anchor: { x: 35, y: 46 },
      texts: [
        '"Increased Pack Size"',
        '"Additional Packs"',
        '"Ignited Ground"',
        '"Less Recovery Rate"',
      ],
    },
  },
  {
    title: "Dump sorting",
    entries: DUMP_SORTING,
    anchor: { x: 35, y: 56 },
    before: {
      anchor: { x: 55, y: 46 },
      texts: [
        "Currency",
        '"Martial Weapon"',
        "Jewel",
        '"Waystone Tier"',
        '"Rarity: Normal"',
        "Trials:",
      ],
    },
  },
];

/** The entries in columns: an entry without a search text is a heading and starts one. */
export function columnsOf(list: Entry[]): Entry[][] {
  const columns: Entry[][] = [];
  for (const entry of list) {
    if (!entry.text.trim() || !columns.length) columns.push([]);
    columns.at(-1)!.push(entry);
  }
  return columns;
}
