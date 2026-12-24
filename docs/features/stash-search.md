---
title: Stash Search
---

Save text to use for searching in the stash or vendors. You can also bind keybinds to these. While not affiliated, [poe2.re](https://poe2.re/waystone) is extremely useful for generating regexes for various things you want to search for (its source is now at [veiset/poe.re](https://github.com/veiset/poe.re)). Check out the [PoE Wiki](https://www.poewiki.net/wiki/Guide:Regex) for more information on PoE's version of Regex; that guide is written for Path of Exile 1, and its examples with sockets and links do not apply here.

Two stash search widgets come with the app: "Map rolling" and "Dump sorting". To open one, press the overlay key (`Shift + Space` by default) and click its name in the overlay menu. To add another, click the three dots in the overlay menu and choose "Stash search". You can have as many as you want.

![The three-dot menu of the overlay bar open, with Stash search circled in the Add widget list](/images/StashSearchAdd.png)

Clicking a button presses `Ctrl + F` in the game, pastes the text and presses `Enter`. The text goes through the clipboard, so it replaces what you had copied.

The two lists use the English words of the game, so they find items only in an English game client. In another language, replace the search texts with the game's words in that language.

## Map Rolling

Map (waystone) rolling helps to find waystones with certain mods. The widget has four columns, each under a heading:

- **Rewards**: Item Rarity, Pack Size, Monster Rarity, Monster Effectiveness, Waystone Drop Chance, rare monsters with more modifiers, tier 15 and 16, and waystones that are not corrupted.
- **Player hazards**: the curses (Temporal Chains, Enfeeble, Elemental Weakness), less recovery, less cooldown recovery, fewer flask charges, lower maximum resistances, the ground effects, and the newer ones such as Marked for Death.
- **Monster damage**: extra damage as chaos or as an element, more damage, penetration, critical hits, faster monsters, additional projectiles and the like.
- **Monster defences**: more life, resistances, armour or evasion, energy shield, and less effect of curses or critical hits.

![The Map rolling stash search widget with the columns Rewards, Player hazards, Monster damage and Monster defences](/images/StashSearchMapRolling.png)

For example, clicking "Ignited Ground" pastes `"Ignited Ground"` into the search bar of the stash or vendor window. The game then highlights every waystone that has that mod. Hover a button to see the text it searches for.

The picture below was taken with an older list, where the search was called "Burning Ground".

![A stash tab with the maps that match the search Burning Ground highlighted, and the Map rolling widget beside it](/images/MapRollingBurning.png)

Here is what this looks like in settings for the widget, again with the older list of four searches.

![The Stash search settings for Map rolling: four searches, each with a Friendly name set to Not Set](/images/StashSearchRollingSettings.png)

## Dump Sorting

Dump sorting helps to highlight certain items, particularly useful when going through a dump tab after mapping. It has three columns:

- **Kinds of item**: currency, waystones, tablets, jewels, rings, amulets and belts, trials, normal items, uniques, items with quality or with sockets, and corrupted items.
- **Defence and utility**: movement speed, Spirit, item rarity, life, mana, energy shield, resistances, attributes and the like.
- **Damage**: skill levels, attack and cast speed, critical hits, physical, spell and elemental attack damage, accuracy and leech.

![The Dump sorting widget with the columns Kinds of item, Defence and utility, and Damage](/images/DumpSortWidget.png)

Example of searching for currency in a dump tab: the game highlights every item that contains "currency" in its description.

![A stash tab with currency items highlighted by the Dump sorting search Currency](/images/DumpSortCurrency.png)

Before version 0.17.0-beta.6 the two widgets had four and six searches, some of which the game no longer shows on an item ("Increased Pack Size", "Additional Packs", "Waystone Tier"). A widget that still has exactly the list it came with gets the new list when you update. A list you changed is kept as it is.

## Friendly names and hotkeys

The searches the app comes with have friendly names and no hotkeys. The two images below show a widget that a user changed: its searches have friendly names, and the last one has the hotkey `F2`.

When at least one search of a widget has a hotkey, the widget shows a "Keys" switch in its top right corner. The switch turns all hotkeys of that widget on or off. Each hotkey is shown next to its button while the switch is on. Pressing it runs the search without opening the overlay.

![The Map rolling widget with the Keys switch on and four buttons: Show bad, Hide bad, Good and Default F2](/images/RollingMain.png)

A friendly name is shown on the button in place of the search text. This helps when the text is a long regex.

![The Stash search settings for Map rolling with search text for Show bad, Hide bad, Good and Default, and the key F2 set for Default](/images/StashSearchSettings2.png)

## Settings

Hover the widget and click Edit. You can change the widget title, and for each search its text, friendly name and hotkey. Drag the handle on the left to reorder searches, click `x` to delete one, and click "Add" for a new one. An entry with a friendly name and no search text is a heading: it starts a new column and cannot be clicked or given a hotkey. The counter beside each search text, such as "34 / 250", shows its length. Above 250 characters, the longest search the game accepts, the counter turns orange and the field red.

Put words in quotes to match them together, separate alternatives with `|`, and separate two quoted parts with a space when both must match. The price check can write such a text from the modifiers of an item: see [Additional Filters/Info](/features/price-check#additional-filters-info).
