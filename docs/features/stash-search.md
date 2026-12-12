---
title: Stash Search
---

Save text to use for searching in the stash or vendors. You can also bind keybinds to these. While not affiliated, [poe2.re](https://poe2.re/waystone) is extremely useful for generating regexes for various things you want to search for (its source is now at [veiset/poe.re](https://github.com/veiset/poe.re)). Check out the [PoE Wiki](https://www.poewiki.net/wiki/Guide:Regex) for more information on PoE's version of Regex; that guide is written for Path of Exile 1, and its examples with sockets and links do not apply here.

Two stash search widgets come with the app: "Map rolling" and "Dump sorting". To open one, press the overlay key (`Shift + Space` by default) and click its name in the overlay menu. To add another, click the three dots in the overlay menu and choose "Stash search". You can have as many as you want.

![The three-dot menu of the overlay bar open, with Stash search circled in the Add widget list](/images/StashSearchAdd.png)

Clicking a button presses `Ctrl + F` in the game, pastes the text and presses `Enter`. The text goes through the clipboard, so it replaces what you had copied.

## Map Rolling

Map (waystone) rolling helps to find waystones with certain mods. It starts with these searches: `"Increased Pack Size"`, `"Additional Packs"`, `"Ignited Ground"` and `"Less Recovery Rate"`.

The third search was `"Burning Ground"` before game version 1.0, where the modifier is now "Area has patches of Ignited Ground". The app changes that search for you when it still has the text it shipped with. The pictures below were taken before the change.

![The Map rolling stash search widget with four search buttons, such as Burning Ground](/images/StashSearchMapRolling.png)

For example, clicking "Ignited Ground" pastes `"Ignited Ground"` into the search bar of the stash or vendor window. The game then highlights every waystone that has that mod.

![A stash tab with the maps that match the search Burning Ground highlighted, and the Map rolling widget beside it](/images/MapRollingBurning.png)

Here is what this looks like in settings for the widget.

![The Stash search settings for Map rolling: four searches, each with a Friendly name set to Not Set](/images/StashSearchRollingSettings.png)

## Dump Sorting

Dump sorting helps to highlight certain items, particularly useful when going through a dump tab after mapping. It starts with these searches: `Currency`, `"Martial Weapon"`, `Jewel`, `"Waystone Tier"`, `"Rarity: Normal"` and `Trials:`.

![The Dump sorting widget with six search buttons, from Currency to Trials](/images/DumpSortWidget.png)

Example of searching for currency in a dump tab: the game highlights every item that contains "currency" in its description.

![A stash tab with currency items highlighted by the Dump sorting search Currency](/images/DumpSortCurrency.png)

## Friendly names and hotkeys

No search has a hotkey or a friendly name at first. The two images below show a widget that a user changed: its searches have friendly names, and the last one has the hotkey `F2`.

When at least one search of a widget has a hotkey, the widget shows a "Keys" switch in its top right corner. The switch turns all hotkeys of that widget on or off. Each hotkey is shown next to its button while the switch is on. Pressing it runs the search without opening the overlay.

![The Map rolling widget with the Keys switch on and four buttons: Show bad, Hide bad, Good and Default F2](/images/RollingMain.png)

A friendly name is shown on the button in place of the search text. This helps when the text is a long regex.

![The Stash search settings for Map rolling with search text for Show bad, Hide bad, Good and Default, and the key F2 set for Default](/images/StashSearchSettings2.png)

## Settings

Hover the widget and click Edit. You can change the widget title, and for each search its text, friendly name and hotkey. Drag the handle on the left to reorder searches, click `x` to delete one, and click "Add" for a new one. The text field turns red above 250 characters, the longest search the game accepts.

Put words in quotes to match them together, separate alternatives with `|`, and separate two quoted parts with a space when both must match.
