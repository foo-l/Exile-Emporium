import { deflateSync } from "node:zlib";

/** A build code as Path of Building writes it: zlib, then base64 with "-" and "_". */
export const pobCode = (xml: string) =>
  deflateSync(xml).toString("base64").replaceAll("+", "-").replaceAll("/", "_");

// Made by hand after the source of Path of Building (ItemsTab.lua, Item.lua),
// not exported by the program.
export const POB_BUILD = `<?xml version="1.0" encoding="UTF-8"?>
<PathOfBuilding2>
	<Build className="Ranger" level="80"/>
	<Items activeItemSet="2" showStatDifferences="true" weaponSet="1">
		<Item id="1">
			Rarity: RARE
Oblivion Strike
Rider Bow
Unique ID: 40f9711d5bd7ad2bcbddaf71c705607aef0eecd3dcadaafec6c0192f79b82863
Crafted: true
Prefix: {range:0.5}LocalAddedLightningDamage1
Suffix: None
Item Level: 80
Quality: 20
Sockets: S S
Rune: Iron Rune
Rune: None
LevelReq: 51
Implicits: 1
{enchant}{rune}16% increased Physical Damage
{tags:elemental,lightning,attack}{range:0.5}Adds (1-5) to (62-89) Lightning Damage
{tags:attack}{range:0.842105}+(41-60) to Accuracy Rating
			<ModRange id="2" range="0.5"/>
		</Item>
		<Item id="2">
			Rarity: UNIQUE
Goldrim
Felt Cap
Evasion: 45
Variant: Old
Variant: Current
Selected Variant: 2
Quality: 20
LevelReq: 0
Implicits: 0
{variant:1}{range:0.5}+(10-20)% to all Elemental Resistances
{variant:2}{range:0.5}+(30-40)% to all Elemental Resistances
Corrupted
		</Item>
		<Item id="3">
			Rarity: RARE
Dragon&apos;s Coil
Amethyst Ring
Item Level: 75
LevelReq: 20
Implicits: 1
{tags:chaos}{range:0.5}+(7-13)% to Chaos Resistance
{fractured}{tags:life}+50 to maximum Life
		</Item>
		<Item id="4">
			Rarity: RARE
Other Song
Rider Bow
Implicits: 0
+10 to Accuracy Rating
		</Item>
		<Item id="5">
			Rarity: RARE
Lost Shell
No Such Plate
Implicits: 0
+10 to maximum Life
		</Item>
		<ItemSet id="1" title="Old" weaponSet="1">
			<Slot itemId="4" itemPbURL="" name="Weapon 1"/>
		</ItemSet>
		<ItemSet id="2" title="Default" weaponSet="1">
			<Slot itemId="1" itemPbURL="" name="Weapon 1"/>
			<Slot itemId="0" itemPbURL="" name="Weapon 2"/>
			<Slot itemId="4" itemPbURL="" name="Weapon 1 Swap"/>
			<Slot itemId="2" itemPbURL="" name="Helmet" note="a &gt; b"/>
			<Slot itemId="5" itemPbURL="" name="Body Armour"/>
			<Slot itemId="3" itemPbURL="" name="Ring 1"/>
			<Slot itemId="0" itemPbURL="" name="Ring 2"/>
			<Slot itemId="0" itemPbURL="" name="Flask 1"/>
			<RuneSlot runeName="None" slotName="Helmet Rune #1"/>
		</ItemSet>
	</Items>
</PathOfBuilding2>
`;
