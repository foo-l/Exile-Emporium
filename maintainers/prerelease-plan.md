# Pre-release plan: the experimental line v0.18.0-beta.N

The plan for the experimental phase that [`roadmap.md`](roadmap.md) lists after v0.17.0. It was written on 2026-12-11 from an interface review and from feature research. Product rules are in [`AGENTS.md`](../AGENTS.md); the release procedure is in [`release.md`](release.md); the current state is in [`status.md`](status.md).

The review read `master` at `6928025e` (merge of #187), before the rename to Exile Emporium. On 2026-12-11 this plan was compared with `5873f0ae`, the version commit of 0.17.0-beta.2: of the source files it cites, only `PriceCheckWindow.vue` (two lines fewer after line 452), `LoadingAnimation.vue`, `about.vue` and the English strings changed (#189). Line numbers are those of `6928025e`. Paths under `renderer/src/web/` are written from that folder.

## 1. What this phase is

The experimental phase is a second release line, v0.18.0-beta.N. It carries the interface fixes of the review below and, after them, the small features that passed the policy check. The normal line stays v0.17.x and takes nothing from this line until a plain v0.18.0.

The look does not change. The owner's instruction for the review was "keep the same feel but improve": no redesign and no new visual identity.

What "experimental" means for a user:

- A beta is a GitHub pre-release. It is never the latest release. The download page and `README.md` keep naming the normal release (section 6, "Before the first tag").
- Nothing in it has been run against the game unless the "Tested" table of its notes says so. The changes have unit tests and e2e tests with a stand-in for the main process.
- A feature that first appears in a beta can change or go away in the next beta. The public-surface rules of `release.md` start with the plain release that carries it. *(Proposed here; it needs a line in `release.md`.)*
- A beta may add settings. It does not change the meaning of an existing setting, so that the normal release still loads a config that a beta saved. *(Proposed; going back was not tried.)*
- Translations of new texts are written without a native reader until the owner decides otherwise (section 7).
- A new feature that adds a request, stores data on disk or reads a new file ships off by default, with a setting, and is listed in `docs/reference/what-the-app-reads.md`. Interface fixes have no switch.

## 2. Interface review

### How it was done, and its limits

- 175 screen states were captured through the e2e fake host: Chromium on macOS, 1600 x 900, scale 1, English, some screens in German, Russian and Japanese, root sizes from 10 to 48 px. The captures are not in the repository and show the old name.
- Three reviews with three design guides: impeccable (critique 25 of 40, audit 11 of 20; it ran in a single context), taste-skill 2.5.1 used as a review lens, and the rule set of ui-ux-pro-max. Contrast ratios were computed with the WCAG formula from `renderer/tailwind.config.js`.
- A study of the game's own interface and of the official trade site, from 15 reference images and public stylesheets. No game image is in the repository.
- The three reviews were merged into 36 findings, ranked by impact. A second reviewer then checked each one against the code, the built stylesheet, the language files and the captures: 9 confirmed, 25 confirmed with a correction, 2 left to the owner. The table below holds the corrected form.
- Limits: nothing was run in the real overlay window over the game. Not captured: the open list of a native select, the tray, system permission prompts, the content of the built-in browser, a real OCR run, hover, pressed and focus states of most buttons, six of the nine other languages, hi-DPI, and Windows or Linux font rendering. No proposed change was tried out.
- Since the review: the rename (#188 to #190). UX-24, the Grinding Gear Games statement inside the app, is done: the About page shows it since #189. Its string and `app.based_on` exist in English only and are part of step 31.

### What to keep

- Three dark blue-grey steps and nothing else: `gray-900` for title bars and fields, `gray-800` for the window body, `gray-700` for controls, one 4 px radius. The windows are opaque and body text is 10.6:1.
- Fontin SmallCaps as the one interface face, with a plain sans only where digits or raw text are read fast.
- The density: price, filters and 20 listings in one 28.75rem column, with no scrolling in the normal case.
- The price check docks beside the game's stash or inventory panel (0.616 of the screen height) and marks the checked position.
- Colour carries game meaning only: rarity, element, tier. Flat chrome of the app's own, with Font Awesome icons and no frames, plates or logos.
- The listing table: a fixed height of 20 striped rows, currency icons, relative times, compact badges.
- One error box pattern with its actions on the right, and the raw item text under a parse error.
- Widgets whose actions appear only on hover, and a delete that needs a held press.
- Settings that apply only on Save, with the hint directly under each setting.
- The OCR wording: "experimental", the player's system, what the app will read, the same hotkey, and a review before pricing.
- The docs site: plain copy that says what was and was not tested.

### Confirmed findings

Effort: S is a few lines in one to three files; M needs logic, several files or many strings; L is larger than M. "Step" is the step of section 5.

| Id | Screen | Problem | Change | Effort | Step |
| --- | --- | --- | --- | --- | --- |
| UX-01 | Every window, nine languages | Texts the fork added are English in every other language, first of all the copy-failed and OCR notices. Recounted on `5873f0ae`: English has 528 keys; missing are 82 (es, fr), 85 (de), 101 (cmn-Hant), 121 (pt), 134 (th), 149 (ja), 151 (ru), 181 (ko); 81 are missing in all nine, 19 of them OCR keys. `i18n.ts` falls back to English with warnings off. Plain words such as Save, Cancel, Search, Retry and Browser are used as keys and exist only in the Russian file. | A spec that records today's gaps per language and fails when a gap is added. Add the plain words to the English file so the spec sees them. Translate in batches: first the 27 keys of the OCR, copy mode, clipboard delay and wrong-language texts; then the plain words; then the rest, fork-only keys before upstream's. | M first batch, L all | 1, 31, 32 |
| UX-02 | Every window | `App.vue` removes every focus outline. The custom checkbox, radio and toggle are plain buttons without a state. The renderer has one aria attribute. | A 1 px `gray-400` outline on `:focus-visible` for buttons, links and `[tabindex]`, inside the `#app` block, with `outline-offset: -1px`. Text inputs keep their border change. `role` and `aria-checked` on the three controls; a label on radios without text. | S | 4 |
| UX-03 | Price check, filter rows | Faint texts: the "Fire" chip 1.24:1, the min and max hints 2.17:1, source tags and the toggle-off icon 2.99:1, the "pseudo" tag 2.79:1. | Element chips on `gray-900` with `text-red-400` for fire (6.68:1); placeholders and source tags `text-gray-500`; pseudo tag `bg-gray-700 text-gray-300`; toggle-off icon `text-gray-500`. | S | 7 |
| UX-04 | Price check, results | A running search shows `...` at 2.99:1. A search with no result shows "Matched: 0" and empty rows, with no advice. "Loading leagues" has an info icon. | The spinner the title bar already uses, in both places. When the total is 0, one centred line in the first padded row: "No listings match. Untick a stat or widen min and max." No "end of list" line: the list stops at about 10 grouped rows by design. | S | 9 |
| UX-05 | Price check, results with the seller column | Bug: inside the seller cell the "Gone" badge has `v-if="!showSeller && result.gone"`, which is never true there. | First a Playwright `test.fail` with a `// bug:` line, then the fix in its own PR: `v-if="result.gone"` with the classes of the other badge. | S | 2, 3 |
| UX-06 | Map check | Long modifiers are cut with an ellipsis, with no tooltip. The tail of the sentence decides whether the map is safe. | Remove `truncate` and set line-height 1.15, so a long modifier wraps. | S | 13 |
| UX-07 | Price check, game and app in different languages | The error offers one button, "Reload fallback data", which cannot fix it. Nothing says where the language is set. | A "Settings" button that opens Settings > General, and new wording without the app's name: "The game and the app use different languages" and "The game is in {0}, the app in {1}. Choose the same language in Settings > General." | S | 10 |
| UX-08 | Price check, copy failed and OCR states | The hint and the notice are bare paragraphs in an empty window. OCR errors are loose pink text. "Reading" shows no activity. The review hint is printed above an error. The GeForce NOW notice ends with internals. | Hint and notice in the window's quiet box (`mx-4 mt-2 rounded bg-gray-900 px-2 py-1`) with the info icon and a "Settings" button; OCR errors in the red error box; the review hint only with a draft; a spinner before "reading"; the GeForce NOW notice cut after "then retry with the same hotkey." | M | 27 |
| UX-09 | Price check, a second search within seconds | The app's own search limit shows as a red failure, "Error: Retry after N seconds", with a number that does not count down and an active Retry. The same box is in the bulk view. The rate limit tab is hard-coded English. | Pass the wait as a number through the trade API. A neutral box "Search limit reached" with a countdown and Retry disabled until zero, in both views. The tab's texts move to the language files. The countdown never starts a search. | M | 28 |
| UX-10 | Settings > General, font size | The field takes any value and `Config.ts` writes it to the root font size. 0 makes every size zero, and an empty field is saved as an empty string. | Clamp on write as the clipboard delay is clamped: 10 to 30, a non-number becomes 16; `type="number"` with `min` and `max`; the range in the label. | S | 16 |
| UX-11 | Settings > Hotkeys | A field that waits for a key looks like one that does not. Every empty optional hotkey is red. The asterisk has no legend. "Map check" and "Item info" are two rows for one key. German labels stretch the Ctrl and Alt boxes. | A focus border and the placeholder "Press a key" while focused; red only for a required key (the prop exists); rows aligned to the top; the legend "* cannot be cleared: it opens the overlay and these settings"; one row for the twin pair. | S | 18 |
| UX-12 | Price check, results | The status dot, the `?` after a price and the count such as "x 3" are explained nowhere. The offline dot is 2.57:1 and the states differ by hue alone. | Titles on the wrapper of dot and age (Online, Away, Offline, Instant buyout), on `?` ("No price note") and on the count ("{0} listings by this seller"). The offline dot becomes a hollow ring. | S | 9 |
| UX-13 | Item search widget | An empty field says "Too many items found". "Select" looks disabled until hover. | A state of its own for fewer than three characters: "Type at least 3 letters of an item name." Select gets its hover look by default. | S | 21 |
| UX-14 | Any widget, hover actions and move mode | The action panel is white text on a 40 % black veil (2.85:1 over a bright scene). Inactive move handles are dark on dark. Nothing says that delete needs a hold. | Veil at 75 % (10.4:1 in the worst case); a light edge on inactive handles; "Done" on the Move action while moving; the label "hold to delete". | S | 19 |
| UX-15 | Price check, error boxes | Text that is not an item is called a probable bug. "Reload fallback data" means nothing to a new user and repeats on every unknown modifier row. Trade errors print a hard-coded "Error:", put the advice in a box that reads as an input, and label the action "Browser". | Wording: "This text could not be read as an item", with help that says to press the hotkey again. The button becomes "Update item data" and shows once for the list. Trade errors, in the listing and the bulk view: no "Error:" prefix, advice without the border, "Open in browser". | S | 11 |
| UX-16 | Overlay menu | Icon buttons have no name. A widget without a title shows as `#12`. The paste box and the button under it carry the same sentence. | Title and `aria-label` on every menu button; the translated type name before the `#id` fallback; a placeholder "Paste the item text here" that carries the paste hint, and the existing "Price check" on the button; a title on the `...` button. | S | 20 |
| UX-17 | Every window, buttons | `.btn` has no hover, pressed or disabled rule. Search looks the same as Trade, which leaves for the website. | Hover, active and disabled rules on `.btn`. A class `.btn-primary`, declared after `.btn` (it would otherwise lose to it), with the `gray-500` border and `gray-100` text, on Search. | S | 5 |
| UX-18 | Price check, OCR review | The recognised text is shown in small capitals, in an unlabelled box of eight rows, with half of the window empty below. | `font-mono`, the face this window uses for raw item text; a visible label "Recognized text"; the box takes the free height. | S | 12 |
| UX-19 | Map check rows, two settings warnings | Text on `bg-orange-600` is 3.0 to 3.4:1: the warning rows of the map check and the warning before the built-in browser is turned on. | One of two variants, after the owner has seen both (section 7). The modifier text colour is set in `ItemModifierText.vue`, so it changes there. | S | 14 |
| UX-20 | Docs site at phone width | The sidebar stays a narrow column, text touches the edge, and the download page is wider than the screen. | Breakpoint classes in `Layout.vue`, with `px-4 md:px-0` so nothing changes from 768 px up. | S | 25 |
| UX-21 | Overlay, the "ready" notice | The card shows for 2.5 seconds each time the overlay finds the game window, and names no key. | One line with the two configured keys as keycap chips, keycap first; the price-check half is left out when that key is not set. Shown for about 4 seconds. | S | 20 |
| UX-22 | Price check, under the filter list | "Hidden" and "Mods" say nothing about what they show. "Hidden" replaces the list, so ticked stats leave the view. | The count in the label, "Hidden (3)", and a title on both toggles. For maps and waystones the toggle is labelled "Explicit" and needs its own wording. | S | 8 |
| UX-23 | Settings > Map check | The radios that mark a modifier are `display: none` until the pointer is on the row, which also takes them out of keyboard reach. The three column icons have no label. | `opacity: 0.35`, full on hover and on focus inside the row; titles and labels with three new strings. The owner sees the page first: it adds faint circles to a 136-row list. | S | 15 |
| UX-25 | Price check title bar and footer, stopwatch | Right-click on Trade copies the link, with no hint and no confirmation. Icon buttons have no name. The league name is a button that looks like a title. The Close title is hard-coded English. | Titles and `aria-label`s; "Copied" in the button for about one second; a caret and "Change league" passed in from the price check, because the title bar is shared with the settings; Close through a prop. The chip look for "Not Corrupted" is a separate owner decision. | M | 29 |
| UX-26 | Settings window, footer | Save is the weakest thing in the footer (1.36:1 against the bar). Closing with the x or pressing Quit drops every change without a word. | Save as `btn btn-primary`; a note "Unsaved changes" when the edited copy differs; a title on the x. The comparison leaves out the fields the app changes by itself. | M | 30 |
| UX-28 | Stopwatch widget | The "paused" badge lies on the seconds. Play, pause and reset have no name. | The badge rests on the widget's top edge, or below it when the widget is in the top row. Titles from the existing strings. | S | 22 |
| UX-29 | Settings > General, selects | Both selects are 6rem wide: the trade site shows as "DE.PATHOFE". The Thai entry is labelled with the Thai word for "language". | Remove `w-24`; label the option as the OCR list does. | S | 17 |
| UX-30 | Settings > General | About twenty controls in one column with one divider. | Four headings in the style the leveling settings already use, and the "Allow reading of Client.txt" checkbox next to the log path. | S | 17 |
| UX-31 | Overlay, new widgets | A new notepad lands on the menu. The two default stash searches overlap. | Notepad: same left edge, start at about 40 % of the height. Second stash search: beside the first, same height, x about 55. Saved positions stay. | S | 23 |
| UX-32 | German, French and Spanish strings | The item level column has a long header in German ("Gegenstandsstufe"), French and Spanish. German `library.log_item_key` is a wrong translation. German mixes "Du" and "Sie". | A short header in the three languages; the corrected German label; "Du" throughout. | S | 24 |
| UX-33 | XP tracker widget | The two values it exists for are 2.91:1 and 3.69:1. "Exp" and "Over:" are hard-coded English. | `text-red-400` and `text-green-400`; the labels in the language files; each language's help text quotes that language's label. | S | 22 |
| UX-35 | Settings window, motion | The window slides in for a full second. The app ignores the system's reduced-motion setting. Read from the code; not watched. | Slide of 0.2 s; one `prefers-reduced-motion` rule in `App.vue`. | S | 6 |
| UX-36 | Docs site | Titles are smaller than third-level headings. The download page lists the packages twice. The home page has no download link near the top. No alt text, no skip link, no share tags. | Heading sizes; one download table; a download line on the home page; alt text, a skip link and share tags with a plain title card. | M, in two or three PRs | 26 |

### Left to the owner

Not plan steps until the owner decides (section 7):

- **UX-27, dark popovers.** Popovers use the library's white theme inside the dark overlay. The change is small in code and is the one item that recolours a whole surface.
- **UX-34, help text face.** Settings help text is slanted small capitals, in a font without an italic face. Fontin italic would be a real italic with lower case; it changes the typographic feel of every settings page. Rewording "TLDR" is independent and can go with step 22.
- **The chip look for "Not Corrupted"** (part of UX-25): it changes the price check header at rest.
- **The variant of UX-19** and **the look of UX-23**.
- **Existing game art.** `renderer/public/images/item-display` holds 24 PNG files of the game's tooltip header and separator art, from upstream. No step adds art. Replacing them with a CSS header would change the listing tooltip.

## 3. Feature research

### Sources and limits

- Two rounds: one on 2026-12-10, recovered from that session's records, and one on 2026-12-11. Where they disagreed, the stricter verdict was kept.
- Sources: issues and discussions of upstream and of Awakened PoE Trade, Sidekick, the changelogs and sites of other overlays, Reddit, and GGG's developer docs and API reference.
- A second reviewer read GGG's docs and API reference at the source on 2026-12-11 and opened six demand links again; they matched. The other figures are as the research recorded them. Entries marked "Reddit only" have no confirmation elsewhere.
- Nothing was checked against the game after its 1.0 launch. The trade site and the wikis block scripts; that was not worked around.
- A standing risk, not tied to any one feature: the price check uses the trade site's `trade2` search endpoints, which are not in GGG's API reference. The docs say GGG supports only the resources of that reference.

### Features

Upstream numbers are written in words. "APT" is Awakened PoE Trade.

| Feature | Demand, as recorded | Verdict | Policy reason |
| --- | --- | --- | --- |
| Readable trade-site and league errors (HTML answers, 429, failed league list) | The highest volume: a Reddit launch thread with 3071 points where four comments quote the raw JSON error; upstream issue 910 (35 comments); APT issue 1968 | fits | No input and no read. GGG counts 4xx answers against the app and its users, so the app never retries by itself. The restriction time is already honoured (#116). |
| Listing type and buyout currency, visible and remembered | Reddit threads with 1306 and 857 points; APT issue 1669 (20 thumbs-up); upstream issue 580 | already there | Display and query options. Open: the active choice shows only on a button after a search. |
| Suggested price that resists price fixers, with an outlier cue | Mostly Reddit (1151 points); APT issue 1694 | fits | It uses the listings one search returned: no extra result pages, no seller blacklist. |
| Single-unit price for stackables, and Currency Exchange data as a second source | Reddit threads with 1052 and 651 points; APT issue 1694; upstream issue 988 | fits | GGG's digest is a documented public resource. It is hourly history: at most one call an hour, never shown as a live price, and a new host to disclose. |
| A visible switch between pseudo and exact stats; weighted or count groups | Reddit threads with 1679 and 681 points; upstream discussions 125 and 723 | fits | Query building only. Group size is capped before sending: a refused query counts as an invalid request. |
| One key from item to a trade search | Reddit thread with 1305 points | already there | One copy and one clipboard read per press. The standing risk above applies. |
| First-run guidance and "the hotkey does nothing" diagnostics | Upstream issues 338 (21 comments) and 432 (13); a 39-point comment in the launch thread | fits | It serves "the user knows what the app reads". Diagnostics use only what a press already produces; no read on a timer; no Screen Recording prompt for detection. |
| Game data for 1.0 | The game launched on 2026-12-11; upstream issue 961 | fits | Data arrives only through the upstream sync. |
| macOS: install without workarounds, and the native Mac client | Upstream issues 215 and 349 (20 comments); APT issue 1153 (25 comments) | fits | The parity rule asks for it. No claim before a run on the native client. A Developer ID is the owner's decision. |
| Linux Wayland: overlay and hotkeys | APT issue 1647 (64 comments); upstream issues 673 (40), 513 and 820 | fits with limits | No root input helpers, no detection through screen capture, no claim without a run on Linux. |
| Linux: reliable clipboard read | Upstream issues 926 (14 comments) and 902 | fits | Still one read per press: no polling of the clipboard. |
| GeForce NOW price check by OCR on the item hotkey | The most repeated platform request: upstream issue 133; APT issue 170 (22 comments) | fits | One screen read, on the press after a failed copy, off by default. The item search widget's gem key is a second screen-reading key that already exists. No GeForce NOW claim: never run on a live session. |
| GeForce NOW bridge (relayed text, or the interface served to the cloud PC) | Reddit tutorials; APT issue 1047 (14 comments) | fits with limits | A written evaluation first. Text enters only by the user's own paste. Reaching the local server from outside needs an authenticated tunnel. |
| Waystone and tablet pricing | Reddit thread with 855 points; upstream issues 1068 and 1011 | fits | Query options on the text of one copy. |
| Trust signals: verifiable releases, opt-in updates, a list of hosts, no login | Reddit only (comments with 70, 42 and 41 points) | fits | It fits "users know what the app reads". The host list is published in the docs; `README.md` lacks it. Paid signing is the owner's decision. |
| Campaign and leveling guide, cheat sheets | Reddit thread with 671 points; upstream discussion 831 | fits with limits | Display only, and the log is read only with the opt-in. The limit is upkeep in ten languages. A bundled sheet must be the project's own drawing. |
| Weapon DPS display and filters | APT issue 118 (14 thumbs-up); upstream issue 310 | already there | Query options. Missing: chaos damage in DPS. |
| Manual search, auto-search off | APT issue 314 (18 thumbs-up) | already there | Fewer requests. |
| Build-aware upgrade check | Reddit only: a thread with 2344 points and 507 comments | does not fit | Policy would allow it. The blocker is cost: Path of Building's engine on three systems, or a server. |
| Prices for panels the game will not copy (Ritual, Expedition, special tabs) | Reddit thread with 479 points | does not fit | Blocked by the fork's own rule: OCR only through the item hotkey, no separate capture action. Automatic and hold-to-scan designs break GGG's rule as well. |
| Stash valuation, wealth tracker | Reddit thread with 90 points and 104 comments | does not fit | GGG's API reference has no stash resource for Path of Exile 2, and GGG takes no new OAuth applications. |
| Sold-price history, or an estimate without a search | Reddit thread with 1151 points | does not fit | GGG publishes no sale data. An estimate needs the project's own data collection and a server. |
| Filter defaults and base-item pricing (rarity switch, requirement level) | Upstream discussion 511 (6 upvotes); APT issue 1450 | fits | Query options. Mostly there. |
| Better default search (tier minimum, exact roll, no range on +levels) | Reddit thread with 28 points; upstream discussion 1017 | fits | Query options and local settings. |
| Modifier tier detail | Upstream discussions 473 and 1063 | fits | From the text of the one copy: no second copy, and no write to the game's config file. |
| Listing comparison | Upstream discussions 370 and 391 | fits with limits | A listing against the checked item passes. Equipped gear is out of reach. |
| Trade whisper panel | Upstream discussion 375 (3 upvotes, 7 comments) | fits with limits | A panel on a log line sends nothing; one click sends one chat command. No automatic reply or invite. What the docs say about the log changes first. |
| Controller use | Upstream issues 872, 452 and 471 | fits with limits | A gamepad button is a manual press. No cursor move plus copy in one press. All three systems or none. |
| Price check of items linked in chat or pasted | Upstream issue 900 (8 comments) | fits | One copy, one read. Not tried with real chat-link text. |
| Filters for newer mechanics (desecrated, unrevealed, double corruption) | Upstream issues 1060, 618, 1058 and 1054 | fits | Query building. |
| Window or browser mode as a setting | APT issues 1668 and 803 (27 comments); upstream issue 673 | fits | The server stays on 127.0.0.1 with its per-start key. |
| Export, import and backup of settings | APT issue 478 (6 reactions) | fits | Local text only. Imported text is checked like the config file. |
| Regex presets or a builder | Reddit thread with 80 points | fits with limits | One click pastes one search. Never several pastes from one press. |
| Colour themes or a user stylesheet | Upstream discussions 1074 and 992 | fits with limits | No game interaction. No second built-in look. A user stylesheet only with remote loads blocked. |
| Copy the trade-site link | Upstream issue 451 (8 comments) | already there | Right-click on Trade. It writes the clipboard and reads nothing. |
| Notepad widget | APT issue 440 | already there | No game interaction. |
| Chat-command improvements | Upstream issues 367, 276 and 229 | fits with limits | One chat action per press. |
| Overlay that does not take focus | APT issue 1428 (9 thumbs-up) | fits with limits | No policy concern. It needs a run on each system. |
| Linux: right monitor, scale factors | Upstream issues 96 and 697 | fits with limits | It reads only the window rectangle. Not verifiable without the hardware. |
| Performance while idle; the Windows installer crash | Upstream issues 575 (35 comments) and 571 | fits with limits | No policy concern. Nothing in the fork has run on Windows. |
| League handling on launch day | Upstream issue 910 | fits | It only loads the league list; no retry loop. Partly there. |
| Stash tab scrolling with Ctrl + wheel | A 70-point comment in the launch thread | already there | One wheel step, one arrow key. Stopping at the last tab does not fit: it needs a screen read per step. |
| Map check additions (modifier count, auto-hide, dangerous pairs) | Upstream discussions 837 and 992 | already there | The same single read. The three additions are small and fit. |
| Currency rates widget | Upstream discussions 830 and 634 | fits | It shows data the app already holds. No added requests to the upstream maintainer's price service. |
| Edit the loot filter from a hovered item | Another overlay's repository (167 stars); Reddit thread with 81 points | fits with limits | Writing a filter waits for the owner's ruling on "game files". Reading one to flag a hidden item is a new file read to approve and disclose. |
| Price-check history, saved searches, alerts | Reddit thread with 169 points | fits with limits | A local history sends nothing. Alerts need background polling and are left out. |
| Listing age of my own items | Upstream issue 286 (12 comments) | does not fit | A tracker searches on a schedule, without a key press. One account-filtered search per press would pass. |
| Explain which mods drive the price | Another overlay's headline feature | does not fit | No policy issue. It needs a pricing model with data and hosting. |
| Steam Deck Gaming Mode | Upstream issue 297 | does not fit | No policy issue. The X11-only overlay cannot see gamescope, and there is no device to test on. |
| Map and session profit tracker | Reddit thread with 44 points | does not fit | Loot value needs repeated screen reads. Map time and deaths from the log would pass. |
| One app for both games | Weak, mixed | does not fit | No policy issue. It doubles the upkeep. |
| Crafting helper | Reddit thread with 29 points | does not fit | No policy issue. A large data project. |
| Exclusive fullscreen | Weak | does not fit | It needs code inside the game's rendering, against GGG's terms (7b, 7c, 7i). |
| Scan the whole inventory or stash tab | Upstream discussion 1012 | does not fit | Many inputs and many reads from one press. |
| Chained or automatic chat actions | Asked often enough for the app's FAQ | does not fit | GGG: invoked manually, one set function, one action per press. |
| What-if pricing (item editor) | Upstream issue 176 | already there | It changes the query only. |
| Search on empty prefix and suffix slots | Upstream issue 424 | already there | Query only. |
| Gold fee next to instant-buyout listings | No direct request | fits | The field is already in the response. No new request. |
| User-set network proxy | Upstream discussion 682 | fits with limits | Only as a way to reach the site, never around a rate limit, and no suggested proxy servers. |
| Linux packaging (Flatpak) | Upstream discussions 621 and 173; upstream issue 818 | fits with limits | Packaging only. A sandbox works against hotkeys and window attachment. |
| User-made widgets, plugins | APT issue 478 | does not fit | Third-party code in an app whose requests can carry the trade-site session. |
| Sign-in without the built-in browser | Upstream discussion 887 | does not fit | GGG takes no new OAuth applications and its API has no trade resource. A pasted session cookie is the pattern account thieves use. |

## 4. How new features look beside the game

From the study of the game's interface and the trade site. Details and measurements are in the study's working files, which are not in the repository.

1. **Take the game's meaning, not its art.** Rarity and line colours are data colours for item names, modifier lines and values. The chrome stays flat slate grey with 4 px corners and Font Awesome icons. No carved frames, gold plates, textures, globes, or GGG and game logos, and no new game art.
2. **Never look like part of the game.** The title bar carries the app's name or the league, never "The Market" or "Trade Market". No hint is drawn beside the game cursor or over a game panel: the game shows its own key hints there.
3. **One item grammar.** Name in the rarity colour, rows of grey label and white value, separators, modifiers, the state word last in red. Item-coloured text sits on a black or `gray-900` well, where it is readable; secondary labels on `gray-800` use `gray-500`.
4. **Colour by state.** Red only for errors, unmet requirements and corrupted. Green for success and online. Orange and yellow for warnings. A wait is neutral. Every request shows loading, empty, error and rate-limited as text, not only as a spinner.
5. **Placement by screen height.** Windows dock beside the game's side panel (0.616 of the height). A new widget starts in the free bands, the left or right edge between about 0.35 and 0.75 of the height, away from the globes, the skill bar, the boss bar and the map corner. Sizes are in rem.
6. **Reuse what players know from the trade site.** A MIN and MAX pair, "Any" as the neutral choice, P and S tags in the gutter of a modifier line. A price is an icon plus an amount with the unit always visible; a ratio is written `a : b`; digits that line up have one width.
7. **Keys inside the app's own windows.** One keycap component, keycap first and action after.
8. **Type that survives ten languages.** Fontin SmallCaps for names and short labels, the sans face for sentences and numbers. Capitals alone never mark hierarchy: five languages render in a fallback font without small caps. Every new label is looked at in the 28.75rem window in German, Russian and Thai, and nothing is below 12 px. Transitions stay at or under 150 ms. A new colour token (currency, gem, quest, corrupted, crafted, fractured) is added to `renderer/tailwind.config.js` when a feature first needs it.

## 5. The plan

Each step is one pull request from the latest `master`, with a row in [`history.md`](history.md). Rules for every step:

- Checks: the commands of `renderer/AGENTS.md` (lint, type check, unit tests, build, then e2e), those of `main/AGENTS.md` for a step that touches `main/`, and the docs build for a step that touches `docs/`.
- Vue components have no unit tests. A step that changes a component adds or extends an e2e test; a step with new logic adds a unit test.
- A step that adds or changes a visible text changes the English file and the nine other language files in the same PR, and updates the baseline of step 1 (question 4 of section 7 can change this).
- A step that changes a message quoted in `docs/troubleshooting/index.md`, or a setting described in `docs/reference/settings.md`, updates that page in the same PR.
- Each user-visible change gets a line under `[Unreleased]` in `CHANGELOG.md`.
- No step sends input to the game, adds a read of the screen or the clipboard, or starts a request without a key press or a click.
- A step that only changes colours cannot be tested for contrast. Its PR gives the ratios, computed from `renderer/tailwind.config.js`, and a before and after capture through the fake host.
- The paths are today's. Steps 5 and 6 of phase 16 will move them; read them through the target tree of `roadmap.md` if this phase starts after those moves.

### Step 0: records

Done with the pull request that added this file: it is linked from `roadmap.md` ("Pre-release, experimental phase") and `status.md`, and B13 is gone from the backlog of `roadmap.md`, because the trade rate limiter honours `Retry-After` and the restriction time since #116 (`price-check/trade/common.ts:76-79`).

### A. Interface fixes, small

| Step | Change | Files | Tests | Risk |
| --- | --- | --- | --- | --- |
| 1 | UX-01, the guard. A spec compares each language's keys with English against a recorded list of today's gaps. It fails when a gap is added, and when a listed gap is gone, so the list shrinks with each batch. Add the plain words used as keys to the English file. | `renderer/specs/data/app-i18n-keys.test.ts` and its baseline (new), `renderer/public/data/en/app_i18n.json` | The spec itself | An upstream sync that adds English keys fails `Tests` until the baseline is updated: add that line to `upstream-sync.md`. Keys the roadmap already lists as unused (`widget_menu.capture_*`) are not translated. |
| 2 | UX-05, the test. One `test.fail` with a `// bug:` line: with the seller column on, a gone listing shows no badge. | `renderer/e2e/price-check.e2e.ts` | The test | None. |
| 3 | UX-05, the fix. `v-if="result.gone"` and the classes of the other badge; the test becomes a plain `test`. Look at upstream's `dev` first. | `price-check/trade/TradeItem.vue:93-97` | Step 2's test passes | An upstream fix of the same line conflicts in a later sync. |
| 4 | UX-02. The focus rule inside the `#app` block, after `:focus { outline: 0 }`. Roles and `aria-checked` on the three controls; `aria-label` on the radios of the map check settings. | `App.vue:31-33`, `ui/UiCheckbox.vue`, `ui/UiRadio.vue`, `ui/UiToggle.vue`, `map-check/SettingsMatcherEntry.vue` | e2e in `settings.e2e.ts`: a button reached with Tab has an outline; a checkbox is found by its role and state | Existing e2e tests that find these controls as buttons need new selectors. A ring that flashes when the overlay takes focus from the hotkey cannot be seen through the fake host. |
| 5 | UX-17. Hover, active and disabled rules on `.btn`; `.btn-primary` declared after it; Search gets `btn btn-primary`. The trade buttons keep their own classes and get the same hover and active rules. | `App.vue:59-65`, `price-check/CheckedItem.vue:29-38`, `price-check/trade/TradeLinks.vue:7-26` | e2e: Search carries the class; existing tests pass | `.btn` is used about 43 times: look at each window for a label styled as a button. |
| 6 | UX-35. Slide of 0.2 s; the reduced-motion rule. | `settings/SettingsWindow.vue:386-389, 430-433`, `App.vue` | e2e with `reducedMotion: "reduce"`: the settings window has no running animation | With reduced motion the spinner stands still. |
| 7 | UX-03. Classes only. | `price-check/filters/FilterModifierItemIsElemental.vue:94-123`, `price-check/filters/FilterModifier.vue:424-427, 540-554`, `ui/UiToggle.vue:4` | Existing e2e tests pass | Darker element chips and a brighter "max" hint show in every row. |
| 8 | UX-22. The count in the label; a title on both toggles; a second wording where the label is "Explicit". Three new strings. | `price-check/filters/FiltersBlock.vue:264-283, 445-454` | e2e in `price-check.e2e.ts`: the label shows the count for the sample bow | The wording must hold for both labels. |
| 9 | UX-04 and UX-12. Spinner in the listing header and for loading leagues; the advice line when the total is 0; titles on the marks; the offline dot as a ring. About seven new strings. | `price-check/trade/TradeListing.vue:3-9, 221-226, 301-329`, `price-check/trade/TradeItem.vue:23-27, 51-62`, `price-check/BackgroundInfo.vue:6-9` | e2e: a search with no result shows the line; the marks carry their titles | Native tooltips were not tried in the overlay window. At a 10 px root size the dot is under 4 px and the ring reads as a filled dot. |
| 10 | UX-07. A flag that opens the settings on a named page (today only `settings::widget=<id>` exists); the "Settings" button and the new wording for `item.wrong_language`. | `settings/SettingsWindow.vue:230`, `price-check/PriceCheckWindow.vue:112-131`, the language files, `docs/troubleshooting/index.md` (the heading and its link in "On this page") | e2e: an item in another language shows both language names, and the button opens General | Both strings come from upstream, so a later sync can conflict. `renderer/specs/app-name.test.ts` stays green because the new wording has no name. |
| 11 | UX-15. New wording for `item.parse_error` and its help; "Update item data", shown once for the list of unknown modifiers; trade errors without "Error:", with plain advice and "Open in browser", in the listing and in the bulk view. | `price-check/PriceCheckWindow.vue:112-131`, `price-check/fallback/ReloadTradeData.vue`, `price-check/filters/UnknownModifier.vue:21-23`, `price-check/trade/TradeListing.vue:111-121`, `price-check/trade/TradeBulk.vue:149-156`, the language files, three sections of `docs/troubleshooting/index.md` | e2e: text that is not an item shows the new wording; two unknown modifiers show one button | `item.parse_error` is translated in every language today: the nine translations are rewritten. Backlog item B5 is in the same component and is not fixed here. |
| 12 | UX-18. `font-mono`, a label, and a box that takes the free height (`min-h-0 grow` on the wrapper as well, or `rows="16"`). One new string. | `price-check/PriceCheckWindow.vue:75, 102-106` | e2e: the OCR draft has a labelled box; at a 30 px root size "Continue to price check" is in view | None beyond layout at large sizes. |
| 13 | UX-06. Remove `truncate`; line-height 1.15. | `map-check/MapStatButton.vue:3-10, 90-98` | e2e in `item-check.e2e.ts`: a long modifier is not cut | A waystone with six long modifiers at 24 px in German was not looked at. |
| 14 | UX-19, in the variant the owner chose. | `map-check/MapStatButton.vue:100-108`, `ui/ItemModifierText.vue:8`, `price-check/settings-price-check.vue:176-183`, `map-check/settings-maps.vue:24-26` | Existing e2e tests pass | With `orange-700` the warning rows come close to the danger rows. |
| 15 | UX-23, after the owner has seen the page. Radios at 35 % opacity, full on hover and focus; titles and labels. Three new strings. | `map-check/SettingsMatcherEntry.vue:25, 144-146`, `map-check/settings-maps.vue:24-26` | e2e: a radio is reached by keyboard without hover | A busier list of 136 rows. |
| 16 | UX-10. A clamp like `clampClipboardReadDelay` (10 to 30, a non-number becomes 16), used in the field and where `Config.ts` writes the root font size. | `settings/general.vue:36-45`, `Config.ts:33-36`, the clamp next to `ipc/ClipboardReadDelay.ts` or in the renderer | Unit test of the clamp (0, empty, 9, 30, 48, a word); e2e: after typing 0 the settings are still usable | 30 px was captured on a 900 px high window, where the listing rows leave the screen. A player on a 4K screen at 100 % scaling may want more; not tested. |
| 17 | UX-29 and UX-30. Selects at their natural width; the Thai label; four headings in the style of `leveling/settings-leveling.vue:18-20`; the Client.txt checkbox next to the log path. Four new strings. | `settings/general.vue` | e2e: the trade-site select shows its whole value | One known control moves. |
| 18 | UX-11. Focus border and "Press a key"; red only when required; rows aligned to the top; the legend; one row for the twin pair. Two new strings. | `settings/HotkeyInput.vue:1-9`, `settings/SettingsHotkey.vue:2-41`, `settings/hotkeys.vue:3, 81-88` | e2e: a focused field shows the placeholder; an empty optional field is not red | The merged label is long in German. |
| 19 | UX-14. Veil at 75 %; a light edge on inactive handles; "Done" while moving; "hold to delete" in ten languages. | `overlay/Widget.vue:13-44, 357-414`, the language files | e2e in `widgets.e2e.ts`: the labels | Labels do not wrap, so the panel gets wider; not looked at in German at the screen edge. |
| 20 | UX-16 and UX-21. Names on the menu buttons; the type name before `#id`; the paste placeholder; the line with the two keys in the ready card, shown for 4 seconds. Two new strings. | `overlay/WidgetMenu.vue:11-31, 58-77, 133-153`, `overlay/LoadingAnimation.vue:6-12, 28-33` | e2e: menu buttons have names; the card shows the configured keys, and one key when the price-check key is empty | An `aria-label` changes the names existing e2e tests match. In Korean the app's name must stay directly before `app_is_ready`. |
| 21 | UX-13. A state and a sentence for fewer than three characters; Select with its hover look. One new string. | `item-search/WidgetItemSearch.vue:106-124, 212-232, 425-435` | e2e: an empty field shows the new sentence; "Too many items found" only on overflow | None. |
| 22 | UX-28 and UX-33. The badge off the digits; titles on the stopwatch buttons; readable XP values; "Exp" and "Over:" as strings, quoted by each language's help text; "TLDR" reworded. Two new strings. | `stopwatch/WidgetTimer.vue:10-27, 189-208`, `leveling/WidgetXpTracker.vue:28-47`, the language files | e2e: the titles | A help text that quotes another label than the widget shows. |
| 23 | UX-31. New default positions only. | `notepad/WidgetNotepad.vue:87-91`, `stash-search/WidgetStashSearch.vue:70-73` | e2e: a new notepad does not overlap the menu | Not looked at on an ultrawide screen. |
| 24 | UX-32. Short item level header in German, French and Spanish; the corrected German label; "Du" throughout. | `renderer/public/data/de/app_i18n.json`, the French and Spanish files | None | No native reader. Upstream strings: a later sync can conflict. |
| 25 | UX-20. Breakpoint classes. | `docs/.vitepress/theme/Layout.vue:12, 24-25, 41-42` | Docs build; a look at 390 and 320 px | The site deploys on merge, not with a release. |
| 26 | UX-36, in two or three PRs: heading sizes; one download table and a download line on the home page; alt text, skip link and share tags. | `docs/.vitepress/theme/style.css:110-121`, `docs/guide/download.md`, `docs/index.md`, `docs/.vitepress/theme/Layout.vue`, `docs/.vitepress/config.js` | Docs build | "What has been tried" lines change only with evidence. The title card image holds no game art. |

### B. Interface fixes, medium

| Step | Change | Files | Tests | Risk |
| --- | --- | --- | --- | --- |
| 27 | UX-08. The quiet box with icon and "Settings" button (the flag of step 10); OCR errors in the error box; the review hint only with a draft; a spinner before "reading"; the shorter GeForce NOW notice. | `price-check/PriceCheckWindow.vue:63-83`, `price-check/BackgroundInfo.vue`, the language files, `docs/troubleshooting/index.md`, `docs/features/ocr.md` | e2e: each state the main process can send (hint, press again, reading, capture failed, no text, draft) | The button only opens the app's settings. It never turns OCR on and sends nothing to the game. |
| 28 | UX-09. A typed error with the wait in seconds from `preventQueueCreation`; the trade API passes it on; the neutral box with countdown and disabled Retry in the listing and the bulk view; the rate limit tab's texts as strings. About five new strings. | `price-check/trade/common.ts:181-203`, `price-check/trade/trade-api.ts:127`, `price-check/trade/TradeListing.vue:111-121`, `price-check/trade/TradeBulk.vue:149-156`, `price-check/trade/RateLimiterState.vue:7-24` | Unit tests with `setupTradeRequests()`: the error and its seconds. e2e with the page clock: Retry is disabled, then enabled at zero, and no request is sent meanwhile | The countdown only changes text. Backlog item B6 sits in the same catch block and stays a separate fix. |
| 29 | UX-25 without the chip. Titles and labels on the trade buttons and the exchange button; "Copied" for one second; the caret and "Change league" passed into the shared title bar; Close through a prop. About five new strings. | `price-check/trade/TradeLinks.vue:6-25, 59`, `price-check/PriceCheckWindow.vue:31-33`, `ui/AppTitlebar.vue:4-9` | e2e: right-click on Trade shows "Copied"; the league button has its title | Which browser a trade button opens depends on a setting: word the titles from the code path. |
| 30 | UX-26. Save as the main action; "Unsaved changes"; a title on the x. One new string. | `settings/SettingsWindow.vue:39, 58-64, 88-95, 298-306` | e2e in `settings.e2e.ts`: no note after opening and closing; a note after a change; no note after opening General with an alpha feature on | Known false results: `general.vue:191-220` adds to `alphas` by itself, and language and trade site are written at once (lines 239-241, 277-279). |

### C. Translations

| Step | Change | Files | Tests | Risk |
| --- | --- | --- | --- | --- |
| 31 | UX-01, first batch, after steps 10 and 27 so that nothing is translated twice: what is left of the 27 keys, `app.not_affiliated` and `app.based_on`, and the plain words. | The nine language files, the baseline | The spec of step 1, with a shorter baseline | No native reader (section 7). |
| 32 | UX-01, the rest: keys that exist only in the fork first (55 of the 79 that were missing everywhere at the time of the review), then upstream's 24. | The same | The same | Translations of upstream keys can conflict in a later sync. |

### D. Features that fit, small

| Step | Change | Files | Tests | Risk |
| --- | --- | --- | --- | --- |
| 33 | Readable trade-site and league errors. An HTML answer, a status that is not OK, a 429 and a failed league list each get a cause and a next step, in the boxes of steps 11 and 28. The app never retries by itself. | `price-check/trade/pathofexile-trade.ts:1315, 1351`, `price-check/trade/pathofexile-bulk.ts:91`, `background/Leagues.ts:54-55`, the two error boxes, `docs/troubleshooting/index.md` (its "not valid JSON" section stays last) | Unit tests: each kind of answer gives its error. e2e: the fake host answers with HTML | Real answers of the trade site were not captured; the kinds come from reports. |
| 34 | Hide the "Show price prediction" checkbox: it does nothing in this version. The config key stays. | `price-check/settings-price-check.vue:131`, `docs/reference/settings.md` | e2e: the checkbox is not shown | Upstream may bring the feature back. |
| 35 | Show the active listing type and currency in the results header at all times. | `price-check/trade/TradeListing.vue`, `price-check/trade/OnlineFilter.vue` | e2e | Header width in German. |
| 36 | Show the gold fee next to an instant-buyout listing. | `price-check/trade/pathofexile-trade.ts:476, 1432`, `price-check/trade/TradeItem.vue` | Unit test of the result mapping; e2e | The field was not seen on the live site since 1.0. |
| 37 | A single-unit line above the bulk table, "1 x = N". | `price-check/trade/TradeBulk.vue` and a plain function next to it | Unit test of the figure; e2e | The cheapest bulk listings can be price fixers: decide which listing the figure uses, and say it in the title. |
| 38 | Map check: a row with the number of modifiers above the list. One new string. | `map-check/MapCheck.vue` | e2e in `item-check.e2e.ts` | None. |
| 39 | A setting for automatic update checks, with the effect of `--no-updates`; the host list of the docs linked from `README.md`. | `main/src/AppUpdater.ts`, `settings/general.vue`, `Config.ts` with an upgrade step, the host config in `ipc/`, `docs/reference/settings.md`, `README.md` | `main/specs/app-updater.test.ts`; `renderer/specs/web/config/config-upgrade.test.ts` | It touches the main process on three systems. The default is the owner's decision (section 7). |
| 40 | One-click switch between normal, magic and rare in the filters. | `price-check/filters/FiltersBlock.vue`, `price-check/filters/create-item-filters.ts` | Unit test of the request; e2e | None known. |
| 41 | Window mode as a setting, with guidance: the effect of `--no-overlay`. The server stays on 127.0.0.1; `--listen` stays a flag. | `main/src/windowing/OverlayWindow.ts`, `main/src/main.ts`, `settings/general.vue`, `Config.ts`, `docs/reference/settings.md`, `docs/reference/command-line.md` | Unit tests in `main/specs` | Window behaviour differs per system, and no package was ever started by a person on Windows or Linux. |
| 42 | Export and import of the settings, or of one widget's entries, as text. Imported text goes through the same upgrade and checks as the config file. | `Config.ts`, a settings page | Unit tests: a round trip; bad text is refused | Imported text comes from other people. |
| 43 | A currency rates widget from the price data already loaded. | A new widget folder, `overlay/widget-registry.ts`, `Config.ts` with an upgrade step, `docs/features/widgets.md` | Unit tests; e2e in `widgets.e2e.ts` | It must not add requests to the upstream maintainer's price service. |

### E. Features that fit, medium

One or more PRs each; each gets its own short plan before it starts.

| Step | Change | Condition from the policy check |
| --- | --- | --- |
| 44 | A summary price above the listings, with outliers dimmed. | Only the listings of one search. Outliers are not marked in red. |
| 45 | First-run guidance and a "game window not found" state. | No test copy and no read on a timer. Detection never asks for Screen Recording. |
| 46 | A local history of recent price checks. | Off by default; it stores item text, so `what-the-app-reads.md` lists it. No alerts. |
| 47 | Tier detail next to each stat. | Only from the text of the one copy. |
| 48 | Better default search: per-stat buttons, no range on +levels, remembered choices. | Local settings only. |
| 49 | Filters for newer mechanics, and the open waystone and tablet gaps. | Each needs sample item texts in `renderer/specs/Parser/items.ts`. |
| 50 | Built in a smaller form: the price trend of a Currency Exchange item names its source and when the prices were loaded, with no new request. GGG's own Currency Exchange digest as a second price source waits for a client id (see below). | For the direct call: a new host in `PROXY_HOSTS` and in `what-the-app-reads.md`, an identifiable User-Agent, at most one call an hour, and the hour shown with the figure. |

### Waiting for a system or a live session

No step until someone can run it: the GeForce NOW OCR path on a live session, then tooltip cropping and image preprocessing; real chat-link text; the Linux clipboard path; Wayland; the native Mac client and its copy chord; Linux with several monitors; performance and the installer on Windows. Game data for 1.0 comes through the upstream sync.

The direct call to GGG's Currency Exchange API (the rest of step 50) waits for a GGG client id. The developer docs, read on 2026-12-12, require a User-Agent of the form `OAuth {$clientId}/{$version} (contact: {$contact})` and a public OAuth client for an executable app, and say "We are currently unable to process new applications." The fork has no client id, and nobody has asked GGG whether an app without one may call that API.

### What makes up v0.18.0-beta.1

Steps 1 to 24, 27, 28, 31, 33 and 34: every small interface fix in the app, the two waiting and failure states, the first batch of translations, readable trade-site errors, and the hidden checkbox. Steps 14 and 15 are in only if the owner has seen them by then. Steps 25 and 26 change the site and ship when they merge.

Proposed for later betas: steps 29, 30, 32 and 35 to 43 for beta.2; section E from beta.3 on.

## 6. Packaging of the pre-release

### Version, tag and flag

- Version `0.18.0-beta.1`, tag `v0.18.0-beta.1`, annotated, on the `master` merge commit of the version PR.
- The draft is created first, with `--draft --prerelease` and the title `Exile Emporium v0.18.0-beta.1`. It is published with "Set as a pre-release" ticked, after the owner's go-ahead. It is never the latest release.
- Who is offered it: a copy of a plain version is never offered a pre-release. A copy of any beta version takes the newest tag that is a plain or a beta version, so copies still on 0.17.0-beta.N are expected to be offered v0.18.0-beta.1 (`release.md`, "Rules"; read from the updater's source, not run). `release.md` also records that a beta copy skips tags of another pre-release kind. This is a question for the owner (section 7).
- The order of `roadmap.md` holds: v0.17.0 is published first. After that, `master` carries the experimental line.

### Before the first tag

Three pull requests:

1. **Keep the normal release on the download page.** Today `scripts/check-versions.py` requires one version in `main/package.json`, the lockfile, the bug report's dropdown, `appVersion` of the docs site and the file names in `README.md`. With `0.18.0-beta.1` in `main/package.json`, `README.md` and the download page would offer the experimental build. Change the check: `README.md` and `appVersion` name the newest plain release and equal each other; `main/package.json`, the lockfile and the first dropdown entry equal each other; all five are equal when the package version is plain. Add one paragraph "Experimental pre-releases" to `docs/guide/download.md` that links the Releases page. Update `docs/AGENTS.md` and step 2 of `release.md`.
2. **Rules for the line** in `release.md`: the two proposed rules of section 1, the note sections below, and how to go back. In `.github/SECURITY.md`, say which line gets security fixes (section 7).
3. **The version PR**, steps 2 to 4 of `release.md`: `npm version 0.18.0-beta.1 --no-git-tag-version` in `main/`, the dropdown, and `[Unreleased]` moved to `[0.18.0-beta.1]` in `CHANGELOG.md`.

### Files

The same 11 files as every release, named by `artifactName` in `main/electron-builder.yml`. The names with this version are expected, not yet seen on a build.

| System | Files |
| --- | --- |
| Windows | `Exile-Emporium-Setup-0.18.0-beta.1.exe` and its `.blockmap`, `Exile-Emporium-0.18.0-beta.1.exe` (portable), `latest.yml` |
| macOS | `Exile-Emporium-0.18.0-beta.1-universal.dmg` and its `.blockmap`, `Exile-Emporium-0.18.0-beta.1-universal-mac.zip` and its `.blockmap`, `latest-mac.yml` |
| Linux | `Exile-Emporium-0.18.0-beta.1.AppImage`, `latest-linux.yml` |

### Release notes

The template of `release.md`, with four sections added for this line. In this order:

1. The opening paragraph of the template, then: "This is an experimental pre-release. The normal release is v0.17.x", with its link.
2. **Highlights.** Three to six lines for players about what is new. Not the changelog.
3. **What changed.** The `[0.18.0-beta.1]` section of `CHANGELOG.md`, word for word.
4. **Experimental, and how to turn it off.** A table of feature, default and switch. Known rows: screen OCR, off by default, Settings > General, "Experimental screen OCR fallback"; automatic updates on macOS, on, off with `--no-updates` (or the setting of step 39 once it is merged); every feature of this line that has a setting. One sentence that the interface changes have no switch.
5. **Known limits.** The list "Known limits that still hold" of `status.md` as it stands that day; that new translations had no native reader; that the interface changes were not looked at in the real overlay over the game unless "Tested" says so.
6. **Tested.** The table of the template: system, version and architecture, what was run, result; "not tested" for the rest. The start of the unpacked app on the CI runners (#193) is named as what it is.
7. **How to report.** The issue tracker of the fork, with the version from Settings > About, the system, the game's language and the app's language; for a wrong reading of an item, the copied item text.
8. **Going back to the normal release.** Quit the app, remove the beta, and install the normal release from the download page; the portable `.exe` and the AppImage only need the older file. Both lines use the same settings folder. A copy of a plain version is not offered pre-releases, so it stays on the normal line. Not tried on any system.
9. **Before you start**, **Verify the download** and **Licence**, as in the template, with the advice to back up the settings folder first.

### Checks of `release.md`

All twelve steps apply. For this line:

- Step 1: the required checks pass on `master`, and the owner agrees to start.
- Steps 5 to 7: the draft with `--prerelease`, the annotated tag, the Build of the tag with all four jobs passed. A `macos-15` job that finds no runner holds the release.
- Step 8: one draft with the 11 files above; each `latest*.yml` gives the version and the size and `sha512` of its file; `latest-mac.yml` lists the zip.
- Step 9: each package started on its system where a machine is at hand; Settings > About shows the version; the `cv-ocr` and `licenses` folders are in the package; the update check reaches the fork. On macOS, `codesign -d -r-` prints `designated => identifier "io.github.foo-l.exile-emporium"`.
- Step 11: published only on the owner's word. A `v*` tag never stays without a published release: copies of a beta version would fail their update check.
- Step 12: `gh release verify` and `gh release verify-asset` pass; one PR adds the release to `history.md` and `status.md` and corrects the sentences the release made false.
- An update from one published release to the next has never been run. Run it for this release if a machine is at hand, and write the result in "Tested".
- A published release never changes. A fix is `v0.18.0-beta.2`.

## 7. Open questions for the owner

1. **Start.** Does the experimental line start only after v0.17.0, as `roadmap.md` orders it? If it starts earlier, its changes ship in the v0.17.0 betas and there is no second line.
2. **Who is offered it.** With the version `0.18.0-beta.N`, copies still on 0.17.0-beta.N are expected to be moved to it by the updater. Is that wanted, or should the line use another pre-release kind, so that only people who download it get it?
3. **Fixes for the normal line.** While `master` carries 0.18.0 betas, a 0.17.x fix needs a branch at the v0.17.0 tag and a change of the tag rule in `release.md`. Is there such a branch, and which line gets security fixes?
4. **Translations.** No native reader is at hand for the nine languages. Ship translations marked as not reviewed in the notes, or leave new texts in English until a reader is found?
5. **UX-27:** dark popovers in place of the white ones, after seeing one.
6. **UX-34:** settings help text in Fontin italic in place of slanted small capitals, after seeing one page.
7. **UX-19:** `orange-700` with white text, which comes close to the danger red, or dark text on today's orange (about 4.8:1), which keeps warning and danger apart?
8. **UX-23:** faint marking controls in every row of the map check settings.
9. **"Not Corrupted"** drawn as a chip in the price check header.
10. **The 24 PNG files of game tooltip art** in `renderer/public/images/item-display`, from upstream: keep them, or replace them with a CSS header?
11. **The pink "online" dot:** deliberate? The trade site shows online in green.
12. **Automatic updates:** on by default with a setting to turn them off (step 39), or off until the player turns them on?
13. **Paid signing:** an Apple Developer ID and a Windows certificate (already under "Not yet decided" in `release.md`).
14. **Loot filters:** is a loot filter a "game file" that the app never modifies? May the app read one to flag a hidden item?
15. **Screen reading outside the item hotkey.** Prices for Ritual and Expedition panels are blocked only by the fork's own OCR rule. Does the rule stay?
16. **A live session.** Which system, and when: the ring and tooltip checks of steps 4 and 9, real chat-link text, and the GeForce NOW path all wait for one.
