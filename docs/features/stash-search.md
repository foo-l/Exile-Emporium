---
title: Stash Search
---

Save text to use for searching in the stash or vendors. You can also bind keybinds to these. While not affiliated, [poe2.re](https://poe2.re/waystone) is extremely useful for generating regexes for various things you want to search for. Check out the [PoE Wiki](https://www.poewiki.net/wiki/Guide:Regex) for more information on PoE's version of Regex.

Two stash search widgets come with the app: "Map rolling" and "Dump sorting". To open one, press the overlay key (`Shift + Space` by default) and click its name in the overlay menu. To add another, click the three dots in the overlay menu and choose "Stash search". You can have as many as you want.

![Add search](/images/StashSearchAdd.png)

Clicking a button presses `Ctrl + F` in the game, pastes the text and presses `Enter`. The text goes through the clipboard, so it replaces what you had copied.

## Map Rolling

Map (waystone) rolling helps to find waystones with certain mods. It starts with these searches: `"Increased Pack Size"`, `"Additional Packs"`, `"Burning Ground"` and `"Less Recovery Rate"`.

![Map rolling](/images/StashSearchMapRolling.png)

For example, clicking "Burning Ground" pastes `"Burning Ground"` into the search bar of the stash or vendor window. The game then highlights every waystone that has that mod.

![Stash Search burning ground](/images/MapRollingBurning.png)

Here is what this looks like in settings for the widget.

![Stash Search settings](/images/StashSearchRollingSettings.png)

## Dump Sorting

Dump sorting helps to highlight certain items, particularly useful when going through a dump tab after mapping. It starts with these searches: `Currency`, `"Martial Weapon"`, `Jewel`, `"Waystone Tier"`, `"Rarity: Normal"` and `Trials:`.

![Dump sorting](/images/DumpSortWidget.png)

Example of searching for currency in a dump tab: the game highlights every item that contains "currency" in its description.

![Dump search currency](/images/DumpSortCurrency.png)

## Friendly names and hotkeys

No search has a hotkey or a friendly name at first. The two images below show a widget that a user changed: its searches have friendly names, and the last one has the hotkey `F2`.

When at least one search of a widget has a hotkey, the widget shows a "Keys" switch in its top right corner. The switch turns all hotkeys of that widget on or off. Each hotkey is shown next to its button while the switch is on. Pressing it runs the search without opening the overlay.

![Stash search example hotkey](/images/RollingMain.png)

A friendly name is shown on the button in place of the search text. This helps when the text is a long regex.

![Stash search example settings](/images/StashSearchSettings2.png)

## Settings

Hover the widget and click Edit. You can change the widget title, and for each search its text, friendly name and hotkey. Drag the handle on the left to reorder searches, click `x` to delete one, and click "Add" for a new one. The text field turns red above 250 characters.
