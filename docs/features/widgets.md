---
title: Widgets
---

Widgets are shown in the overlay, which opens with the overlay key (`Shift + Space` by default). Hover a widget to see its buttons; with **Large controls** on (**Settings > General**, for a trackpad, a touch screen or a controller pointer) they stay shown without hovering. Not every widget has all four:

| Widget                                           | Hide | Edit | Move | Delete |
| ------------------------------------------------ | ---- | ---- | ---- | ------ |
| Stash search, Image strip, Notepad, Stopwatch    | yes  | yes  | yes  | yes    |
| Item search, XP tracker, Item data               | yes  | yes  | yes  | no     |
| Currency rates, Saved searches, Campaign rewards | yes  | no   | yes  | no     |
| Item info and Map check                          | yes  | yes  | no   | no     |
| The overlay menu itself                          | no   | yes  | yes  | no     |

Only the widgets you add yourself, and the ones the app starts with of those kinds, can be deleted. The app has one of each other widget, so those can only be hidden. Currency rates, Saved searches and Campaign rewards have nothing to set, so they have no `Edit`. The Price check and Settings windows have none of these buttons: they close with their own buttons or with `Esc`.

To add a widget, click the three dots in the overlay menu and choose Stopwatch, Stash search, Image strip or Notepad. The Counter is offered there too once its experimental option is on, and has all four buttons.

## Move

To move a widget, hover over it and click the `Move` button that appears.

![A paused stopwatch widget with its menu open and the cursor on Move](/images/StopwatchMove.png)

After doing so, click and drag the white box to move the widget, hitting `Move` again to exit the placement mode.

![A paused stopwatch widget with a move cursor over it](/images/stopwatchbox.png)

![The Map rolling widget with a move cursor in its top right corner](/images/otherMove.png)

## Edit

To edit a widget, hover over it then click the `Edit` button that appears. The Notepad, the Image strip and the overlay menu switch to edit mode in place: click `Edit` again when you are done. The others open their page in the settings: Stash search, Stopwatch, Item search and Item data their own page, the XP tracker the Leveling page, and Item info the Item info page.

![The menu of a widget with the cursor on Edit](/images/WidgetEdit.png)

## Hide

To hide a widget, hover over it then click the `Hide` button that appears.

![The Map rolling widget with its menu open and the cursor on Hide](/images/HideWidget.png)

The widget will then be hidden(minimized) and can be shown again by clicking the widget name in the main overlay window. A hidden stopwatch keeps counting, and its hotkeys keep working.

![The overlay menu bar with the Map rolling button circled, shown while the widget is hidden](/images/hiddenWidget.png)

## Delete

To delete a widget, hover over it then click & hold the `Delete` button that appears. This will remove the widget **AND remove any associated keybinds or settings**. The button must be held for one second, and a deleted widget cannot be brought back: a new widget of that kind starts empty.

![A paused stopwatch widget with its menu open and the cursor on the red Delete button](/images/StopwatchDelete.png)

## Counter

Experimental and unfinished. Turn on **Enable experimental features** and then **Counter widget (counting by hand only)** in **Settings > General**, then add it from the three dots in the overlay menu.

- **Works:** counting by hand. Press `Edit` and then **Add command** to add a counter with a name and a step. The plus and minus buttons of the widget change it by that step, and you can type a number.
- **Does not work yet:** the hotkey of a counter, automatic counting by zone or map, and the **Auto** switch. They are shown and saved, and do nothing.
- With two Counter widgets, `Edit` opens the settings of the first one.

Turning the option off hides the Counter and keeps its numbers.

## Image Strip (Cheat Sheets)

The Image Strip widget can be used to display an image in PoE2. This is most useful for quickly referencing a cheat sheet or other image. For best results, the image should be large and have a high resolution.

One Image Strip, "Cheat sheets", comes with the app and is opened from the overlay menu. To add another, open the overlay, click the three dots and choose `Image strip`.

A new Image Strip, including "Cheat sheets", starts with a Path of Exile 1 Syndicate cheat sheet. Remove it in edit mode and add your own images. Images you add are copied into the app's config folder.

![The three-dot menu of the overlay bar open, with Image strip circled in the Add widget list](/images/AddImageStrip.png)

