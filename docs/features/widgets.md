---
title: Widgets
---

Widgets are shown in the overlay, which opens with the overlay key (`Shift + Space` by default). Hover a widget to see its buttons. Not every widget has all four:

| Widget | Hide | Edit | Move | Delete |
| --- | --- | --- | --- | --- |
| Stash search, Image strip, Notepad | yes | yes | yes | yes |
| Item search, XP tracker, Currency rates, Item data | yes | yes | yes | no |
| Stopwatch | no | yes | yes | yes |
| Item info and Map check | yes | yes | no | no |

The Price check window has none of these buttons.

To add a widget, click the three dots in the overlay menu and choose Stopwatch, Stash search, Image strip or Notepad.

## Move

To move a widget, hover over it and click the `Move` button that appears.

![A paused stopwatch widget with its menu open and the cursor on Move](/images/StopwatchMove.png)

After doing so, click and drag the white box to move the widget, hitting `Move` again to exit the placement mode.

![A paused stopwatch widget with a move cursor over it](/images/stopwatchbox.png)

![The Map rolling widget with a move cursor in its top right corner](/images/otherMove.png)

## Edit

To edit a widget, hover over it then click the `Edit` button that appears. Some widgets switch to edit mode in place; others open their page in the settings.

![The menu of a widget with the cursor on Edit](/images/WidgetEdit.png)

## Hide

To hide a widget, hover over it then click the `Hide` button that appears.

![The Map rolling widget with its menu open and the cursor on Hide](/images/HideWidget.png)

The widget will then be hidden(minimized) and can be shown again by clicking the widget name in the main overlay window.

![The overlay menu bar with the Map rolling button circled, shown while the widget is hidden](/images/hiddenWidget.png)

## Delete

To delete a widget, hover over it then click & hold the `Delete` button that appears. This will remove the widget **AND remove any associated keybinds or settings**.

![A paused stopwatch widget with its menu open and the cursor on the red Delete button](/images/StopwatchDelete.png)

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

## Currency rates

The currency rates widget shows what a Divine Orb and an Exalted Orb are worth, as three short rows: `1 : N` with the icon of each currency at its ends. They are 1 Divine Orb in Exalted Orbs, 1 Divine Orb in Chaos Orbs, and 1 Exalted Orb in Chaos Orbs. When an Exalted Orb is worth less than a Chaos Orb, the third row is written the other way round (1 Chaos Orb in Exalted Orbs), so the number is not 0. The numbers are rounded to whole numbers, as in the exchange rate in the title bar of the price check window. Under the rows are the league and the time the prices were last loaded, in your system's time format.

The numbers come from the price data the app already loads for the selected league. The widget adds no request: it shows what is there and updates when the price data does. Hiding or showing it does not change when the app loads prices. See [What the app reads](/reference/what-the-app-reads) for when that is.

If a rate is missing in the data, that row is left out. While the prices load the widget says "Loading prices…", and when the league has no price data it says "No price data". It does not show a spinner alone, and neither text is an error.

To show it, open the overlay and click the currency rates button (two arrows) in the overlay menu. It starts at the left edge of the screen, about halfway down. Use `Move` to place it elsewhere and `Hide` to put it away. It has no `Delete` button, and its name in the menu is "Currency rates".
