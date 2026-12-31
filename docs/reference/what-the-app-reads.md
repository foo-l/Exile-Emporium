---
title: What the app reads
---

# What the app reads

You should know what a third-party tool reads. This page lists everything the app reads on your computer, what it writes, and every internet address it contacts.

The list comes from the app's code (version 0.16.3). It has not been checked with a network monitor. It covers the app's own code, not what Electron, the framework the app is built on, may do by itself.

The app never reads game memory or network traffic, and it never changes game files.

## On your computer

**The clipboard**, once per press of an item hotkey: the price check, the item window (**Map check** / **Item info**), the **Item info** action keys and the Library's **Log item to csv** key. The app sends the copy keys, waits for **Clipboard read delay**, and reads the clipboard once. Chat commands and stash search put text into the clipboard to paste it, but do not read it. The **Settings as text** box in **General** does not read it either: you paste into the box yourself.

**The screen**, only while **Experimental screen OCR fallback** is on in **General**. It is off by default. Then the app reads the screen in three cases:

- The price-check press after a failed copy, within 15 seconds. That press reads the screen instead of the clipboard.
- Every price-check press while **The game window is a console stream** is on. That press reads the screen and not the clipboard, and no keys are sent to the window.
- Each press of the Item search widget's **Perform an OCR for a Skill Gem** key. The key is unbound by default, and the app does not register it while the OCR fallback is off.

In the two price-check cases the app first looks in that image for a QR code made by the page [Item text as a QR code](/tools/qr-bridge). When it finds one, the text in the code is the item text, and no text recognition runs. Other QR codes are ignored. This is the same press and the same single read of the screen.

In all three cases the app asks the operating system for images of the open windows and uses only the image of the game window. Text recognition runs on your computer. For a price check the app keeps only the text of the item tooltip when it can tell it apart from the rest of the window, and drops the other text. The images are not sent anywhere. They are not stored either, unless you turn on **Keep a record of screen reads** (off by default), which saves the image of each read on your computer, except when the item text came from a QR code. See the [OCR guide](/features/ocr).

**A picture you paste or drop** into the overlay menu's paste box, only while **Experimental screen OCR fallback** is on: one picture for each paste or drop. The app reads the item from it on your computer. It does not save the picture or send it anywhere.

**Window titles** of the open windows, without their contents, to find the game window:

- When the app starts, and then every 5 seconds until it finds a game window. The app skips this when **PoE window title** is set.
- After a failed price-check copy with the OCR fallback off, to tell whether you play through GeForce NOW. This happens even when **PoE window title** is set.

On macOS it lists titles only when Screen Recording is allowed, and never asks for that permission to do so. Without Screen Recording and with no **PoE window title** set, it asks macOS instead whether a program named "GeForceNOW" is running: once at start, and then every 5 seconds until the overlay has appeared over a game window or that program has started. It learns nothing else about your other programs. On Linux it never lists titles after a failed copy. On Linux with Wayland it lists them at start only when the OCR fallback is on, and does not repeat that every 5 seconds.

**Connected controllers**, only while a button is chosen under **Price check with a controller button** in **Hotkeys** (off by default). The overlay reads which buttons are down every 50 ms, to notice your press; it also reads them while you record that setting. It keeps and sends nothing else. The app cannot keep a button from the game.

**The game window's position, size and focus**, to place the overlay and to turn the hotkeys on only while the game has focus.

**Keyboard and mouse events**, through a system-wide hook: to hide the overlay while you hold `Alt`, to close the price-check window when the mouse moves away, and for `Ctrl` + mouse wheel stash scrolling. With **Record all key presses** on in **Debug**, the app writes the name of every key you press, in any program, to its log.

**The game's config file**, `poe2_production_Config.ini`: when the app starts and when you change **PoE config file**. The app uses only the game's "show advanced item descriptions" key from it.

**Your loot filter**, the one `.filter` file whose path you typed in **Loot filter file** in **General**: only while that path is set, when the app starts, when you save the settings and when you price check an item. The app reads the text again only when the file has changed, refuses files over 2 MB, and does not watch the file. It never writes, renames or creates a filter file, and the text is not sent anywhere.

**The game's log file**, `Client.txt`: only when **Allow reading of Client.txt file** is on in **General**. It is off by default. The app reads the lines the game adds, checking about twice a second, from the point where the file ended when reading started. It uses them for zone changes and level-ups (the XP tracker), for the permanent bonuses and skill points of the Campaign rewards widget, and for the splits and the map session line of a stopwatch, which also counts deaths.

**The settings folder of Kvan7's Exiled Exchange 2**, `exiled-exchange-2/apt-data` in your system's application data folder (`%APPDATA%` on Windows, `~/Library/Application Support` on macOS, `~/.config` on Linux): when the app starts and its own settings folder, `exile-emporium/apt-data` in the same place, does not exist yet. The app then copies that folder into its own, once, and never changes the original. Version 0.17.0-beta.1, which was published before the rename and is no longer offered, uses the `exiled-exchange-2` folder itself.

## What the app writes

**The clipboard.** Before each copy, the app empties the clipboard (on Linux it puts a placeholder text there). Chat commands and stash search put their text into it. Whatever you had copied before is not restored. Right-clicking **Trade**, **Copy log** and **Copy** in **Settings as text** also put text into it.