![A new image strip widget titled Untitled, showing a colored cheat sheet grid, with the menu Hide, Edit, Move, Delete beside it](/images/ImageStripNew.png)

When hovering over an image in the Image Strip, the image will enlarge and display in the center of the screen.

When Editing the Image Strip, you can change the title(1), reposition the images(2), remove images(3), and add images(4).

![An image strip widget in edit mode, with numbers 1 to 4 marking the title field, the move handle, the remove button and the Choose File button](/images/EditImageStrip.png)

After adding another image, both will be displayed in the Image Strip. Here the hovered image, a PoE2 armour table, is enlarged.

![An image strip widget titled Some Title with two pictures side by side: a damage table and a colored grid](/images/SecondImageStripWidget.png)

![A game scene with an image strip widget and a large physical mitigation table shown over the game](/images/SecondImageStrip.png)

## Stopwatch

The stopwatch is a widget that can be placed anywhere on the screen. When the overlay is closed, the stopwatch stays on screen only while it runs, or while it is paused with at least one second on it. A stopwatch at zero is shown only in the overlay.

Hover the stopwatch to see its controls: play, pause, and reset (the circular arrow). You can also bind keys to "Start and Pause" and "Reset" in its settings.

To add the widget, open the overlay, click the three dots and choose `Stopwatch`.

![The three-dot menu of the overlay bar open, with Stopwatch circled in the Add widget list](/images/StopWatchAdd.png)

This will then show up in the overlay window.

![A stopwatch widget paused at 00:00:00](/images/StopwatchPaused0.png)

Start the stopwatch with the play button.

![A paused stopwatch with a play button and a reset button, the cursor on play](/images/StopwatchHover.png)

Pause it with the pause button.

![A running stopwatch with a pause button and a reset button, the cursor on pause](/images/StopwatchPause.png)

To bind the keys, hover the stopwatch and click `Edit`. Remember to hit `Save` after changing the keybinds. Both keys are unbound for a new stopwatch.

![The Stopwatch settings page with the hotkeys Start and Pause and Reset, both Not Set](/images/StopwatchSettings.png)

### Splits from the game log

Tick **Record splits from the game log** in the settings of a stopwatch (off by default) to time a campaign run. It needs **Allow reading of Client.txt file** in **Settings > General**. Start the stopwatch at the beginning of the run. Each time the log says that you entered a zone for the first time in this run, the stopwatch adds a split with the zone and its time. Hideouts are left out, and so are zones you enter while the stopwatch is paused. "Act 2" and the like stand before the first zone of each act; the app takes the act from the zone's id in the log.

The last five splits are shown under the time. Beside each is the difference to your best time for that zone: green when you are ahead, red when you are behind, nothing when the zone has no best time yet. Reset ends the run and removes its splits.

The best time of a zone is the shortest time the stopwatch showed when you entered it, whichever run that was. So a stopwatch started in the middle of the campaign saves times that a full run cannot beat: **Clear best times** in the settings of the stopwatch removes them all. Each stopwatch keeps its own best times, for up to 200 zones; after that the zone added first is dropped.

### Map session

Tick **Show the map session line** in the settings of a stopwatch (off by default) for a line under the time. It needs **Allow reading of Client.txt file** too, and shows, since the stopwatch was started or reset:

- **This map**: the time spent in the current map. In town or in your hideout it stands still at the time of the last map, and it goes on when you return to that map.
- **Maps**: the maps you have left, each counted once. The log does not say whether a map was completed, so one you gave up counts too, and the map you are in does not count yet.
- **Per hour**: those maps divided by the time on the stopwatch, time in town included. Pause the stopwatch for a break.
- **Deaths**: the lines "... has been slain." in the log, in the campaign too. They are recognized only in the English game, and the app does not check whose name is in the line.

A map is an area whose id in the log starts with "Map", such as `MapRiverside`. Areas with other ids do not count. The log holds no loot, so the line shows no value of it.

Neither the splits nor the map session works through GeForce NOW: the game writes `Client.txt` on the remote computer there.

## Currency rates

