# Changelog

User-visible changes of this fork. The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and the project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html); below 1.0.0, [`maintainers/release.md`](maintainers/release.md) says what raises the minor or the patch number. The fork's first release, the pre-release 0.17.0-beta.1, was deleted on 2026-12-11; the releases since then are listed below. Every pull request is recorded in [`maintainers/history.md`](maintainers/history.md).

## [Unreleased]

## [0.17.0-beta.8] - 2027-01-01

### Added

- A price check of a Timeless Jewel (Heroic Tragedy, Undying Hate) shows what its number turns the notables into, at each of the 60 jewel sockets. Type the notables or stats you want to see the best sockets first, and pin the sockets of your build; both are kept for the next jewel. Worked out in the app, with calculations by [FrZRyZe](https://github.com/FrZRyZe/poe2-timeless-jewels). Not tried in the game (#339)
- A price check of a plain copy or a screen read shows tiers too: where the value fits only one tier of the modifier, the row says for example "≈ Tier 3" in a dashed frame, with the range, and a click lists all tiers. It is an estimate; rows where it could be wrong show none, which on armour, weapons and corrupted items read from the screen is many. **Always show tier** is now on by default, and is turned on once for saved settings. Not tried in the game or with a real screen read (#337)

### Changed

- The search of a Timeless Jewel asks for its number under any name of the jewel, because the name changes only the keystone: with the app's filters, one number tried on 2027-01-01 had 2 listings instead of none. A click on the name goes back to only that name (#339)

### Fixed

- **Worn gear from Path of Building** no longer counts the notes an author wrote into an item (`===…===`) as unread lines. Two published build codes were tried with it, the first real ones (#340)
- "Query is too complex" on an item with many modifiers: with every row ticked, a weapon with six modifiers or an armour with two defences and six counted more than the trade site accepts without a login, also without its "one listing per seller". Such an item now starts with the rows that say the least about its price unticked (a weapon's attacks per second and critical hit chance, then implicit modifiers, then the lowest tiers), with room left for a currency or a price limit chosen afterwards, and a line under the stats says how many. Not while **Enable builtin browser** is on (#335)
- A search over the trade site's limit is sent without "one listing per seller" at once, instead of being refused first and sent again: of nine ordinary rare items tried on 2026-12-31, four cost two requests of the site's limit (#335)

## [0.17.0-beta.7] - 2026-12-31

### Added

- **Keep a record of screen reads** also keeps your corrections: the review text as you left it, and the filters of a later search of the same read when you changed them. It shows which reads you found wrong and what the right text was. Like the rest of the record it stays on this computer and is written only while the option is on (#323)
- A tip and a line in the price check guide: the copied item can be pasted into the Items tab of Path of Building with Ctrl + V (checked in its source, not tried in the program; not through GeForce NOW) (#309)
- **Campaign rewards** widget: lists the permanent bonuses and campaign skill points that `Client.txt` reports, with a tick you can change and a Reset for a new character. Needs reading of `Client.txt`. It has not been seen to fill with game version 1.0: the one full campaign log of 1.0 in the repository has skill point lines only (#309)
- **Large controls** in **Settings > General**, off by default, for a trackpad, a touch screen or a controller pointer: bigger buttons and boxes, the widget buttons stay shown, and hover menus open by a click. Not tried on a Steam Deck or with a controller (#310)
- **The game window is a console stream (PS5, Xbox)** in **Settings > General**, off by default, for a console's picture in a window on the computer (remote play, Xbox Cloud Gaming, a capture card). With it and the screen OCR option on, every press of the price-check hotkey reads the item from that window, and the app sends no keys to it. Not tested with a console; the new guide page "PlayStation 5 and Xbox" says how to set it up and what does not work (#306)
- The map check starts with a summary: a colour bar and counts of your marks, and the totals of the waystone. Marked modifiers are listed first (#308)
- The price line above the listings also shows the lowest and highest price, the number of sellers and a "few listings" mark under five sellers, and a button copies the price as a stash note such as `~b/o 12 exalted` (#308)
- With advanced descriptions, a price check shows under each modifier how good its roll is within its tier, and how many prefixes and suffixes a rare item has open (#308)
- **Copy stash search text** under the stats of a price check copies a text for the game's stash search that finds items with all ticked modifiers, and the stash search settings count the characters of each search text (#308)
- **Broaden the search**: when a price check finds fewer than five listings, one click lowers the minimums of the ticked stats by 10 % or 20 % and searches again, and **Exact** goes back. Nothing is loosened by itself (#310)
- **Saved searches** can be put in folders and are shown for the league you play, with **All leagues** to see the rest; **Copy all** and **Import** move them as text (#310)
- Rules for the stats that start ticked: the pin on a stat row of the price check sets **Always tick**, **Never tick** or **Always tick** for one item category, and **Settings > Price check** lists and deletes the rules (#310)
- **Review text** marks each line read from the screen: a check mark when it was read exactly as a text of the game, an orange question mark when it was corrected or not recognized. A click on the question mark of a line below the name and base type lists up to five of the closest known modifiers, and a click on one puts it in the place of the line (#309)
- **Record splits from the game log**, an option of the stopwatch, off by default: the time of each new zone of a run, with the difference to your best time for it. It needs reading of `Client.txt` and does not work through GeForce NOW (#309)
- **Show the map session line**, a second option of the stopwatch, off by default: the time in the current map, the maps you left, maps per hour and deaths, from the game log (#309)
- **I wear this** in a price check keeps an item for its equipment slot. Later checks for that slot show the gain and loss against it, stat by stat, and the listings can be compared with it too. **Settings > Price check** lists and deletes the kept items (#311)
- A click on the tier tag of a modifier in the price check lists all its tiers for that base type, with their ranges and the item level each needs. The list comes from the game data of version 1.0.1.2.2 (#311)
- **Loot filter file** in **Settings > General**, off by default: a price check says which rule of your `.filter` file shows or hides the item, with its line number and text, and lists earlier rules it cannot check. The app only reads the file. Tested with filter texts written by hand, not with a filter from a filter site or in the game (#313)
- A controller button, or two held together, can do what the price-check hotkey does: **Settings > Hotkeys**, off by default. The game receives the same press. Experimental, not tried with a controller (#313)
- With the screen OCR option on, a screenshot pasted into the menu's paste box, or a PNG or JPEG dropped on it, is read and price checked like a screen read; no screen is read. Not tried on a real system: only unit tests with made-up pictures, which are not decoded or read (#313)
- **Item text as a QR code**, a page of the documentation site for GeForce NOW: paste an item copied in the game into it, in a browser inside the stream, and the screen read of the price-check hotkey takes the exact text from the code instead of recognizing it. Needs the screen OCR option. Not tried in a GeForce NOW session; a blurred or video-compressed code may not be found (#313)
- **Worn gear from Path of Building** in **Settings > Price check** fills the items kept with **I wear this** from a pasted build code of Path of Building for Path of Exile 2. The code is read in the app without a request, and the app does not calculate the build's damage or defences. English game language only; tested with a hand-made code, not with one exported by the program (#314)
- **Add a stat** under the stats of a price check, and **Change this stat** on each stat row, with a search like the trade site's stat filters: words in any order, every kind of modifier (pseudo, explicit, implicit, …), and a kind's name as a word. A changed row keeps its number, its MIN and MAX and its tick; a click on a stat's name still only ticks it (#315)
- **Counter** widget, unfinished and off by default: **Settings > General > Enable experimental features > Counter widget**. It counts by hand; its hotkeys and automatic counting do nothing yet (#322)
- A search result the trade site did not count to the end is marked in orange, and the title of the number gives the reason and the complexity of the search (#322)
- While Shift is held, the arrow keys in a number box of a price check go to the next ten, or the next tenth for a stat with decimals (#322)

### Changed

- Bulk listings of currency and other stackable items are off by default, because the trade site now shows them only after a login. The price check says so and keeps the trade link and the price trend. To have them back: **Settings > Price check > Enable builtin browser**, then **Use bulk exchange API**, and sign in to the trade site in that browser. Not tried with an account (#322)
- Upstream's game data of 2026-12-29, for game patch 1.0.1 (#322)
- The button under an item check and a price check says "FilterBlade" instead of "filter" (#322)
- The filter for duplicate legacies of a Mageblood starts unticked unless the built-in browser is on: the trade site refuses it as too complex without a login (#322)
- "Open in browser" on "Query is too complex" opens your default browser unless the built-in browser is on, and the message links to the help page (#322)
- After a search the price check shows its listings: they keep room for about five rows, the window scrolls when its content does not fit, and it scrolls to the listings in every mode, not only with **Large controls**. The row with **Search** stays at the bottom of the window. The **Search** button is as wide as the area that starts a search when the pointer reaches it (#316)
- Stat rows of the price check: a row without tags takes one line; an added stat has a button that removes it; Space ticks a stat and Enter searches; the pin and the change button are easier to hit. With **Large controls** a row opens its second line by a click or a tap, so rows no longer move under the pointer (#316)
- Clearer words in the price check: "Suffix" and "Prefix" instead of a letter, "Show hidden only", "4 not in the text" beside the stash search text, and "−20 %" instead of "80 %" in **Broaden the search**. Grey texts in the title bar, the settings menu and the widget menu are easier to read, the help texts of the settings are upright, the menu's paste box is as wide as the menu, and with **Large controls** the menu's icon buttons show their names (#316)

### Fixed

- "Query is too complex" on an ordinary rare item: on 2026-12-31 the trade site refused a rare bow with its six default filters to a player who is not logged in. The app now sends such a search once more without the site's "one listing per seller"; the same items match, and the app joins most listings of one seller itself (#329)
- A very broad search, such as an item with no stat ticked, did not always show the cheapest listings: at 100,000 matches the trade site sorts only a part of the result. The app now searches again under the price of the first listings (up to three more searches), which the site sorts whole, and shows those listings first; **Check price** of a saved search does the same. Nothing changes for other searches, and nothing needs to be set (#326, #328)
- With **Fully hide overlay when it loses focus** on, the overlay window stayed shown after a price check was closed although no widget was to be seen: the game got the focus back, and the window was shown again with nothing to hide it. It is hidden again now. On Windows the shown window could keep variable refresh rate off (upstream pull request 1155; seen there, not measured here) (#325)
- The typical asking price no longer disappears when one listing asks for regal orbs or another currency, and such a price shows its worth in Divine, Exalted and Chaos Orbs, when the price data has the currency (#322)
- The search for a Mageblood with one known legacy and two duplicates (#322)
- Runes and soul cores in an item with an increased effect of socketed augments are recognized. The filter for augment sockets counts only opened sockets, as upstream now does: one opened socket of two is 1, and with none open there is no such filter (#322)
- The three currency buttons of the listings, between "Matched" and the listing type, were squeezed to half their width. They are whole again, each in a button of its own size (#319)
- The screen read keeps the ends of wide lines, which it often cut off at the side ("Stance has 25% less Movement Speed Pena"). It also no longer takes a magic item "of the Leviathan" for the unique "The Leviathan", or the currency of the asking price for the item, and it reads "1T0 70" as "1 to 70" and "1,20" attacks per second as 1.20 (#324)
- The screen read no longer adds or changes a digit in many numbers, such as "94%" read as 949%, "+1" as +17 or "15%" as 19%: a number it is not sure of is read a second time, alone (#330)
- The screen read finds the tooltip among ground labels and chat more often, and reads the item name where it was missed; a gem is recognized with its level. In 200 saved screenshots of GeForce NOW sessions the tooltip was found in 198 instead of 166. Not tried in the game; the gem was tried on one screenshot (#331)
- The screen read keeps the cold damage of a weapon ("Elemental Damage: 10-57, 103-172, 3-68"), whose dark blue it took for background, and the DPS counts it. A row that was cut in two at a gap is whole again ("Physical Damage: 46-107" was read as "Damage:"). Checked on saved screenshots, not in the game (#332)

### Security

- Newer versions of four packages with published security advisories: `ws`, which carries the connection between the app's windows (8.23.4), and `tar`, `minimatch` and `semver`, which are used to build and to check for updates (#321)
- The app no longer forwards requests to `www.poeprices.info`. The price prediction that used it was already switched off, and the site's address was put up for sale (#305)

## [0.17.0-beta.6] - 2026-12-24

### Added

- The buttons of the item check (wiki, poedb, filter, Craft of Exile) stand under a price check too; **Settings > Price check > Show Item Check links** hides them (#282)
- A waystone with eight modifiers is searched by that number (#282)
- A price check of a screen read says when no modifier was read, or how many lines were not, with a button to check the text. The search still runs (#281)
- The text read from the screen opens with a heading above each part, and **Fix text** corrects common misreadings in it (#281)
- The currency of a search is one click: three icons beside "Matched" search only the listings in Exalted, Chaos or Divine Orbs, and a second click searches any currency. Hover a price, or a currency button of the bulk listings, for its worth in the other currencies (#277)
- The listings compare with your item: a **Stats** column says how many of the searched modifiers are better or worse, and the item shown with Shift marks each one with its difference, lists the ones it lacks and gives the gold fee of an instant buyout (#275)
- **Saved searches**: a star over the listings keeps a search, and a new widget lists up to 30 of them. **Check price** asks the trade site once and shows the typical price next to the one of the last check. Nothing is checked by itself (#275)
- **Max. price** in the online filters of the price check (#275)
- **Load 10 more** under the listings, up to the 100 the trade site returns, and an arrow that searches again without the answer stored for five minutes (#275)
- **Keep a record of screen reads** (**Settings > General**, under the screen OCR option, off by default): each read saves the game window image in the `ocr-log` folder of the config folder (the newest 100 are kept) and writes the recognized lines with the size of the window and the OCR language, the item found, its filters and the trade search to `ocr-log.ndjson`, to analyze a bad read. (#267, #268)
- The XP tracker can have a hotkey that shows and hides it without opening the overlay: **Settings > Hotkeys**, row "Experience Tracker", none by default (#261)

### Changed

- A price check starts with the modifiers of the item ticked. **Settings > Price check > Default all filters to enabled** is now on by default and is turned on once for saved settings; turn it off to start with none ticked (#284)
- Every modifier of an item has its own filter, also for uniques. The summed filters (total Elemental Resistance and the like) come after them, unticked, as one more choice, and a sum that would only repeat one modifier is left out (#284)
- The stash searches "Map rolling" and "Dump sorting" are much longer and use the words game version 1.0 shows: 41 searches for waystones in the columns Rewards, Player hazards, Monster damage and Monster defences, and 32 for items. Each has a plain name, and its search text shows on hover. A widget that still has the list it came with gets the new one; a list you changed is kept (#285)
- A stash search entry with a name and no search text is a heading that starts a new column (#285)
- Upstream's game data of 2026-12-16 (#282)
- Upstream's updated modifier data in ten languages (#288)
- Tower shields, crest shields and targes are searched each in their own category, and crossbow searches leave out the Trarthan Cannon (#282)
- The screen read takes less work: about 0.4 s instead of 0.7 s of processor time on real captures, because only the area of the item is read (#281)
- The interface is translated whole in the nine languages other than English; about 1,000 texts were shown in English before. No native speaker has checked them: corrections are welcome as an issue (#274)
- The screen read starts sooner and blocks the app less: the picture of the game window is no longer packed into a PNG first (about 0.35 s of work at 1920x1080 and 1.5 s at 4K, measured on one Mac) (#272)
- A window with only the word "GFN" in its title, such as a browser tab, no longer counts as GeForce NOW (#272)
- Upstream's game data of 2026-12-13 and its trap and Assassin coin changes: the trap base types are in the item data, a trap counts as a martial weapon that grants a skill and has up to two sockets, and an Assassin coin has its own category (#264)
- With **Allow reading of Client.txt file** on, the XP tracker is hidden on the login screen and the character selection: it hides when the log shows the login server and comes back when a character enters an area (#261)

### Fixed

- Runes and other augments added in the price check's item editor are recognized in every game language. Before, most were unknown with a game client that is not English (reported with the Russian client), and in English 23 combinations got no search filter or the wrong one (#301)
- Thai game client: an item with a fractured or desecrated modifier, copied with the modifier names, is read; before, it gave "Invalid regex for mod info line" (#301)
- A trap no longer shows its own skill, such as "Grants Skill: Shrapnel Trap", as not recognized; a trap skill the search knows keeps its filter (#301)
- When the OCR text reader cannot start, the message says so; before, it said that the capture failed (#298)
- The listings of an item that grants a skill show the largest socket count of its socketed skill gems, not the smallest (#297)
- The screen read keeps the thin strokes of `%`, `:` and digits in a streamed picture, which it often lost or misread. On 100 screenshots of the game through GeForce NOW, modifiers with the right value went from 271 to 376 of 414 and wrong ones from 35 to 6 (#296)
- The screen read keeps more modifiers of an item: a property whose colon was misread ("Physical Damage. 135-317") no longer hides the modifiers below it or becomes "No Physical Damage", the word "to" read as "10" and more misread percent signs are corrected, a granted skill keeps its level, and a number with a digit read as "$" is left out instead of searched with a wrong value (#295)
- macOS: after a GeForce NOW session ends while the GeForce NOW app stays open, the overlay no longer appears over other windows, such as a browser in full screen, and it comes back in the next session without a restart of the app. An open GeForce NOW app without a game is no longer taken for the game (#294)
- Quitting or restarting the app no longer crashes it when the mouse moves or a key is pressed at that moment; macOS could show "quit unexpectedly" (#293)
- `Edit` on the XP tracker opens the Leveling settings instead of the Hotkeys page. Currency rates and Saved searches, which have nothing to set, no longer show `Edit` (#286)
- A stopwatch has a `Hide` button like the other widgets; it keeps counting while hidden (#286)
- The menu buttons of Item search, Settings, Currency rates and Saved searches are named without a number (#286)
- The screen read no longer leaves a modifier unknown when the game's percent sign is read as a degree sign ("66°60 increased Evasion Rating"), or the skill a shield or buckler grants ("Grants Skill: Parry") (#284)
- Waystones are recognized again: game version 1.0.101 starts their text with the monster level (#282)
- The screen read finds small tooltips and is no longer misled by chat and lists beside them (#281)
- Items in Japanese, Chinese, Korean and Thai are read from the screen far more often, and modifiers with misread letters, lost accents or extra spaces are recognized in every language (#281)
- **Max. price** keeps its worth when you change the currency; before, "up to 20 divine" turned into "up to 20 exalted" (#277)
- The bulk listings keep the currency you picked when you search the same item again (#277)
- The first search after a start is kept for five minutes like the others, so going back to it asks the trade site nothing (#277)
- An error while the overlay, the hotkeys or the local server start shows a message and closes the app, which kept running with nothing on screen (#276)
- The log says why a check for updates failed, and when the client log file cannot be written (#276)
- An attribute requirement modifier, such as "+40 Strength Requirement", is searched as a maximum and not as a minimum: a lower requirement is better (#273)
- Reloading the item data says "No new data found" when the new lists are not taken, and no longer shows negative counts (#273)
- Settings are no longer replaced with the defaults when `config.json` cannot be read at start: the file is kept, the log says so, and changes of that session go to `config.json.tmp` (#272)
- The app reads `Client.txt` again after the next settings save when the file could not be opened the first time (#272)
- The screen read gets most modifiers of an item right: the app now uses how sure the recognizer is of each word, leaves out the background marks and labels beside a row, reads the tooltip at the text size the recognizer reads best, and sees the red "Corrupted" line. On 37 game tooltips from public reports, modifiers with the right value went from 68 to 136 of 175 (#270)
- An item read from the screen gets the right name and nearly all modifiers: a ring is no longer taken for the base type "Ring", a unique is found by its name when its base type is unreadable, and modifiers with "Unscalable Value", modifiers of several lines (tablets) and modifiers that exist only for some item types are kept, and a normal item with "Superior" or "Exceptional" before its name is no longer taken for a magic one. On the same 37 tooltips, modifiers with the right value went from 136 to 171 of 175 and the right item from 31 to 37 (#271)
- Korean, Chinese and Japanese items with short names, and German ones with an "ß", are found in a screen read: a third of the Korean uniques never were (#271)
- An item read from the screen keeps the lines below a separator that the game draws without text: the tooltip's modifiers and properties are no longer cut off, and the second, enlarged read of the tooltip no longer drops the lines under such a separator (#268)
- An item read from the screen keeps its name and its class: the second, enlarged read no longer stops above them when the first read missed the rows just under the name (#269)
- macOS: the overlay shows over a game or video that is put in full screen after the app started, and over a full screen game on another display than the main one. The Dock icon is hidden from the first time the overlay attaches (#266)
- A German modifier of a header and three lines (a Wind skill that counts as boosted by several grounds) is read whole from a plain item text, where its last line was left unread (#264)
- The Hide, Edit and Move buttons of a widget no longer show on hover while the overlay is closed, where a click on them went to the game; they show while the overlay is open (#261)

## [0.17.0-beta.5] - 2026-12-12

### Changed

- The price check no longer ticks pseudo filters (sums such as total Elemental Resistance) by itself; tick the ones you want to search for (#258)
- The price check window keeps a small gap to the game's panel and to the top and bottom of the screen (#258)

### Fixed

- An item read from the screen is searched at once, also a rare one, and its window stays open when the pointer moves: the overlay takes the focus for it (#258)
- An item read from the screen no longer lists the grey help text at the bottom of its tooltip as modifiers: lines below the last recognised modifier are left out (#258)
- macOS: over a fullscreen game or stream the overlay was 32 px lower and shorter than the game, so the price check sat too close to the game's panel and off-centre (#258)

## [0.17.0-beta.4] - 2026-12-12

### Added

- The XP tracker has an "Area" field: type the area level and it gives its numbers without `Client.txt`, so it works through GeForce NOW, where the log stays on the remote computer. The hint now says "Type the area level, or turn on reading of Client.txt in Settings > General". In all ten languages (#238).
- With **Allow reading of Client.txt file** on, the log says when the game runs through GeForce NOW: the game writes its log file on the remote computer, so the XP tracker and the client log get no data. The XP tracker page, the GeForce NOW guide and the troubleshooting page say it too, and the XP tracker page now says that the widget's buttons need the overlay open (#233).
- When the app attaches to a Path of Exile 1 window, the overlay says once per start that items are read and priced as Path of Exile 2 items, and names Awakened PoE Trade for the first game. In all ten languages (#221).
- The bulk listings of a stackable item have a line above the table with the price of one unit, for example "1 × Orb of Alchemy = 3.5", with the icon of the selected currency. It is the median of the listings shown, because the cheapest ones can be price fixing, and its tooltip says so. In all ten languages (#241).
- The price check's filters have Normal, Magic and Rare buttons for normal, magic and rare items. One click searches only that rarity, a second click on the lit one goes back to all non-unique items; the first search is unchanged. The buttons are translated in all ten languages (#241).
- Settings > General has a **Settings as text** section: **Export** writes the settings of the window as text, **Copy** puts it on the clipboard, and **Import** loads pasted text into the window. The text goes through the same upgrade and checks as the config file, and a text that is not valid, too long or from a newer version is refused with the reason. The file paths, the account name, the window title, key logging, screen OCR and Client.txt reading are never exported or imported, and nothing is saved until you press Save. In all ten languages (#246).
- A currency rates widget, hidden until you show it from the overlay menu: 1 Divine Orb in Exalted Orbs and in Chaos Orbs, and 1 Exalted Orb in Chaos Orbs, with the league and the time of the last price load. It reads the price data the app already has and adds no request. The title and texts are in all ten languages (#246).
- The listings of an item search have a grey line above the table with the typical asking price: the middle price of the first ten sellers, each counted once, without offline sellers and your own listings. A listing under half of it is dimmed and marked "low", because it is likely price fixing. It uses only the listings of the search and adds no request. In all ten languages (#250).
- The overlay's widget menu can list your last five price checks: turn on **Keep the item text of the last 5 price checks** in the price check settings (off by default). Clicking one checks it again; **Clear** empties the list and turning the setting off deletes it. Only copied or pasted items are kept, never text read from the screen, and the list stays out of **Settings as text**. In all ten languages (#250).
- Price check: with advanced descriptions, a stat row that comes from one modifier shows P or S for a prefix or suffix, and the roll range of its tier, for example 41–60, taken from the copied text (#250).
- The price trend of an item traded on the Currency Exchange has a line that names its source and when the prices were loaded, for example "Currency Exchange via poe.ninja · updated 14:05"; a load from an earlier day shows its date. In all ten languages (#252).
- Price check: each stat row offers the item's value and, with advanced descriptions, the worst roll of its tier under its boxes; a value you pick is remembered for that stat and can be forgotten in the row or in Settings > Price check. In all ten languages (#255).

### Changed

- The macOS guide says what a successful start looks like (the menu-bar icon), what to do when the permission is switched off or the app closes after the grant, that Rectangle, Spectacle and Secure Input can take hotkeys, what Control + Option + D does, that the macOS package is the one to use with CrossOver, how to set the window title through Open in Browser, the game display mode, and that another ad-hoc signed program with the app's identifier could use its permission. What was not tried on a Mac is marked (#245).
- The interface is smaller and starts with fewer waits: its start-up script is about 98 KB smaller (the unused Vue template compiler is gone), its style sheet 37 KB, and 345 KB of unused icon fonts are no longer shipped. The interface texts and the game data files are loaded together instead of one after another (#230).
- Prices are downloaded once at start when the core currency is not the default one (they were downloaded twice), the trade site's lists are no longer downloaded again on a language change, and saving the settings no longer rebuilds the whole configuration in the interface (#230).
- OCR fallback: a screen read of a 1920x1080 game window takes about half the time. The app finds the tooltip in the image as it is and reads only that area enlarged, instead of the whole window enlarged, and the log has a line with the capture and recognition times of each read (#227).
- OCR fallback: an item read from the screen is price checked at once, without the review step in between. The result says that it was read from the screen, and a "Review text" button shows the recognized text to correct and search again. The review still comes first when no item can be read from the text (#223).
- Changes of Exiled Exchange 2 now come from its `master` branch, the one it releases from, and no longer from its unreleased `dev` branch. The fork holds everything of both branches up to 2026-12-11 (#217, #219).
- When no prices could be loaded for the selected league (usual on the first day of a league, when the price service has none yet), the price check window shows "No price data" with a tooltip, instead of nothing. Searches on the trade site are not affected (#216).
- An item copied in another game language now says "The game and the app use different languages", names both languages, and a Settings button opens Settings > General (#213).
- Text that is not an item now says "This text could not be read as an item" and tells you to press the item hotkey again, in all ten languages. "Reload fallback data" is now "Update item data", and it shows once for the list of unrecognized modifiers, not on every line (#213).
- Trade site errors no longer start with "Error:", show their advice as plain text, and the "Browser" button now reads "Open in browser" (#213).
- The OCR review shows the recognized text in the monospace face under a "Recognized text" label, in a box that fills the free height, so the Continue button stays in view at large font sizes (#213).
- The price check's Hidden toggle shows how many stats it holds, for example "Hidden (2)". The Hidden and Mods toggles explain themselves in a tooltip, and maps and waystones get their own tooltip for the Explicit toggle (#213).
- Item search: an empty or too short field now says "Type at least 3 letters of an item name." instead of "Too many items found", and the Select buttons no longer look disabled until you hover (#213).
- The General settings are grouped under four headings (Interface, Item reading, Game files, Overlay window), the language and trade site lists show their full text, the Thai entry reads ภาษาไทย, and the Client.txt checkbox sits next to the log file path (#213).
- In the Hotkeys settings a field waiting for a key has a border and says "Press a key", only keys that cannot be cleared are red when empty, and Map check and Item info share one row (#213).
- The buttons over a widget (hide, edit, move, delete) are easier to read on a bright game scene, and the inactive move handles have a light edge. The Move button reads "done" while a widget is being moved, and the delete button says "hold to delete" (#213).
- Every button of the overlay menu has a name for screen readers and a tooltip. A widget without a title is named by its type and number, for example "Stopwatch #12". The "..." button is called "More widgets" (#213).
- The paste box in the overlay menu says "Paste the item text here (Ctrl + V)", with Cmd + V on macOS, and the button under it says "Price check". The "ready" notice names the overlay key and the price-check key (left out when not set) and stays for 4 seconds instead of 2.5 (#213, #237).
- Stopwatch: the "paused" badge no longer covers the seconds, and the play/pause and reset buttons have a hover title (#213).
- XP tracker: the Exp and Over values are lighter red and green and easier to read. The "Exp" and "Over" labels can be translated, and the help text says "In short" instead of "TLDR" (#213).
- Map check: a "Modifiers: N" row above the list shows how many modifiers the map has (#213).
- German uses "du" everywhere, and the German label of the "log item to CSV" hotkey now says what it does. The item level column header of the trade results is short in German, French and Spanish (iLvl, Niv. obj., Nv. obj.) (#213).
- The documentation site fits phone screens: the sidebar sits above the page and wide code blocks scroll (#213).
- When a search has to wait because of the trade site's search limit, the price check shows a neutral "Search limit reached" box that counts down the seconds, with Retry disabled until the count reaches zero, in place of the red "request failed" box with a fixed number. The same box is shown when the site answers with a wait time. The countdown never starts a search by itself. The texts of the "Rate limiting" tab can be translated. In all ten languages (#236).
- OCR fallback: when no item text was copied, the price check window says so in a quiet box that tells what to do, with a Settings button that opens Settings > General (the button does not turn OCR on). The "press the same hotkey again" notice and "Reading the item from the screen" (now with a spinner) use the same box, OCR errors use the error box, and an item read from the screen no longer offers "Update item data" for a modifier that was not recognized. The OCR messages are in all ten languages (#237).
- Settings: Save is the highlighted button and "Unsaved changes" shows at the bottom while the window holds a change that is not saved. A hotkey that two actions share is red, with a tooltip. The key field beside the Ctrl and Alt buttons takes the key alone, whatever else is held, and `F12` says in the field that it cannot be used. The Hotkeys page explains the price check keys and the Map check / Item info key in a line under each, and the Debug page says what the log is for and shows a check mark after Copy log (#237).
- Price check: the league name in the title bar has a caret and a tooltip, because it is a button. The exchange rate, the Trade buttons and the status dots of the listings have tooltips, a right-click on Trade shows "Copied" for a second, and listing times such as "4 min. ago" follow the app language (#237).
- Widgets: the Item info buttons say in a tooltip where they go and which key is bound to them, and text that is not an item shows "This text could not be read as an item" instead of nothing. Map check says how a click marks a modifier, in a tooltip and in a line that shows while the profile has no mark. While Client.txt is not read, the XP tracker shows its numbers in grey with a line that says why and a button that opens Settings > General. (#237).
- Trade site errors say what happened and what to do, in all ten languages. A web page instead of data, a status that is not OK, a 429 without a wait time and a failed league list each get a cause and a next step in the existing error boxes, instead of "Unexpected token ... is not valid JSON". The app still never searches again by itself (#239).
- Documentation site: page and section titles are larger than the headings below them, the download page has one table with the download links, and the home page has a download link under its first paragraph (#240).
- The documentation site has a "Skip to content" link for keyboard users, descriptive text for its pictures for screen readers, and a title and description that show when a link to a page is pasted into a chat or forum (#240).
- The results header shows the listing type from the moment you search, also while the list loads, and names a currency other than the default. The button's tooltip lists everything it holds: listing type, currency, listed-since time and league. While the list loads the button cannot be used (#241).
- macOS: when the Accessibility dialog comes back after a minute, it now has a **Restart** button (the likely fix when the switch is already on). After a restart that still has no permission, it goes straight to the advice to remove the app from the list and add it again. It no longer says the app starts by itself, it tells you when the app does not run from the Applications folder, and the app's log has a line with how the check ended (#242).
- Price check: stats that add skill levels start at the item's value, for example 3 for +3, instead of one level lower (#251).
- The price check's filter for unrevealed modifiers (the "Desecrated Prefix" and "Desecrated Suffix" lines) is named "Unrevealed Modifiers", as on the trade site, instead of "Veiled". In all ten languages (#251).

### Removed

- The "Show price prediction" checkbox in the price check settings is hidden, because the feature does nothing in this version (#213).

### Fixed

- Stash search: the "Map rolling" widget starts with `"Ignited Ground"` in place of `"Burning Ground"`, which is no modifier text since game version 1.0 (the modifier is "Area has patches of Ignited Ground"). A saved widget that still has the shipped text is changed too; searches you wrote yourself are not touched (#232).
- Map check settings: the list now has the seven area modifiers that share their text with another stat (37 texts): additional Abysses, Essences, Shrines and Strongboxes, and the Experience gain, Gold found and Rarity of Items found of a map. They were missing from that list, and a mark on 17 of the listed texts made the map check say that the wording of some stats has changed (#232).
- Corrections to the fixes of #228, #229 and #230, found by a second review before any release. A damaged OpenCV part of the OCR files no longer stops item text from being read (only the Heist gem lookup needs it), and an OCR worker that cannot start is tried again after 30 seconds instead of on every key press. Settings sent in quick succession are applied in the order they were sent. A setting saved in another window at the same moment, a league list that answers after a newer one, and a core currency changed during a price refresh that then fails no longer leave an old value behind (#231).
- An item or base type name whose internal lookup key matched another record's stopped the item from being read ("item.parse_error"); such a name is now treated as not found (#230).
- OCR fallback and Heist gem lookup: when the OCR worker crashed, every later press waited without end. The press now fails with a log line and the next press starts a new worker; a language that cannot be loaded is logged (#228).
- The game's "show advanced item descriptions" key from the game configuration file was not known when the hotkeys were first registered at start, so the copy key used Alt until the settings were next saved (#228).
- Reading `Client.txt`: a read that was under way when the log path or the setting changed left an error behind, and a failed read stopped the reading until the app was restarted (#228).
- The log shown in Settings, Debug keeps its newest 200,000 characters instead of growing for as long as the app runs (#228).
- Settings: Save writes the settings file at once. The file was written only when the overlay next lost focus, so quitting right after Save could lose the change (#229).
- The hotkeys of a deleted widget (stash search, stopwatch) stayed active until the next settings save or restart (#229).
- Price check: an error of an earlier search that arrived late replaced the results of the newer search (#229).
- An item copied from a Thai game client while the app uses another language now gets the "different languages" message instead of a parse error (#229).
- The league list is loaded again when the language or the preferred trade site changes; before, it stayed that of the old site until a restart (#229).
- A refused download of the trade site's stat and item lists shows its HTTP status instead of an unreadable error (#229).
- Smaller fixes: the library widget uses the profile now selected in the settings, turning an experimental feature on no longer stores it twice, and a Heist gem read without a match or a Filled Coffin without a readable modifier no longer stops with an error (#229).
- OCR fallback: a modifier, property name or base type with one or two misread characters was not recognized. Such a text is now corrected from the item and modifier data when exactly one known text is that close, and marks stuck to a word no longer hide an item name (#226).
- OCR fallback: the screen read returned all text of the game window, so chat lines, the area name and other panels ended up beside the item's lines. It now keeps only the text of the item tooltip, which it finds by the centred lines the game draws it with (#225).
- OCR fallback: in a game window less than 1600 px tall the screen read missed item names, and the app did not understand the capitals the game draws its tooltips in, so it found no item or searched without the modifiers. The image is now doubled in size before it is read, and recognized lines are matched whatever their case and without the stray marks around them (#224).
- OCR fallback: the window with the recognized text closed as soon as the pointer moved towards its button. When that text is shown because no item could be read from it, the overlay now takes the focus; `Esc` or a click on the game goes back (#223).
- macOS with GeForce NOW: without Screen Recording permission the app waited for a window titled exactly "Path of Exile 2" and never appeared over the GeForce NOW window, which is titled "Path of Exile 2 on GeForce NOW". The app now sees that the GeForce NOW app is running, without any permission, and uses that title; if GeForce NOW starts later, the app restarts itself once (#222).
- macOS: on a Mac where the app had no Accessibility permission yet, 0.17.0-beta.2 and 0.17.0-beta.3 started with nothing on screen, because the permission dialog was asked for before the app was ready. The dialog now shows, and a start that fails shows an error and quits (#220).
- The font size setting is kept between 10 and 30 px; typing 0 or leaving it empty no longer makes the interface unusable, also for a setting saved by an earlier version. You can type a size such as 14 digit by digit (#213).
- The Trade button of the price check is shown in the app language. It read "Trade" in every language (#235).
- Three tips are gone because they described controls the app no longer has: the tier numbering setting, the "Fill Iron" button and a "Pseudo" button that opens the trade site. The tip about keeping the price check open now names the hotkey as the settings do, "Open without auto-hide", in all nine languages that have tips (#235).
- Settings > Item info no longer shows the note about FilterBlade in languages where the FilterBlade hotkey is not offered (#235).
- The Russian label of the price check's Hidden toggle read "свойство" (property), and the Traditional Chinese tooltip for Craft of Exile read "已褻瀆" (desecrated); both now say what the control does. Japanese, Korean and Russian got the missing Craft of Exile tooltip (#237).
- Jewel modifiers that are only a name, such as "Legacy of Gold" or the keystone name "Oasis", were not recognized when the item was copied without advanced descriptions or read by OCR. They are now found like in the advanced copy (#244).
- A search you replaced before it was sent, for example by price checking another item or changing a filter, no longer uses up one of the trade site's allowed requests, so the new search no longer waits behind it (#244).
- Settings, Debug: after the interface lost its connection to the app and connected again, the log showed every line twice, and it kept growing in memory without a limit. The log is now shown once, and only its newest 200,000 characters are kept, as the app already did (#244).
- Settings changed in the moment the connection between the interface and the app dropped were not written until the next change, so the old settings stayed in the file and the hotkeys stayed as they were. They are now written as soon as the connection is back, unless settings were saved in another window in the meantime; those are then kept (#244).
- Settings > Price check: after a change of the app language, the names of the base currencies (Exalted Orb, Chaos Orb) stayed in the old language for up to half an hour. They now change with the language (#248).
- Item text copied without advanced descriptions, or read from the screen by OCR: the main modifier of the Timeless Jewels Undying Hate and Heroic Tragedy (for example "Glorifying the defilement of N souls in tribute to Kurgal" with the lines below it) was not read, so it was missing from the search. It is now read as one modifier (#249).
- Item text copied without advanced descriptions, or read from the screen by OCR: a modifier of two lines whose first line is also a modifier by itself was read as its first line only. For example "Area contains a Summoning Circle / Area contains 7 Reactivation Runes" on a waystone lost its number of runes and left the second line unknown, and the rarity modifier of body armour and gloves ("7% increased Rarity of Items found / Your other Modifiers to Rarity of Items found do not apply") was read as the plain rarity modifier. They are now read as one modifier, in all languages (#254).
- Retry Item in the price check no longer starts a search; it only checks the item once more, and the "Update item data" button does not start one either (#255).
- Choose file on a second image strip adds the picture to that strip, not to the first one (#255).
- When the app cannot read its settings at start, it shows "Exile Emporium could not start. Restart the app. If this message stays, report it with this detail: ..." instead of an empty window (#255).
- Turning off reading of Client.txt no longer takes the XP tracker out of the overlay menu; the tracker works without the log (#255).

## [0.17.0-beta.3] - 2026-12-11

### Added

- A thin outline shows which button or link has the keyboard focus (#204).

### Changed

- The item and stat data is the game's data for Path of Exile 2 version 1.0, in all ten languages, taken from Exiled Exchange 2 (#209).
- A search with no result now says what to change, and running searches and league loading show a spinner (#203).
- The status dot, the ? after a price and the seller count of a listing have hover titles, and an offline seller is shown as a hollow ring (#203).
- Checkboxes, radio buttons and switches report their state to screen readers, and the three radios of each map check row are named Warning, Danger and Good (#204).
- Faint texts in the price check filters (placeholders, source tags, the fire chip, the off state of a toggle) are brighter and easier to read (#204).
- Buttons show hover, pressed and disabled states, and Search is the primary button of the price check (#205).
- The settings window slides in faster, and with the system set to reduce motion the app's animations are off (#205).

### Fixed

- The "Gone" badge now shows on sold listings when the seller column is on (#203).
- The map check shows long modifiers in full, wrapped onto several lines, instead of cutting them with an ellipsis (#206).
- A new notepad no longer opens on top of the widget menu, and the two default stash searches no longer overlap. Saved positions are unchanged (#206).

## [0.17.0-beta.2] - 2026-12-11

The first release under the name Exile Emporium.

### Added

- The About page credits Exiled Exchange 2 and Awakened PoE Trade, and says that the app isn't affiliated with or endorsed by Grinding Gear Games (#189).

### Changed

- The app is now called Exile Emporium. It has its own app id, installer and settings folder (`exile-emporium`). On its first start it copies the settings of Exiled Exchange 2 once and does not change them (#188, #189).
- On macOS and Windows, a copy of 0.17.0-beta.1 is not replaced by Exile Emporium through its own update, because the app id changed (read from the updaters' code, not tested). Download the new package and remove the old app (#188).
- The repository is now `foo-l/Exile-Emporium`, and the documentation is at <https://foo-l.github.io/Exile-Emporium/> (#190).
- Every release file has one name style, `Exile-Emporium-<version>...`. The block map of the macOS zip no longer has dots in its name (#191).
- The app icon is the game's Divine Orb, in place of the Perfect Jeweller's Orb that upstream's app uses (#198).
- macOS: when the Accessibility permission is still missing after a minute, the dialog at start now says what to do if the switch is already on: quit and start the app again, and if it still asks, remove Exile Emporium from the list and add it again. The dialog also gives the name the list has on macOS 27 (#199, #200).

## [0.17.0-beta.1] - 2026-12-11 [YANKED]

Yanked because it carried another project's name and app id: the release and its files were deleted on 2026-12-11, and its tag stays. Its notes are kept in [`maintainers/archive/release-notes-v0.17.0-beta.1.md`](maintainers/archive/release-notes-v0.17.0-beta.1.md).

Changes on top of Exiled Exchange 2 0.16.3, and upstream's unreleased `dev` branch up to `42a2b79f` (numbered 0.16.4 there).

### Added

- Experimental automatic updates on macOS. The app is signed ad hoc, without an Apple Developer ID, and installs updates from the zip of each release. Tried once, with a test build on an Apple silicon Mac; not yet with a GitHub release (#127).
- Experimental screen OCR, off by default: when copying the item text fails and OCR is on, the next press of the item hotkey reads the screen, and the result is shown for review (#7, #93).
- A bundled OCR model for every app language, Thai included; only the chosen language plus English is loaded (#8, #11, #65).
- OCR text is split into sections and parsed with its modifiers (#54).
- Manual entry of item text, and a choice of item copy modes with diagnostics (#1, #5).
- Automatic targeting of Path of Exile 1, Path of Exile 2 and GeForce NOW windows; not yet tried in a live GeForce NOW session (#10).
- When no game window is open at start-up, the app looks again every five seconds and attaches when one opens; not on Linux Wayland (#61).
- A hint when the clipboard path fails that experimental OCR is available, with guidance for the detected system and GeForce NOW; the GeForce NOW guidance is not yet tried in a live GeForce NOW session (#7).
- macOS Accessibility and setup guidance (#2).
- A setting for the key that opens chat in the game (#69).
- A setting to open magic items on the "Base item" filter (#70).
- A hint that a private league needs a sign-in to the trade site (#78).
- The count of unrevealed modifiers as an editable filter (#49).
- Every package includes the licence texts: this app's MIT licence, the third-party notices, the licences of the bundled npm packages, the OFL of the Exo 2 font, the CC-BY-4.0 text for the Font Awesome icons, and the notices of the libraries inside the OCR runtime (#145, #186).

### Changed

- One press reads the clipboard or the screen, never both (#93).
- The item hotkey presses plain `Ctrl + C` by default, as upstream's current code does. The former default, `Ctrl` + the show-mods key + `C`, stays as the item copy mode "Advanced descriptions"; a config saved with that mode keeps it (#183).
- The item hotkey reads the clipboard once per press, after a wait you can set in General settings ("Clipboard read delay", 150 ms by default), following GGG's developer policy. "Restore clipboard" is removed: after a price check, a chat command or a stash search, the clipboard holds the text the app put there (#115).
- The Heist gem hotkey reads the screen only while experimental screen OCR is on (#123).
- The installed app is smaller: lint tools are no longer packaged with it (#136).
- Trade results, bulk results, the price trend and the price prediction appear without the 900/800 ms delay (#72).
- The three price files are requested together, and start-up no longer waits for the trade site's lists (#73, #77).
- The OCR worker starts with the first recognition, or at start when OCR is on, so the app uses less memory with OCR off (#74).
- Auto-detection needs the game's name as the whole window title (#57).
- The search range percentage also applies to item text without roll ranges (#66).
- Unrevealed prefix and suffix counts are sent with the total (#67).
- The Italian OCR model is removed; a saved Italian OCR language falls back to automatic. Italian comes later as one complete phase (#63).
- The About page links to this fork (#59).
- Upstream `dev` merged up to `42a2b79f`: the last merge adds the item classes Tower Shield, Targe and Crest Shield, and pictures on the price check page of the documentation (#48, #177).
- The documentation site is sorted into Get started, Features, Troubleshooting and Reference, with new pages for Windows, Linux and GeForce NOW setup, every setting, and what the app reads, writes and contacts (#158 to #160, #162).
- The packages name the fork's contributors as their publisher, no longer upstream's author (#185).

### Removed

- The Friz Quadrata font is no longer in the packages: no licence allowed redistributing it. Cyrillic text, the Russian interface included, is shown in the system's sans-serif font (#185).

### Fixed

- With a window title set by hand that is also part of the app's name, "Exile" for example, screen OCR could read the app's own overlay instead of the game, and window detection could count the overlay as a game window; the app's own windows are now left out (#180).
- Two settings changes saved close together could leave the older one in the saved config; saves are now written in the order they were made (#119).
- A save that failed midway, on a full disk for example, could leave the saved config cut short; the config is now replaced only after the new one is completely written (#143).
- When reading the game's log file, a line of a long log could arrive in two pieces or with broken characters, and after the file was emptied no new lines were read until it grew back to its old size (#148).
- The 7-day price graph was not drawn in built versions (#75).
- **Reload fallback data** said "No new data found" when the download had failed, and ignored new items unless new stats arrived with them; it now says that loading failed, and keeps the new items (#168).
- The price trend stayed empty when the price files arrived after the item was shown (#84).
- After **Allow reading of Client.txt file** was turned off and on again with the same log path, the log was not read until the app restarted (#165).
- A library session name with `../` or a folder in it wrote the CSV file outside the output folder; such a name is now refused, with a message in the log (#149).
- With a saved config that could not be used, the overlay never started; it now starts with the defaults and keeps the file (#79).
- A saved config without a version number skipped every settings upgrade and was then saved over; the app now starts with the defaults and keeps the file (#138).
- The advice under the trade site's "Query is too complex" error named a setting that no longer exists; it now says to use fewer filters or to sign in with the built-in browser (#175).
- The client-log file lost the first events written after it was opened; they are now kept (#150).
- Lines written at the same moment to the client-log file or to an Item Data session file could land in the wrong order; each line now waits for the one before (#170).
- The client-log file was not written on a new install until an Item Data session had created the output folder; the app now creates the folder (#163).
- A config saved by upstream Exiled Exchange 2 with a version number this fork also uses (37 or above) skipped some of this fork's upgrades and lacked settings such as screen OCR; it now gets every missing setting, with screen OCR off (#139).
- On macOS the app now starts after the first-run Accessibility prompt (#55).
- With Chaos Orb as the core currency and no chaos rate in the price data, exalted amounts were labelled chaos, and with no usable rate prices were converted at a made-up rate; prices now show the currency of the rate used, or stay in divines (#151).
- A new install showed the map check notice about outdated marks, because three default marks were Path of Exile 1 modifiers; they are no longer in the defaults (#169).
- Input-hook listener errors are logged instead of stopping the app (#51).
- On Linux, the app waits 150 ms after opening chat before typing a chat command; not yet tried on Linux (#52).
- After a switch of league or core currency whose price download failed, trade results still showed listing prices converted with the old prices; they now show none until the new prices load (#152).
- Empty augment sockets, French modifier headers, and augment search with 40 from 20 and 1 (#50, #68, #71).
- Four small fixes from the upstream issue audit (#53).
- In the client-log file, the character name of a death event started with `: `; it is now the name alone (#167).
- Trade listings priced in greater or perfect orbs, such as a Greater Exalted Orb, showed no converted price; they now show it (#153).
- After the trade site's rate limit is hit, trade searches wait for the restriction time it sends (also from `Retry-After`), not only one rate limit window (#116).
- When the trade site has counted more requests than the app, the app now counts all of them, not about half, so it does not go over the limit (#117).
- On a Divine Orb, opening the Exalted Orb tab of the bulk results showed an error instead of the offers (#154).
- Starting the app with `--listen` and no value stopped the built-in server, so the overlay never loaded; the flag now keeps the default address (#164).
- A missing or malformed rate limit header from the trade site could freeze the overlay at the next search; that limit is now skipped, and the current limits stay only when the response has no usable limit (#118).
- On macOS and Linux, an image imported from a file named like `shot.png?1` was not shown in the image strip (#141).
- Some rolls were shown one step too low, for example 2.06 attacks per second for a weapon with 2.07 (#155).
- With screen OCR on, a browser tab whose title contains the game's title, such as a trade site tab, could be read in place of the game window; the window with exactly the game's title is now used first (#161).
- German items with a dexterity requirement could fail to parse (#142).
- A new install, or a saved league that has ended, selected "Standard" when the trade site listed the challenge league first, as it does since the game's 1.0 release; the challenge league is now found by its name (#184).

### Security

- The local server makes a key at every start and asks for it, as a cookie and from the same origin, on the WebSocket, `/config`, `/uploads` and `/proxy`; the proxy no longer forwards the page's cookies (#56, #87).
- The OCR archive is unpacked by an extractor that refuses links and paths outside its folder (#85).
- Dependency updates, and npm overrides for `tar` 8 and `minimatch` 11 in `main` (#47, #86).

Earlier changes are in [upstream's releases](https://github.com/Kvan7/Exiled-Exchange-2/releases).

[Unreleased]: https://github.com/foo-l/Exile-Emporium/compare/v0.17.0-beta.8...master
[0.17.0-beta.8]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.8
[0.17.0-beta.7]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.7
[0.17.0-beta.6]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.6
[0.17.0-beta.5]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.5
[0.17.0-beta.4]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.4
[0.17.0-beta.3]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.3
[0.17.0-beta.2]: https://github.com/foo-l/Exile-Emporium/releases/tag/v0.17.0-beta.2
[0.17.0-beta.1]: https://github.com/foo-l/Exile-Emporium/tree/v0.17.0-beta.1
