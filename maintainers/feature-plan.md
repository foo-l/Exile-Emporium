# Feature plan of 2026-12-24

On 2026-12-24 the owner asked for a research of apps similar to Exile Emporium. It gave a catalogue of 148 tools and a proposal of 23 features. The same day the owner decided: all 23 are to be built, and the six that needed a ruling are decided by the maintainer, leaning yes. This file holds the list, the rulings and the state. The catalogue itself is not in the repository.

Nothing in the catalogue was installed or run. A claim about another app is checked against that app's source or documentation before anything is built on it.

Product rules are in [`AGENTS.md`](../AGENTS.md). Grinding Gear Games' policy bounds every feature here, also the ones with a ruling: a manual press or click does one thing, nothing sends input to the game by itself, the screen or the clipboard is read at most once per press, users know what the app reads, and game files are never changed.

## How the work is done

- Features are built in batches by parallel workers, each in its own worktree. The lead merges a batch into one branch, runs the full checks, has the diff reviewed and opens one pull request per batch.
- Each feature has unit tests for its logic and one e2e test for what the user sees. None of it is tried against the game before the owner plays with it; each pull request says so.
- New texts are English only; the other languages fall back to English and the gap list (`renderer/specs/data/app-i18n-gaps.json`) records them.
- A feature that reads a new file, adds a request or stores data ships off by default and is listed in `docs/reference/what-the-app-reads.md`.

## The features

"Cloud" says whether the feature works through GeForce NOW or a console stream, where the app has no item text from a copy, no client log and no loot filter file.

| # | Feature | Batch | Cloud | State |
| --- | --- | --- | --- | --- |
| 1 | Screen read: each line of the review marked "sure" or "check", with the closest known modifiers on a click | 2 | yes | built (#309) |
| 2 | A Broaden button when a search finds little, which says what it loosened | 3 | yes | built (#310) |
| 3 | Price summary: range, number of sellers, "few listings" | 1 | yes | built (#308) |
| 4 | Where a roll sits in its tier, and the open prefixes and suffixes | 1 | no | built (#308) |
| 5 | Map check summary: counts of the marks, marked lines first, the waystone's totals | 1 | yes | built (#308) |
| 6 | Stash search text from the ticked stats, and a length counter in the stash search editor | 1 | yes | built (#308) |
| 7 | Copy a price note | 1 | yes | built (#308) |
| 8 | Tip: a checked item pastes into Path of Building | 2 | no | built (#309) |
| 9 | "I wear this": keep a checked item per slot and compare later checks and listings with it | 4 | yes | built (#311); one weapon kept, listings compared on the searched stats |
| 10 | Rules for which filters start ticked | 3 | yes | built (#310) |
| 11 | Campaign reward checklist that ticks itself from the client log | 2 | no | built (#309) |
| 12 | Zone splits on the stopwatch, against the best | 2 | no | built (#309) |
| 13 | Map session line: time, maps per hour, deaths | 2 | no | built (#309) |
| 14 | Large controls mode for trackpad, Steam Deck and controller | 3 | yes | built (#310); not tried on a Steam Deck, a touch screen or with a controller |
| 15 | Tier ladder: every tier of a modifier with its range and item level | 4 | partly | built (#311) from the RePoE-fork export of 1.0.1.2.2 (`dataParser/src/build_tiers.py`); half of the test items' rows get a list |
| 16 | Saved searches in folders, per league, with export | 3 | yes | built (#310); extends the saved searches of #275 |
| 17 | Currency rates from GGG's public hourly digest | 4 | yes | waits for the owner: the feed answers without sign-in, but GGG's policy asks every application for a registered client id and a contact address in its User-Agent, and registration is closed (checked 2026-12-25); see `status.md` |
| 18 | Reward lists (Ritual and the like) priced with the item hotkey | 6 | yes | ruled yes on 2026-12-25: the press of the item hotkey that reads the screen may read a reward panel, one read, no new key. Not built: the Ritual panel shows icons without names, so it needs icon recognition and a set of the game's item icons (bundled, or downloaded in bulk from the game's servers: the owner's call), and Well of Souls needs a price estimate per modifier that the app does not have. Waits for the owner: screenshots of the Favours, Runeshape and Well of Souls panels, and the icon question |
| 19 | Price a picture the player pastes or drops | 5 | yes | built (#313): a picture pasted or dropped into the menu's paste box, only with OCR on; no real picture decoded in a test |
| 20 | Exact item text out of a cloud session through a QR code | 5 | yes | built (#313): docs page `/tools/qr-bridge` and a QR search before OCR in every screen read; not tried in a GeForce NOW session |
| 21 | Which loot filter rule shows or hides this item | 5 | no | built (#313): reads the one `.filter` file whose path is set; 17 item classes known, other conditions "cannot tell"; not tried with a filter from a filter site |
| 22 | Build-aware upgrade check | 6 | yes | built in part (#314): the worn gear is imported from a Path of Building code and compared as in 9; the app does no build calculation; not tried with a code exported by the program |
| 23 | Controller button as the price-check hotkey | 5 | yes | built (#313), experimental: the overlay polls the Gamepad API; not tried with a controller on any system |

Console streams (PS5 and Xbox, #306) came from a separate request of the same day. Open there: the reader on the controller layout of the item panel, which was not measured.

## Rulings on 18 to 23

Each is "yes", with the limit that keeps it inside the product rules. A ruling that changes a rule in `AGENTS.md` changes it in the pull request that builds the feature, not before.

- **18, reward lists.** Yes, through the item hotkey only: the press that reads the screen may find a reward list instead of an item panel and price its lines. One read per press. Prices come from the price data already loaded; the press starts no trade search per line. No separate capture key.
- **19, a picture the player gives.** Yes. A pasted or dropped picture is not a read of the screen: the player chose it. The rule "OCR runs only through the item hotkey" gets this one addition. The picture stays on the computer.
- **20, QR code.** Yes. The player copies the item in the cloud session and pastes it into a page that draws a QR code; the screen-read press of the item hotkey decodes a code when it sees one and uses its text. Every step is manual, and the read is the same single read. The page is static, works without a server and sends the text nowhere.
- **21, loot filter rule.** Yes, as a read: with a setting that is off by default and names the file, the app reads the `.filter` file when the item window opens and says which rule matches. It never writes the file.
- **22, build-aware upgrade check.** Yes, in two steps. First 9, which compares with an item the player checked. Then a build the player pastes as a Path of Building code; how its values are computed (Path of Building's own engine, or weights the player sets) is decided by a trial at that point, because the engine is large.
- **23, controller button.** Yes, on Windows, macOS and Linux together or not at all. A button press is a manual press like a key. Reading the controller must not need a permission the app does not have today; a trial comes first.

## Left out

Live search and price alerts, stash valuation, a price estimate without a search, automatic whisper, travel or purchase, copies of screen areas that refresh by themselves, scans of several items in one read, and a phone app. Each breaks GGG's policy or needs a service the fork does not run.