The currency rates widget shows what a Divine Orb and an Exalted Orb are worth, as three short rows: `1 : N` with the icon of each currency at its ends. They are 1 Divine Orb in Exalted Orbs, 1 Divine Orb in Chaos Orbs, and 1 Exalted Orb in Chaos Orbs. When an Exalted Orb is worth less than a Chaos Orb, the third row is written the other way round (1 Chaos Orb in Exalted Orbs), so the number is not 0. The numbers are rounded to whole numbers, as in the exchange rate in the title bar of the price check window. Under the rows are the league and the time the prices were last loaded, written as is usual in the app's language.

The numbers come from the price data the app already loads for the selected league. The widget adds no request: it shows what is there and updates when the price data does. Hiding or showing it does not change when the app loads prices. See [What the app reads](/reference/what-the-app-reads) for when that is.

If a rate is missing in the data, that row is left out. While the prices load the widget says "Loading prices…", and when the league has no price data it says "No price data". It does not show a spinner alone, and neither text is an error.

To show it, open the overlay and click the currency rates button (two arrows) in the overlay menu. It starts at the left edge of the screen, about halfway down. Use `Move` to place it elsewhere and `Hide` to put it away. It has no `Delete` button.

## Saved searches

Saved searches keep a trade search you want to check again later, for an item you are looking to buy, without finding the item again.

To save one, price check the item, set the filters, and click the star beside **Trade**. The star is filled while that search, with the same filters and league, is saved; a second click removes it. Only the normal trade search can be saved, not a bulk exchange. At most 30 searches are kept. When 30 are saved, the star says so and saves nothing until you remove one.

To show the widget, open the overlay and click the saved searches button (a star) in the overlay menu. Each row has the item name in its rarity colour, the searched stats in short form (hover for the whole line), and the league when it is not the selected one. Under them is the result of the last check: the typical asking price (as in the price check), or the cheapest listing that is not yours when there are too few sellers for a typical price, or "No listings match"; then how many listings matched and when you checked. After a second check the row also shows the price of the check before, for example "was 12 divine", or "Unchanged". A search saved beside its results starts with the price on screen.

- **Check price** sends one search and asks for its first 10 listings. Only for a result of 100,000 matches or more, which the trade site sorts only in part, it searches up to three more times under a price ceiling, as the [price check](/features/price-check) does, so both give the price of the same listings. When one of those searches cannot be made, the row shows the reason and keeps the last price. Nothing is checked by itself: no timer, no check when the app starts or the widget shows. A check waits for the trade site's limits like any other search, and a row says so when the limit is reached.
- **Trade** opens the search on the trade site.
- The cross removes the search.
- **Folder** puts the search under a heading of that name, up to 30 characters; type a new name or pick one in use, and empty the box to take it out. Searches without a folder come first.

The widget shows the searches of the league the app is set to. **All leagues** shows the others too, each with its league name.

**Copy all** copies every saved search, of all leagues, to the clipboard as text. To add searches from such a text, paste it into the box and click **Import**. Searches you already have are skipped, the limit of 30 still holds, and an import asks the trade site nothing.

A saved search can stop working: a league ends, the trade site changes a stat, or you change the app's language (a search by name keeps the name of the language it was saved in). The row then shows the trade site's error, and you can still remove it. An error on one row does not affect the others.

Saved searches are stored in `config.json` on this computer. They are not part of **Settings as text**: an export of the settings leaves them out and an import of the settings keeps the ones you have. See [What the app reads](/reference/what-the-app-reads).

## Campaign rewards

Campaign rewards lists the permanent bonuses your character gained, as the game writes them to `Client.txt`. It needs **Allow reading of Client.txt file** in General settings, so it does not work through GeForce NOW.

To show it, open the overlay and click the campaign rewards button (a scroll) in the overlay menu.

- The list starts empty and fills as the lines arrive: a line "... has received ..." and the lines for passive and weapon set passive skill points. Atlas skill points are left out. A reward is ticked when it arrives, and shows the date and time.
- The app has no list of all campaign rewards, so what you gained while the app was not running is not shown and cannot be added.
- You can untick and tick an entry.
- **Reset** clears the list, for a new character. It asks for a second click.
- The list does not know which character a reward belongs to.
- The lines are recognised as the English game writes them. With the game in another language the list stays empty.

In the one full campaign log of game version 1.0 that the project has, the game wrote the skill point lines and no "has received" line. Other bonuses may therefore be missing from the list on version 1.0.
