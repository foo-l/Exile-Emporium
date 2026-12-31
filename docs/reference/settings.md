---
title: Settings
---

# Settings

Open Path of Exile 2, press the overlay key (`Shift + Space` by default) and click the button with the cog icon. The pages are listed below in the order of the settings window. Changes apply when you press **Save**; **Cancel** and the x in the title bar discard them, and "Unsaved changes" shows at the bottom while the window holds a change that is not saved. **Quit** at the bottom of the page list closes the app.

Some widgets have their own settings window: **edit** in a widget's menu opens it. Clicking the title of the price-check window opens the **Price check** page.

A hotkey field shows "Not Set" when it is empty. Press `Backspace` in a hotkey field to clear it. The key field beside the `Ctrl` and `Alt` buttons takes the key alone, whatever else you hold. `F12` cannot be a hotkey: the field says so until your next key press. A key that two actions share is shown in red; it still saves, but the app registers it for none of the actions that share it, except the overlay key, and the log says so.

## Hotkeys

- **Price check, Auto-hide Mode**: `Ctrl + D` by default. Opens the price check for the item under the cursor. The window closes when you move the mouse away, unless you hold the first key (`Ctrl` or `Alt`) while you move into it.
- **Price check, Open without auto-hide**: `Ctrl + Alt + D` by default. Opens the price check and keeps it open.
- **Price check with a controller button**: off by default, experimental, not tried with a controller. One button, or two held together, does what **Price check, Auto-hide Mode** does, while the game has the focus. The game receives the same press. See [Controller button](/features/price-check#controller-button).
- **Overlay**: `Shift + Space` by default, required. Switches between the game and the clickable overlay.
- **Map check / Item info**: one hotkey, unbound by default. Opens the item window: map modifiers for a map, item info for other items.
- **Grid for Delve Chart**: unbound by default. Shows a grid over the Delve chart, a Path of Exile 1 feature.
- **Stash tab scrolling**: "Ctrl + MouseWheel" (default) or "Disabled". With `Ctrl` held and the cursor outside the stash panel, the mouse wheel switches stash tabs: the app presses the left or right arrow key in the game.

## Chat

- **Key that opens chat in game**: `Enter` by default. Set it to the key the game uses to open chat; a single key without `Ctrl`, `Alt` or `Shift`.
- **Commands**: each command has its text, a **press Enter** switch that sends it, and a hotkey. **Remove** deletes it; **Add command** adds one. The defaults are `/hideout` on `F5`, `/exit` on `F9`, and `@last ty`, `/invite @last`, `/tradewith @last` and `/hideout @last` without hotkeys. See [Chat commands](/features/chat-commands).

## General

The page has five headings.

### Interface

- **Language**: the interface language, and the language the app expects in copied item text. Set it to the game's language. English, Russian, Traditional Chinese, Korean, Japanese, German, Spanish, Brazilian Portuguese, French or Thai.
- **Preferred trade site** (only for languages other than English): the trade site of your language, or `www.pathofexile.com`.
- **Realm** (only for Traditional Chinese): the international trade site or the Garena one (`pathofexile.tw`).
- **Font size**: the overlay's text size in pixels, 16 by default, 10 to 30. A value outside that range is brought back into it.
- **Large controls**: off by default. Makes buttons, boxes, fields and list rows bigger. The buttons that show only under the pointer (those of a widget and of the stopwatch) stay shown, and the menus that open on hover open and close by a click. In the price check the second line of a stat row (its quick values and its rule pin) shows when you click or tap the row. In the widget menu the icon buttons also show their names, and the row of buttons wraps when it is wider than the window.

### Item reading

- **Item copy mode**: "Plain (Ctrl + C)" (default) or "Advanced descriptions (Ctrl + show-mods key + C)". The keys the app presses to make the game copy an item. Only advanced descriptions carry the tiers, prefixes, suffixes and roll ranges that the price check shows; from a plain copy it can only estimate some tiers.
- **Clipboard read delay**: 150 ms by default, 50 to 1000 ms. How long the app waits after the copy keys before it reads the clipboard once.
- **Experimental screen OCR fallback**: off by default. After a failed copy, the next press of the price-check hotkey reads the item from the screen. It also turns on the Item search widget's Skill Gem OCR key, which the app does not register while this is off. See the [OCR guide](/features/ocr).
- **OCR language** (only with the OCR fallback on): "Same as app language" (default) or one of the ten languages.

### Game files

- **PoE log file**: the path of the game's `Client.txt`. Empty means the app looks in the usual places.
- **Allow reading of Client.txt file**: off by default. Lets the app read the game's log for zone changes and level-ups. The XP tracker needs it: turning this on adds the XP tracker to the widget menu, turning it off hides the widget and removes it from the menu.
- **PoE config file**: the path of the game's `poe2_production_Config.ini`. Empty means the app looks in the usual places. See [no stats](/troubleshooting/no-stats).
- **Loot filter file**: the full path of your loot filter, a file that ends in `.filter`. Empty (the default) means off. With it, a price check says which rule of the filter shows or hides the item. See [Loot filter rule](/features/price-check#loot-filter-rule).

### Overlay window

- **Background when the Overlay is clickable**: a CSS colour, or **Transparent**.
- **Clicking on the background focuses the game** (only when the background is not transparent): on by default.
- **Show a notification when the Overlay detects a PoE window**: on by default.
- **Always fully close the overlay instead of hiding it**: off by default.
- **Fully hide overlay when it loses focus instead of making it transparent.**: off by default. The hint says it may help performance on some systems but can cause flickering.
- **PoE window title** (restart required): empty by default, which means the app detects a running Path of Exile 1, Path of Exile 2 or GeForce NOW window. Enter a title to choose the window yourself. Items are always read and priced as Path of Exile 2.
- **The game window is a console stream (PS5, Xbox)**: off by default. For a console's picture in a window on this computer. Every press of the price-check hotkey then reads the screen (with **Experimental screen OCR fallback** on), and the app sends no keys to the window, so chat commands, the stash search and the other item hotkeys do nothing. Needs the window's title in **PoE window title**. See [PlayStation 5 and Xbox](/guide/consoles).
- **Enable experimental features**: off by default. Shows three more switches:
  - **Item Data Collection**: adds the Library widget, which records items to a file, to the widget menu. See [Item Data](/features/item-data).
  - **Use beta.craftofexile.com**: the Craft of Exile hotkey opens the beta site.
  - **Counter widget (counting by hand only)**: offers the Counter in the widget menu. See [Counter](/features/widgets#counter).

### Settings as text

Moves your settings to another computer, or keeps a copy of them. The box holds text; **Export**, **Copy** and **Import** are the buttons under it.

- **Export** writes the settings shown in this window into the box and selects the text.
- **Copy** puts the box on the clipboard and shows a check mark on the button.
- **Import** reads the box. Paste the text into the box yourself: the app never reads the clipboard for this. The settings of the text replace those in this window, and the window shows "Unsaved changes". Nothing is saved, and nothing is sent to the game or to the app's main part, until you press **Save**. **Cancel** or closing the window drops the import.
- The text goes through the same upgrade as `config.json`, so text from an older version works. Text from a newer version is refused, and so is text that is not valid settings text or longer than 1,000,000 characters. A refused import says why and changes nothing.
- These are never exported and never imported: the PoE log file, PoE config file and loot filter file paths, the account name, the PoE window title, **The game window is a console stream**, **Record all key presses**, **Experimental screen OCR fallback**, **Allow reading of Client.txt file**, the price-check history and its switch, and the Library's **Output Folder**. After an import they keep the values you have now, so text from another person cannot turn on reading of the screen or of the log, or point the app at other files.
- Pictures of an Image strip widget are files in the config folder, and only their names are in the text. On another computer they show as broken until you add the pictures there. An entry that is a web address or a path instead of a file name is left out of an import. The built-in browser state of the price check is not imported either. Text whose **Background when the Overlay is clickable** is not a plain colour is refused.
- Hotkeys, chat commands and stash search entries come from the text and act in the game when their key is pressed. Check them before you press **Save**.

## Price check

- **League**: the leagues the trade site lists, with **Refresh**. **or Private League**: type a private league name here; see [Private leagues](/troubleshooting/private-leagues).
- **Account name**: your trade site account name. Your own listings are marked "You".
- **Show seller**: "No" (default), "Account name" or "Last character name". Your own listings are marked even when this is "No".
- **Fill stat values**: ±10 % by default, 0 to 50 %, or **Exact value**. How far the search values may differ from the item's values. Stats that add skill levels always use the exact value. **Forget remembered stat values** shows how many stats have a remembered choice and clears them.
- **Primary base currency**: the currency prices are converted to. The choices come from the price data.
- **Always select "Stock" filter**: off by default.
- **Show Currency Exchange volume per hour**: "None", "Currency / Hour", "Items / Hour" or "Both" (default).
- **Show memorized cursor position**: on by default. Marks the spot where you pressed the hotkey.
- **Keep the item text of the last 5 price checks**: off by default. The overlay's widget menu lists the last five items you copied or pasted for a price check; click one to check it again. Items read from the screen are not kept. The texts are saved in `config.json`. Turning it off and saving deletes them.
- **Show item when hovering over price**: "off", "SHIFT + hover" (default) or "hover". Shows the listed item when the cursor is over a result.
- **Default all filters to enabled**: on by default. A price check starts with every modifier of the item ticked; the summed rows (such as the total elemental resistance) start unticked. An item with more rows than the trade site accepts without a login starts with a few of them unticked, and a line under the stats says how many: see [Query is too complex](/troubleshooting/complex-query#what-the-app-does-by-itself). Turn it off to start with none ticked.
- **Rules for the stats that start ticked**: shown once you have made a rule on a stat row of the price check. Lists each rule, with a button to delete it, and **Delete all**. See [Rules for Ticked Stats](/features/price-check#rules-for-ticked-stats).
- **Default to "Base item" filter for magic items**: off by default.
- **Always show tier**: on by default. Shows the tier of every modifier in the price check; off, only tiers 1 and 2. See [Tags](/features/price-check#tags).
- **Search by default with the following settings**: the default listing type and currency filters for searches.
- **Enable builtin browser**: off by default. Opens trade site pages inside the overlay, where you can sign in. Turning it on shows a warning about your trade site session (POESESSID).
  - **Use bulk exchange API (requires login)**, shown with the option above on: off by default. Lists the bulk listings of a currency or another stackable item; you must be signed in to the trade site in the built-in browser. See [Bulk Listings](/features/price-check#bulk-listings).
- **Show indication on collapsed listings**: off by default. The app groups a seller's repeated listings itself and shows how many there are (× N), instead of letting the trade site collapse them.
- **Perform an auto search, when pressing**: one switch for each price-check hotkey, both on by default. Searches the trade site as soon as the window opens.
- **Extra time to prevent spurious Rate limiting**: 2 seconds by default, 0.5 to 10. Added to the trade site's rate-limit windows.
- **Advanced settings**, **Saved Augments, X to remove**: the augment sets the item editor saved for item types. Click the X to remove one.

## Map check

- **Search** box and **Only selected**: filter the list of map modifiers.
- **Show icon for new mods**: off by default.
- The list: mark each modifier as a warning (orange), dangerous (red) or good (green). The marks belong to the profile (I, II or III) selected in the map check window.

## Item info

All unbound by default. Each hotkey copies the item under the cursor, like the price check, then:

- **Open item on wiki**: opens the item on poe2wiki.net in your browser.
- **Open item on PoEDB**: opens the item on poe2db.tw in your browser.
- **Open base item on Craft of Exile** (only with English): opens Craft of Exile in your browser, with the item text in the address.
- **Find in Stash**: types the item's base type, in quotes, into the game's stash search. For an identified unique item it types the unique's name.
- **Filter by**: types the item's price note, in quotes, into the stash search: "Price Only" or "Price and Item" (default). "Price and Item" adds the base type or unique name as above when the note and the name together are under 51 characters. Does nothing for an item without a note.
- **Open item in FilterBlade.xyz** (only with English): opens FilterBlade in your browser with the item text in the address. FilterBlade shows your selected startup filter.

## Leveling

- **PoE log file** and **Allow reading of Client.txt file**: the same settings as in **General**. The leveling widgets need them.
- **Show experience gain percentage**: on by default. The XP tracker shows the experience multiplier. See [XP Tracker](/features/xp-tracker).

## Help

- **How often to show tips when price checking**: "Always", "Often", "Normal" (default), "Rarely", "Very Rarely" or "Never".
- **Cycle Through All Tips**: browse every tip.

## Debug

- **Record all key presses**: off by default. Writes the name of every key you press to the log, in any program, while it is on. Turn it off when you are done.
- **Copy log**: copies the log to the clipboard and shows a check mark on the button. It is off while the log is empty. The log says why a hotkey was not registered: it is used twice, the game reserves it, or another program has it.
- The log itself. It is kept in memory only and starts empty each time the app starts.

## About

- The app version, with links to the release notes and to report a bug on GitHub.
- The update status, with **Check now**, **Open the Downloads page** or **Install now**, depending on the state.
- Links to the r/pathofexile2 subreddit and the Path of Exile Discord.

## Widget settings

Open these with **edit** in the widget's menu.

- **Stash search**: the widget title, and a list of entries. Each entry has a search text or regex (the field turns red above 250 characters), a friendly name and a hotkey. Drag entries to reorder them. An entry with a name and no search text is a heading that starts a new column. In the widget itself, the **Keys** switch turns that widget's hotkeys on or off; it appears only when an entry has a hotkey. See [Stash search](/features/stash-search).
- **Stopwatch**: **Start and Pause** and **Reset** hotkeys, unbound by default. **Record splits from the game log**, off by default, shows the time of each new zone; it needs **Allow reading of Client.txt file** in **General**. **Clear best times** removes the times the splits are compared with. **Show the map session line**, off by default, shows the time in the current map, the maps, maps per hour and deaths; it needs the same setting. See [Widgets](/features/widgets#splits-from-the-game-log).
- **Item search**: **Perform an OCR for a Skill Gem**, unbound by default. Each press captures the game window and looks for Heist skill gem names, a Path of Exile 1 feature. The key works only while **Experimental screen OCR fallback** is on in **General**; while it is off, the app does not register the key, and this settings window shows a note saying so.
- **Library** (needs **Item Data Collection**): **Log item to csv** hotkey, **Output Folder** (empty means `csv-data` in the config folder), and which modifiers to keep: explicit, implicit, enchant and augment.

Some widgets are edited in place instead:

- **Image strip**: add images from files with **Choose File**.
- **Notepad**: **Width**.
- The widget menu: **Show button for active widgets**. Without it, the menu has buttons only for hidden widgets.
