---
title: Common issues
---

# Common issues

Find the message you see, then read its cause and fix. Messages are quoted as the app shows them in English.

Many problems leave a line in the app's log. Open the overlay (`Shift + Space` by default), click the cog button, and open **Debug**. **Copy log** copies the whole log. The log is kept in memory only: it starts empty each time the app starts, so copy it before you quit.

Problems with their own page:

- [Nothing happens when I try to price check](/troubleshooting/nothing-happens)
- [There are no stats to select from when price checking](/troubleshooting/no-stats)
- [Settings reset every time the app starts](/troubleshooting/invalid-config)
- [Failed to load leagues](/troubleshooting/leagues)
- [Query is too complex](/troubleshooting/complex-query)
- [Private leagues](/troubleshooting/private-leagues)
- [FAQ](/troubleshooting/faq)

On this page:

- [Unknown Item](#unknown-item)
- [This text could not be read as an item](#this-text-could-not-be-read-as-an-item)
- [The game and the app use different languages](#the-game-and-the-app-use-different-languages)
- [Not recognized modifier](#not-recognized-modifier)
- [No new data found](#no-new-data-found)
- [No item text was copied](#no-item-text-was-copied)
- [GeForce NOW may not copy item text to this computer](#geforce-now-may-not-copy-item-text-to-this-computer)
- [Messages from the experimental OCR fallback](#messages-from-the-experimental-ocr-fallback)
- [Error while checking for updates](#error-while-checking-for-updates)
- [Accessibility permission required (macOS)](#accessibility-permission-required-macos)
- [PoE2 window - No access (Windows)](#poe2-window-no-access-windows)
- [Messages only in the log](#messages-only-in-the-log)
- [Linux: reports on the upstream projects](#linux-reports-on-the-upstream-projects)
- [The trade site sent a web page instead of data](#the-trade-site-sent-a-web-page-instead-of-data)
- [The trade site asks for a login](#the-trade-site-asks-for-a-login)
- [The trade site answered with status N](#the-trade-site-answered-with-status-n)
- [The trade site refused the search because of too many requests](#the-trade-site-refused-the-search-because-of-too-many-requests)
- [Exile Emporium could not start](#exile-emporium-could-not-start)
- [Trade site request failed: Unexpected token ... is not valid JSON](#trade-site-request-failed-unexpected-token-is-not-valid-json)

## Unknown Item

> **Unknown Item**\
> If this Item was introduced in this League, it will likely be supported in the next app update.

**Cause:** the item's base type, or a unique item's name, is neither in the item data bundled with the app nor in the trade site's item list the app has downloaded. Non-unique Heist contracts and Sentinels, which are Path of Exile 1 items, also show this message.

**Fix:** press **Update item data** in the message box. The app downloads the trade site's lists of items and stats. If it shows "Found N items and N stats", press **Retry Item**. If the item is still unknown, it needs an app update; report it on [GitHub](https://github.com/foo-l/Exile-Emporium/issues) with the item text the app shows below the message.

## This text could not be read as an item

> **This text could not be read as an item**\
> Press the item hotkey again while the pointer is over an item. If it keeps failing, report it on GitHub.

**Cause:** the copied text does not have the layout the app expects: its first line is not "Item Class:" in the app's language and the language could not be recognized, the name line is missing, or the parser failed.

**Fix:** press the item hotkey again with the pointer over the item. If it fails again, report it on [GitHub](https://github.com/foo-l/Exile-Emporium/issues). Include the item text the app shows below the message, the game language and the app version from **About**.

## The game and the app use different languages

> **The game and the app use different languages**\
> The game is in (game language), the app in (app language). Choose the same language in Settings > General.

**Cause:** the game copies item text in its own language, and the app reads item text only in the language chosen in its settings.

**Fix:** press **Settings** in the message box, which opens **General**, and set **Language** to the game's language, or change the game's language. The app supports English, Russian, Traditional Chinese, Korean, Japanese, German, Spanish, Brazilian Portuguese, French and Thai.

## Not recognized modifier

A modifier line in the price check has an orange warning sign and the text "Not recognized modifier".

**Cause:** the app's stat data has no match for that line, usually because the modifier is new or its wording changed. The line is not used in the search.

**Fix:** press **Update item data**, which the app shows once with the list of unrecognized lines, then check the item again. If the line stays unknown, report it on [GitHub](https://github.com/foo-l/Exile-Emporium/issues) with the item text.

## No new data found

**Update item data** shows "No new data found".

**Cause:** the trade site's lists had nothing the app did not already have. The item or modifier needs an app update.

When the download itself fails, the app shows "Loading fallback data failed, try again later" instead. Check that the trade site opens in your browser, then try again later.

## No item text was copied

> No item text was copied. Point at an item and press again. If it keeps failing, turn on "Experimental screen OCR fallback" in Settings > General, then press the same hotkey again.

On macOS the message adds "macOS may ask you to allow Screen Recording." On Linux it adds "Linux capture depends on your desktop session and may need screen-capture permission." The message has a **Settings** button that opens the General page. The button only opens the settings; it does not turn OCR on.

**Cause:** the price-check hotkey sent the copy keys, but the clipboard held no item text when the app read it. The log has a line `No item text found ... after the copy keys`.

**Fix:** follow [Nothing happens when I try to price check](/troubleshooting/nothing-happens). Turning on the [OCR fallback](/features/ocr) is optional. It is experimental and off by default.

## GeForce NOW may not copy item text to this computer

> GeForce NOW may not copy item text to this computer. Turn on "Experimental screen OCR fallback" in Settings > General, then press the same hotkey again.

**Cause:** the copy failed and the app thinks you play through GeForce NOW. It decides this from window titles, for example a title that contains "GeForce NOW". Another window with such a title also triggers this message.

**Fix:** if you do not use GeForce NOW, follow [Nothing happens when I try to price check](/troubleshooting/nothing-happens). If you do, the app has two other ways to read items: the [OCR fallback](/features/ocr), or typing the item text into the **Paste the item text here** box (it names Ctrl + V, or Cmd + V on macOS) in the overlay's widget menu. Nothing in this fork has been tried with GeForce NOW.

## Messages from the experimental OCR fallback

These appear only when **Experimental screen OCR fallback** is on in **General**. See the [OCR guide](/features/ocr).

> No item text was copied. Press the same hotkey again within 15 seconds to read the item from the screen with experimental OCR.

The copy failed. Keep the item tooltip on screen and press the price-check hotkey again within 15 seconds. That press reads the screen instead of the clipboard.

> Could not capture or recognize the game window. Check screen capture permission and the configured window title.

The app could not get an image of the game window. Check that the operating system allows the app to capture the screen (on macOS: **Screen Recording**), and that **PoE window title** in **General** is empty or matches the game window.

> The text reader could not start. Restart the app, and reinstall it if this happens again.

The part of the app that reads text from an image did not start, for example because an OCR file is missing or damaged. Screen capture permission and the window title are not the cause. The app tries again on a press made at least 30 seconds later. The log has the error.

> No item text was recognized. Keep the tooltip visible and try again.

The image had no readable text. Keep the tooltip fully visible and not covered, then press the hotkey again within 15 seconds.

> No known item was found in the recognized text. Put the item name on the first line and, for rare and unique items, the base type on the second line.

The text was read, but no known item name was found in it. Correct the text in the box as described, then press **Continue to price check**.

The Item search widget's Heist gem key shows its own three messages: "Could not capture or recognize text. Check capture permissions and OCR data.", "The text reader could not start. Restart the app, and reinstall it if this happens again." and "No text was recognized. Keep the tooltip visible and try again." The causes are the same.

## Error while checking for updates

In **About**:

> You may have an outdated version\
> Error while checking for updates

**Cause:** the update check on GitHub, or the download of a new version, failed. Possible reasons: no internet connection, GitHub cannot be reached, or GitHub has no update files for the version the app looks for. The fork has two published releases, the pre-releases 0.17.0-beta.2 and 0.17.0-beta.3, both of 2026-12-11. The update of a copy of 0.17.0-beta.2 to 0.17.0-beta.3 has not been tried. An earlier trial, on 2026-12-11 with the macOS package of 0.17.0-beta.1 on an Apple silicon Mac, found its own release, which has since been removed. On macOS a copy of 0.17.0-beta.1 is expected to download the newest release and then show this message, because the app id changed (read from the updater's code, not tried): download the new package. A copy with a plain version number, such as one built from source before that date, looks for the latest normal release; the fork has none yet, so that copy is expected to show the message (not confirmed in a running build). On macOS, automatic updates are experimental (see [Download](/guide/download)); a failed macOS update also ends in this message.

**Fix:** press **Open the Downloads page** and compare the newest release with the version shown in **About**.

Other update messages in **About**: "You can download it from GitHub" means this build cannot update itself (the portable Windows build). "You have disabled automatic updates download" means the app was started with `--no-updates` (see [Command-line options](/reference/command-line)).

## The app starts and nothing appears (macOS, 0.17.0-beta.2 and 0.17.0-beta.3)

The app's icon is in the Dock, but there is no dialog and no icon in the menu bar.

**Cause:** a bug in these two versions. On a Mac where the app has no Accessibility permission yet, it asks for its permission dialog too early, and the dialog never shows.

**Fix:** quit the app from the Dock. Open System Settings > Privacy & Security > Accessibility, turn on **Exile Emporium** (add it with **+** if it is not in the list), then start the app again. Later versions show the dialog.

## The app runs and never appears over GeForce NOW (macOS, up to 0.17.0-beta.3)

**What you see:** the app's icon is in the menu bar, but `Shift + Space` and the price-check hotkey do nothing while you play through the GeForce NOW app.

**Cause:** without Screen Recording permission the app cannot read window titles, and these versions then waited for a window titled exactly "Path of Exile 2". The GeForce NOW window is titled "Path of Exile 2 on GeForce NOW".

**Fix:** update to a later version. In these versions, allow **Exile Emporium** under **System Settings → Privacy & Security → Screen & System Audio Recording** (add it with the **+** button) and start the app again: it can then read the window title. This workaround comes from the code and has not been tried.

## Accessibility permission required (macOS)

A dialog at start, titled "Accessibility permission required":

> **Exile Emporium needs Accessibility permission to run.**

After one minute without the permission it comes back with another message:

> **Exile Emporium still has no Accessibility permission.**

**Cause:** macOS lets the app receive hotkeys and send the copy keys only with Accessibility permission. If the app is already switched on in the list, either macOS has not yet reported the permission to the running app, or it holds an entry that does not match this copy of the app.

**Fix:** press **Open Accessibility Settings** and turn the app on. The app continues once macOS reports the permission. If the switch is already on, press **Restart**; if the dialog then says the app was restarted and the switch is still on, remove the entry with the **−** button and add it again with **+**. If the dialog says "Exile Emporium does not run from the Applications folder", quit, move the app into Applications and start it from there. The list has another name on macOS 27 (**Device Control and Data Access** on 27.0 to 27.2). **Quit** closes the app. Steps: [macOS setup](/guide/macos#accessibility-required).

If the app closes right after you turn the switch on, or you switched the permission off while it ran, see [If the app closes or the permission is switched off](/guide/macos#if-the-app-closes-or-the-permission-is-switched-off).

The app's log has one line with how the check ended, for example `info [Accessibility] Permission: trusted at start` or `info [Accessibility] Permission: trusted after 1 round of the dialog`.

## PoE2 window - No access (Windows)

A dialog on Windows:

> Path of Exile 2 is running with administrator rights.
>
> You need to restart Exile Emporium with administrator rights.

The log has the line `error [Overlay] PoE2 is running with administrator rights`.

**Cause:** the game runs with administrator rights and the app does not, so the operating system does not let the app reach the game window.

**Fix:** start the game and the app with the same rights: both normally, or both as administrator.

## Messages only in the log

These problems show no message in the app. Look for the line in **Debug**.

| Log line | Cause | Fix |
| --- | --- | --- |
| `No item text found 150 ms after the copy keys (clipboard length: 0).` | The game copied nothing, or copied it after the app read the clipboard. | [Nothing happens when I try to price check](/troubleshooting/nothing-happens). |
| `Failed to find game configuration file in the default location.` | The app did not find `poe2_production_Config.ini`. It uses `Alt` as the game's show-mods key. | Set **PoE config file** in **General**. See [no stats](/troubleshooting/no-stats). |
| `Failed to read game configuration file.` | The file at that path could not be read. | Check the path in **PoE config file**. |
| `Failed to read key: ...` or `Failed to read modifier key: ...` | The game's "show advanced item descriptions" key is one the app cannot press, such as a mouse button. The app uses `Alt`. | Bind that key to a keyboard key in the game, then restart the app. |
| `Hotkey "..." reserved by the game will not be registered.` | The hotkey is one the game or the app's own key presses need: `Ctrl + C`, `Ctrl + V`, `Ctrl + A`, `Ctrl + F`, `Ctrl + Enter`, `Home`, `Delete`, `Enter`, the arrow keys Up, Left and Right, the item copy keys, the chat key, or `Ctrl` + the chat key. | Choose another hotkey. |
| `It is not possible to use the same hotkey "..." for multiple actions.` | Two actions have the same hotkey. Both lose it, except the overlay key. | Give each action its own hotkey. |
| `Failed to register a shortcut "...". It is already registered by another application.` | Another program owns that key combination. | Choose another hotkey, or change it in the other program. |
| `Found 2 log files, please enter one into settings:` or `No log file found` | Only with **Allow reading of Client.txt file** on and **PoE log file** empty. The app looks for `Client.txt` in the usual places (two on Windows and Linux, one on macOS) and found two, or none. | Set **PoE log file** in **General**. |
| `The game runs through GeForce NOW, which keeps Client.txt on the remote computer. The XP tracker and the client log get no data.` | **Allow reading of Client.txt file** is on and the app found a GeForce NOW window. The game writes its log on the remote computer, not on yours. | Nothing to fix: the client log does not work through GeForce NOW. The XP tracker works with an area level you type in its **Area** field. Turn the setting off to stop the line. If the game runs on this computer, the line is wrong: another open window counts as GeForce NOW (see [Known false matches](/guide/geforce-now#known-false-matches)), and the log is still read. |
| `Multiple game windows were found; using the Path of Exile 2 default.` | More than one game window is open. | Set **PoE window title** in **General**, then restart the app. |
| `GeForce NOW is open without a game; Exile Emporium attaches when the game starts.` | A window title names GeForce NOW, but none names the game. The app checks again every 5 seconds. | Start the game. If it is running, set **PoE window title** and restart the app. |
| `No supported game window is open yet; Exile Emporium attaches when one opens.` | No window title matched a game. The app checks again every 5 seconds. | Start the game. If it is running, set **PoE window title** and restart the app. |
| `No supported game window was detected; using the Path of Exile 2 default.` | No window title matched a game, and the app does not check again, for example on Linux Wayland. | Start the game before the app, or set **PoE window title** and restart the app. |
| `Detected a Path of Exile 1 window.` | The app targets the Path of Exile 1 window, but it still reads items and prices as Path of Exile 2. The overlay shows a notice once per start: "This is a Path of Exile 1 window". | Use the app with Path of Exile 2, and Awakened PoE Trade with Path of Exile 1. |
| `macOS Screen Recording permission is not granted; automatic window detection was skipped without prompting.` | Without Screen Recording permission, macOS does not give the app window titles. | Grant Screen Recording and restart the app, or set **PoE window title**. |
| `macOS Screen Recording permission is not granted, so window titles were not read. GeForce NOW is running; using its window title` | The same, while the GeForce NOW app is running: the app uses the title "Path of Exile 2 on GeForce NOW". | Nothing. If you play another way while GeForce NOW is open, set **PoE window title**. |
| `Window detection is unavailable in this session` | Window titles are not available, for example on Linux Wayland with OCR off. | Set **PoE window title** in **General**. |

## Linux: reports on the upstream projects

Nothing in this fork has been tried on Linux. These reports are from the upstream projects and may still apply:

- [Screen is black](https://github.com/SnosMe/awakened-poe-trade/issues/185)
- [Some issues with running in Wayland](https://github.com/Kvan7/Exiled-Exchange-2/issues/673)
- [Tray icon is not shown](https://github.com/SnosMe/awakened-poe-trade/issues/106)

## The trade site sent a web page instead of data

> **Trade site request failed**\
> The trade site sent a web page instead of data. It may be down, in maintenance, or showing a check.\
> Press "Open in browser", complete any check shown there, then press "Retry".

**Cause:** the trade site answered a search with a web page. The app does not know why. The trade site may be down or in maintenance, or its bot protection may be asking for a check.

**Fix:** press **Open in browser**, complete any check the page shows, then press **Retry**. The app never searches again by itself. If the trade site does not open in your normal browser either, wait until it works. With bulk listings on, the price check of a currency shows the same message.

## The trade site asks for a login

> **Trade site request failed**\
> The trade site asks for a login for this search (status 401).\
> Turn on "Enable builtin browser" in Settings > Price check, press "Open in browser", log in there, then press "Retry".

**Cause:** the trade site answers some searches only for a signed-in account. In December 2026 that is so for bulk listings, the ones of a currency or another stackable item.

**Fix:** do what the message says. The app sends its trade requests with the cookies of its built-in browser, so signing in in your normal browser does not help. If you do not want to sign in, turn off **Use bulk exchange API (requires login)** in the same settings and use the **Trade** button, which opens the search on the trade site.

## The trade site answered with status N

> **Trade site request failed**\
> The trade site answered with status 503. It may be down, in maintenance, or asking for a check.\
> Try again later with "Retry". If it keeps failing, press "Open in browser" and complete any check shown there.

**Cause:** the trade site answered with an HTTP status that is not OK (here 503) and no error text of its own. The number is the status it sent. The app does not know why. The trade site may be down or in maintenance, or its bot protection may be asking for a check.

**Fix:** wait a little and press **Retry**. If it keeps failing, press **Open in browser**, complete any check the page shows, then press **Retry**. When an error text comes from the trade site itself, the app shows that text instead.

## The trade site refused the search because of too many requests

> **Trade site request failed**\
> The trade site refused the search because of too many requests (status 429).\
> Wait a while before you search again, then press "Retry".

**Cause:** the trade site answered 429 without saying how long to wait. When it does say, the app shows the box "Search limit reached" with a countdown instead.

**Fix:** wait a while without searching, then press **Retry**. The app never searches again by itself.

## Exile Emporium could not start

The overlay shows a small dark box instead of the menu:

> Exile Emporium could not start. Restart the app. If this message stays, report it with this detail: ...

**Cause:** the app could not read its settings or its data files at start. The text after "this detail:" says which step failed. The app does not start with default settings in this case, so that a later save cannot overwrite your saved settings.

**Fix:** quit the app and start it again. If the message stays, report it with the detail text.

## Trade site request failed: Unexpected token ... is not valid JSON

![The price check error Trade site request failed: Unexpected token, is not valid JSON, with Retry and Browser buttons](/images/jsonError.png)

Newer versions show [The trade site sent a web page instead of data](#the-trade-site-sent-a-web-page-instead-of-data) instead of this message.

**Cause:** the trade site answered with a web page instead of data. This happens when the trade site is down or in maintenance, or when its bot protection checks the request.

**Fix:** press **Open in browser** to open the trade site in the app's built-in browser and complete any check it shows, then press **Retry**. Check whether the trade site works in your normal browser. Before you report this, check the trade site's status: this message is often reported when the trade site or its bot protection was the cause.
