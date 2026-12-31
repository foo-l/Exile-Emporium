---
title: Item Info
---

Shows the item's name, a row of buttons for related sites and stash searches, and the DPS of weapons. Open it with the Item info hotkey: Settings → Hotkeys, row "Item info". It is unbound by default. On a waystone the same hotkey opens [Map Check](/features/map-check) instead.

The screenshots below are from an older version that had no `FilterBlade` button.

![The item name bar of a crown with the buttons Wiki, poedb, CoE and Find in Stash](/images/ItemInfo2.png)

For weapons, the physical, elemental and total DPS are shown.

![The item name bar of a crossbow with the four buttons, and below it Physical, Elemental and Total DPS](/images/ItemInfo.png)

## Buttons

There are up to six buttons:

1. **wiki** opens the item's page on [poe2wiki.net](https://www.poe2wiki.net), using the English name of the base type, or of the unique.
2. **poedb** opens [poe2db.tw](https://poe2db.tw) in the app language. For a unique it opens the unique's page. For other items it opens the modifier list of the item's class when poe2db has one, otherwise the base type's page.
3. **FilterBlade** opens [FilterBlade](https://filterblade.xyz) with the item text imported. FilterBlade opens your selected startup filter.
4. **CoE** opens [Craft of Exile](https://www.craftofexile.com) with the item text imported. It appears only for craftable items that are not corrupted, mirrored or sanctified. With **Use beta.craftofexile.com** (under experimental features in General settings) it opens the beta site.
5. **Find in Stash** searches the open stash for the item's base type, or for the unique's name.
6. **$** appears only when the item has a price note (its `Note:` line). It searches the open stash for that note, or for the note and the item name (see **Filter by** below).

The wiki, poedb, FilterBlade and CoE buttons also stand under a price check, unless **Show Item Check links** is off in **Settings > Price check**.

The stash searches type into the game's search box through the clipboard, so they replace what you had copied.

## Settings

In Settings → Item info, every action has its own hotkey. All of them are unbound by default. A hotkey copies the item under the cursor and runs the action without opening the widget.

- Open item on wiki
- Open item on PoEDB
- Open base item on Craft of Exile (shown only with English as the app language)
- Find in Stash
- Filter by: **Price Only** or **Price and Item** (the default). With "Price and Item", the name is added only when note and name together are shorter than 51 characters.
- Open item in FilterBlade.xyz (shown only with English as the app language)

![The Item info settings page with four hotkeys: open item on wiki, on PoEDB, on Craft of Exile, and Find in Stash](/images/ItemInfoSettings.png)
