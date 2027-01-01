// Item texts as the game puts them on the clipboard (advanced description).
export const RARE_BOW = `Item Class: Bows
Rarity: Rare
Oblivion Strike
Rider Bow
--------
Physical Damage: 36-61
Elemental Damage: 27-36 (fire), 9-13 (cold), 5-82 (lightning)
Critical Hit Chance: 5.00%
Attacks per Second: 1.20
--------
Requires: Level 51, 103 (augmented) Dex
--------
Item Level: 80
--------
{ Prefix Modifier "Shocking" (Tier: 4) — Damage, Elemental, Lightning, Attack }
Adds 5(1-5) to 82(62-89) Lightning Damage
{ Prefix Modifier "Scorching" (Tier: 5) — Damage, Elemental, Fire, Attack }
Adds 27(20-30) to 36(31-46) Fire Damage
{ Prefix Modifier "Icy" (Tier: 8) — Damage, Elemental, Cold, Attack }
Adds 9(6-9) to 13(10-15) Cold Damage
{ Suffix Modifier "of Radiance" (Tier: 1) — Attack }
+57(41-60) to Accuracy Rating
15% increased Light Radius
`;

// With every row ticked its search counts 100 for the trade site, the most it
// accepts without a login: the app sends it as it is.
export const RARE_RING = `Item Class: Rings
Rarity: Rare
Rune Loop
Prismatic Ring
--------
Requires: Level 45
--------
Item Level: 79
--------
{ Implicit Modifier — Elemental, Fire, Cold, Lightning, Resistance }
+8(7-10)% to all Elemental Resistances
--------
{ Prefix Modifier "Vaporous" (Tier: 3) — Defences }
+143(124-151) to Evasion Rating
{ Suffix Modifier "of the Wrestler" (Tier: 7) — Attribute }
+12(9-12) to Strength
{ Suffix Modifier "of Warmth" (Tier: 3) — Mana }
8(8-12)% increased Mana Regeneration Rate
5% increased Light Radius
{ Suffix Modifier "of the Penguin" (Tier: 7) — Elemental, Cold, Resistance }
+15(11-15)% to Cold Resistance
`;

// A listed item of game version 1.0.1: its ranges are the ones in tiers.json.
export const RARE_GLOVES = `Item Class: Gloves
Rarity: Rare
Eagle Caress
Polished Bracers
--------
Evasion Rating: 291 (augmented)
--------
Requires: Level 80, 101 Dex
--------
Item Level: 81
--------
{ Prefix Modifier "Phantasm's" (Tier: 3) }
71(68-79)% increased Evasion Rating
{ Prefix Modifier "Arcing" (Tier: 4) }
Adds 1(1-2) to 34(33-40) Lightning damage to Attacks
{ Prefix Modifier "Amazon's" (Tier: 1) }
+481(451-550) to Accuracy Rating
{ Suffix Modifier "of the Jaguar" (Tier: 3) }
+29(28-30) to Dexterity
{ Suffix Modifier "of the Polar Bear" (Tier: 3) }
+35(31-35)% to Cold Resistance
{ Suffix Modifier "of Diversion" (Tier: 2) }
Gain Deflection Rating equal to 18(18-20)% of Evasion Rating
`;

// Made up from the texts of the game: the number of the published example of
// poe2-timeless-jewels, and one another calculator was read for.
export const HEROIC_TRAGEDY = `Item Class: Jewels
Rarity: Unique
Heroic Tragedy
Timeless Jewel
--------
Limited to: 1 Historic
Radius: Very Large
--------
Item Level: 82
--------
Remembrancing 6790 songworthy deeds by the line of Vorana
Passives in radius are Conquered by the Kalguur
--------
Historic
`;
export const UNDYING_HATE = `Item Class: Jewels
Rarity: Unique
Undying Hate
Timeless Jewel
--------
Limited to: 1 Historic
Radius: Very Large
--------
Item Level: 82
--------
Glorifying the defilement of 5000 souls in tribute to Kulemak
Passives in radius are Conquered by the Abyssals
Desecration makes this item unstable
--------
Historic
`;

// A waystone made up for the map check: the last modifier is the one the default config marks.
export const WAYSTONE = `Item Class: Waystones
Rarity: Rare
Desolate Route
Waystone (Tier 14)
--------
Revives Available: 2 (augmented)
Pack Size: +34% (augmented)
Rare Monsters: +28% (augmented)
Waystone Drop Chance: +75% (augmented)
--------
Item Level: 80
--------
{ Prefix Modifier "Painful" (Tier: 1) }
28(26-30)% increased Monster Damage
{ Suffix Modifier "of Splitting" (Tier: 2) }
Monsters fire 2 additional Projectiles
{ Suffix Modifier "of Exposure" (Tier: 1) }
-10(-12--9)% maximum Player Resistances
--------
Can be used in a Map Device, allowing you to enter a Map. Waystones can only be used once.
`;

// What the experimental OCR fallback hands over: every line read from the
// game window, tooltip and unrelated interface text alike, with misreads.
export const OCR_WINDOW_TEXT = `Clearfell Encampment
Inventory
OBLIVION STRIKE
RIDER BOW
Bow
Physical Damage: 36-61
‘itical Hit Chance: 5.00%
Attacks per Second: 1.20
Requires: Level 51, 103 Dex
Adds 5 to 82 Lightning Damage
Adds 27 to 36 Fire Damage
Adds 9 to 13 Cold Damage
+57 to Accuracy Rating
increased Light Radius
#Trade: WTS Greater Jeweller's Orb 5 ex
@From Someone: hi, still available?`;

export const GERMAN_ITEM = `Gegenstandsklasse: Bögen
Seltenheit: Selten
Oblivion Strike
Reiterbogen
--------
Gegenstandsstufe: 80
`;

export const MAGIC_MAUL = `Item Class: Two Hand Maces
Rarity: Magic
Crackling Temple Maul of the Brute
--------
Physical Damage: 35-72
Lightning Damage: 1-50 (lightning)
Critical Hit Chance: 5.00%
Attacks per Second: 1.20
--------
Requires: Level 28, 57 (augmented) Str
--------
Item Level: 32
--------
{ Prefix Modifier "Crackling" (Tier: 7) — Damage, Elemental, Lightning, Attack }
Adds 1(1-4) to 50(46-66) Lightning Damage
{ Suffix Modifier "of the Brute" (Tier: 8) — Attribute }
+8(5-8) to Strength
`;

export const ALCHEMY_STACK = `Item Class: Stackable Currency
Rarity: Currency
Orb of Alchemy
--------
Stack Size: 5/20
--------
Upgrades a Normal item to a Rare item with 4 modifiers
--------
Right click this item then left click a normal item to apply it.
`;

export const UNREVEALED_JEWEL = `Item Class: Jewels
Rarity: Unique
Heart of the Well
Diamond
--------
Limited to: 1
--------
Item Level: 73
--------
{ Prefix Modifier "Veiled" }
Desecrated Prefix
{ Prefix Modifier "Veiled" }
Desecrated Prefix
{ Suffix Modifier "Veiled" }
Desecrated Suffix
{ Suffix Modifier "Veiled" }
Desecrated Suffix
--------
Countless souls scream in agonising harmony,
forever sinking under the weight of the newly dead.
--------
Place into an allocated Jewel Socket on the Passive Skill Tree. Right click to remove from the Socket.
`;
