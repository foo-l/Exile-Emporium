---
title: FAQ
---

# FAQ

- **Where can I change settings and the league?**

  Open Path of Exile 2 and press the overlay key, `Shift + Space` by default. Click the button with the cog icon. The tray menu item "Settings/League" only shows these steps. Every setting is listed in [Settings](/reference/settings).
  ![The overlay menu bar with the settings, search, Map rolling and Dump sorting buttons](/images/overlay-keybind.png)

- **Where can I find the logs?**

  In the settings, under **Debug**. **Copy log** copies the whole log. The log is kept in memory only and starts empty each time the app starts.

- **Is this app approved by GGG? Can I get banned for using it?**

  Grinding Gear Games does not approve community tools. Its [Terms of Use](https://www.pathofexile.com/legal/terms-of-use-and-privacy-policy) and the "API Policies and Third-Party Requirements" in its [developer docs](https://www.pathofexile.com/developer/docs) set the rules. This fork is written to follow them: a hotkey press is one manual action, the app never reads game memory or network traffic, and it never changes game files. [What the app reads](/reference/what-the-app-reads) lists what it reads and which sites it contacts. This is not a guarantee.

  If you get banned, [contact GGG support](https://www.pathofexile.com/support).

- **I want to `Ctrl + Scroll` stash tabs without zooming my character.**

  Turn off "Mousewheel Zoom" in the game's options.
  ![The game option Mousewheel Zoom](/images/mousewheel-zoom.png)

  You can still zoom with keys:
  ![The game options Zoom the camera in with Control plus Page Up, and Zoom the camera out with Control plus Page Down](/images/zoom-keybinds.png)

- **Do private leagues work?**

  You need to sign in through the built-in browser. See [Private leagues](/troubleshooting/private-leagues). This has not been tried in the fork.

- **Will my language be supported?**

  The interface languages are the ones under **Language** in **General**. The fork has no translation platform. Each language's texts are in `renderer/public/data/<language>/app_i18n.json` in the repository; changes go through a pull request on [GitHub](https://github.com/foo-l/Exile-Emporium). Italian is planned for a later phase.

- **I downloaded a zip with a bunch of files, but no .exe inside?**

  You downloaded the source code. See [Download](/guide/download).

- **Some items cannot be price checked.**

  The app reads the text the game copies. If the game copies nothing for an item (paste into a text editor to check), the app cannot read it through the clipboard. The other ways are the [experimental OCR fallback](/features/ocr), or typing the item text into the **Paste the item text here** box (it names Ctrl + V, or Cmd + V on macOS) in the overlay's widget menu.

- **The window header says "No price data". Is something broken?**

  Usually not. No prices could be loaded for the selected league. On the first day of a league that is usual: the price service has none yet. It also shows when the price service cannot be reached. The app asks again while you check items, at the latest after half an hour. Until then there is no exchange rate, price estimate or trend. Searches on the trade site do not depend on the price service.

- **What does the coloured dot next to a listing's time mean?**

  It is the seller's status: pink is online, orange is AFK, red is offline. Listings with no dot are instant buyouts.

- **What does the question mark next to a price mean?**

  The item has no price note of its own: it is priced by the name of its stash tab. The price may not be real; the item may sit in a dump tab.

- **How do I turn off automatic updates?**

  Start the app with `--no-updates` (see [Command-line options](/reference/command-line)). This stops the download only: the app still checks for updates. The portable Windows build never downloads updates. macOS updates are experimental; see [Download](/guide/download).

- **Why does a sound play when I price check an item?**

  Another program reacts to the keys the app presses. The app presses `Ctrl + C`, or in the "Advanced descriptions" item copy mode `Ctrl` + the game's show-mods key + `C`, which is `Ctrl + Alt + C` for most players. Players reported this with Discord's clip key. Change that key in the other program.

- **Where are the releases for this fork?**

  This fork's releases and documentation are at <https://github.com/foo-l/Exile-Emporium/releases> and <https://foo-l.github.io/Exile-Emporium/>. The original project is Kvan7's Exiled Exchange 2 at <https://github.com/Kvan7/Exiled-Exchange-2/>, which builds on SnosMe's Awakened PoE Trade.