**Files**, all in the config folder that the tray menu's **Open config folder** opens, unless you chose another folder:

- `config.json`: your settings, including the stat values the price check remembers (stat names only). With **Keep the item text of the last 5 price checks** on, also the text of the last five items you copied or pasted for a price check, with the time of each check. The app sends these texts nowhere; a click on one in the menu checks it again, which searches the trade site like any other price check. Turning the setting off deletes them. The text of each item you keep with **I wear this** in a price check or import from a Path of Building code you paste in the settings (the code itself is not saved), with the time you kept it: one for each equipment slot, two for rings. They are compared on your computer and sent nowhere; **Settings > Price check** lists and deletes them. Each [saved search](/features/widgets#saved-searches): the search filters as sent to the trade site, the league, the item name and rarity, the searched stats, and the prices and listing counts of its last two checks; no seller or account names. See [Settings reset every time the app starts](/troubleshooting/invalid-config).
- `files/`: the images you add to the Image strip widget.
- With **Item Data Collection** on (an experimental feature, off by default): the items you log with **Log item to csv**, as CSV files in `csv-data/` or the **Output Folder** you set. If **Allow reading of Client.txt file** is also on, `client-log.ndjson` in the same folder holds the game events the app found in `Client.txt`: game start, game version, zone changes, level-ups and deaths with the character's name, passive points, skill points and permanent bonuses, lines spoken by known NPCs, map and atlas navigation, AFK status, and when the game window gains or loses focus. Players' chat and whispers are not written. The file is replaced each time the app starts writing it. See [Item Data](/features/item-data).

The app's own log stays in memory and is not written to disk.

**Key presses to the game**, only in response to your own key press, mouse wheel or click: the copy keys, the keys that type a chat command, the keys that fill in the stash search (`Ctrl + F`, paste, `Enter`), and the arrow keys for stash scrolling. The stash search keys are also sent when you click an entry in a Stash search widget, or **Find in Stash** or the price note button in the item window.

## Internet addresses

| Address | What and when |
| --- | --- |
| The trade site of your language: `www.pathofexile.com`, `ru.pathofexile.com`, `jp.pathofexile.com`, `de.pathofexile.com`, `es.pathofexile.com`, `br.pathofexile.com`, `fr.pathofexile.com`, `th.pathofexile.com`, `pathofexile.tw` (Garena) or `poe.kakaogames.com` (Korean) | The league list, when the app starts and when you press **Refresh** or **Retry**. Searches and their results, when you price check an item: the app sends the search filters it built from the item, not the copied text. For a currency or another stackable item a search is sent only with **Use bulk exchange API** on. One search and one request for its first 10 listings when you click **Check price** on a saved search. For a result of 100,000 matches or more, which the site sorts only in part, a price check and **Check price** send the same search up to three more times with a price ceiling, to find the cheapest listings. |
| `www.pathofexile.com`, whatever your language | The trade site's lists of item names and stats: when the app starts, when you change **Language**, when you press **Update item data**, and in the background every 30 minutes if the app needed them in the last hour and last downloaded them more than 2 hours ago. |
| `api.exiledexchange2.dev`, run by Kvan7, the author of the upstream Exiled Exchange 2 | Price data (in poe.ninja's format) for price trends and currency rates: when the app starts, as soon as the league list has loaded; when you change the league or the primary currency; and, while you have price checked an item or used the Item search widget in the last 20 minutes, whenever the data is more than 31 minutes old. Only for the leagues the trade site lists on the international realm, not for private leagues. |
| `web.poecdn.com`, GGG's image server | Item and currency images shown in the overlay, when they are shown. |
| GitHub, this fork's releases | The update check: when the app starts, every 16 hours, and when you press **Check now**. The Windows installer, the Linux AppImage and the macOS app also download a new version, unless the app was started with `--no-updates`. macOS updates are experimental; see [Download](/guide/download). The portable Windows build never downloads one. |

With **Enable builtin browser** on, or after you press **Open in browser** under a message that the trade site sent a web page or an error status, refused the search because of too many requests, or asks for a login, or **Browser** in a message box, the built-in browser loads the trade site pages you open. With the option off, **Open in browser** under "Query is too complex" and in the "Search limit reached" countdown opens your default browser. The app sends its trade requests with that browser's cookies, so after you sign in there they carry your trade site session (POESESSID).

The app does not contact:

- `poe.ninja`. The app opens poe.ninja pages in your browser only when you click a poe.ninja link.
- `www.poeprices.info`. The price prediction that used it is switched off, and the app's request forwarder refuses the host: in December 2026 the site's address was up for sale.

## Opened in your default browser

These open only when you click a link or press the matching hotkey. Your browser contacts them, not the app.

- The trade site, from the **Trade** button.
- `www.poe2wiki.net` and `poe2db.tw`, from the item window and the **Item info** hotkeys.
- `craftofexile.com` (or `beta.craftofexile.com`) and `filterblade.xyz`, with the full item text in the address.
- `poe.ninja`, from a price trend or the poe.ninja credit in the price check.
- GitHub, Reddit and Discord, from **About**.

## The app's local server

The overlay shows pages from a small server inside the app. By default it listens only on your own computer (`127.0.0.1`), on a port that changes each start. See [Command-line options](/reference/command-line) for `--listen`.
