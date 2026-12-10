# Upstream audit

Frozen at fork `master` `27f5a6df` (2026-12-10). Not maintained; paths and line numbers refer to the baseline commit named below (`19537de1`). Open items are in [`maintainers/roadmap.md`](../roadmap.md), Backlog.

Audit date: 2026-12-10. Subject: every open pull request (8) and every open issue (174) in [`Kvan7/Exiled-Exchange-2`](https://github.com/Kvan7/Exiled-Exchange-2), assessed against this fork.

**Numbering.** Issue and pull request numbers in this file are upstream numbers unless written as "fork PR". They are not links, because GitHub would resolve them against this fork.

**Method.** Each item was read with its comments through read-only `gh` calls. Fork source was read at `origin/master` `19537de1` (app version 0.16.3; 0 commits behind `upstream/master` `cca30662`, 40 behind `upstream/dev` `d0cd3edf`). Nothing was commented, pushed, or changed upstream.

**Limits.** The audit is a source reading. No game client, Windows machine, Linux/Proton session, or GeForce NOW session was available, so runtime reports could not be reproduced. `UNVERIFIED` marks every claim that could not be confirmed from source. "Confirmed bug" means the defect is visible in source, not that it was reproduced.

## Result

| Group | Count | Outcome |
|---|---|---|
| Open upstream PRs | 8 | 1 accept, 3 adapt, 1 defer, 3 reject |
| Open upstream issues | 174 | 14 fix, 20 fixed on `upstream/dev`, 18 already addressed in the fork, 32 defer, 90 skip |

The 14 "fix" issues are 13 distinct changes. Issue counts per range are at the top of each issue table below.

## What the fork did with it

Fork PRs 48 to 54 were merged on 2026-12-10 with all checks passing; merge commits are in `PROJECT_STATUS.md`.

| Fork PR | Content | Upstream items covered |
|---|---|---|
| 48 | Merge `upstream/dev` (40 commits) | Issues 914, 916, 966, 993, 1007, 1008, 1013, 1016, 1031, 1033, 1051, 1053, 1054, 1058, 1066, 1067, 1068, 1070, 1071, 1093; also the forced-X11 fix behind 673, 793, 816 |
| 49 | Cherry-pick of PR 1084 | Issue 1060 |
| 50 | Cherry-pick of PR 1088 | Augment editor: empty a socket, clear re-applies saved augments |
| 51 | Adapted PR 1080, plus a guard for the no-overlay mode | Issues 1073, 393 |
| 52 | Adapted PR 1078 | Issue 1061 |
| 53 | Four small fixes | Issues 382, 303, 451, 981 |
| 54 | Modifiers are parsed from item text without modifier headers | Issue 900 |
| 66 | The search range percentage is applied when item text has no roll ranges | Issues 552, 471 (first symptom) |
| 67 | Unrevealed prefix and suffix counts are sent with the total | Issue 728 (and the rest of 618) |
| 68 | French modifier headers give the modifier's name, tier and prefix or suffix | Issue 811 (remaining defect) |
| 69 | Setting for the key that opens chat in game | Issue 899 |
| 70 | Adapted PR 1015: setting to open magic items on the "Base item" filter | PR 1015, issue 808 |
| 64, 67, 73 | Tests of the trade request: unit tests of `createTradeRequest`, and interface tests that run a search, a fetch and a bulk exchange search against a fake trade site | Issue 554 |
| 78 | Hint under the private league field that the trade site needs a sign-in through the built-in browser | Issue 832 |

Not done, with the reason:

| Upstream item | Why it is still open in the fork |
|---|---|
| Issue 471, second symptom (unique stats shown as "Roll is not variable" for text without roll ranges) | Needs the roll range of every unique modifier, which the bundled data does not have. |
| Issue 310 (chaos damage is not part of weapon DPS) | The parser needs the game's label of the "Chaos Damage" line in each of the ten languages. The bundled strings do not have it; it must be exported from the game files with `dataParser` (`ItemDisplayWeaponChaosDamage`). Whether the trade site's DPS filter counts chaos damage is also unverified. |
| Issue 229 (mouse buttons as hotkeys) | Needs a new hotkey model: the hotkey field records key presses only, the shared key table has no mouse codes, and the main process would have to listen to mouse buttons globally. Not a small change, and it cannot be tried without the game. |
| Issue 367 (`@last` anywhere in a chat command) | The app handles `@last` only at the start or the end of a message. Anywhere else it would have to find out the last whisper's sender itself, from the clipboard or the game's log file; upstream has not settled the design either. |
| PRs 1003, 985, 964 | Rejected; reasons in the PR section. |

## Open upstream pull requests

Audit date: 2026-12-10. Read-only against upstream (`gh pr view`, `gh pr diff`, `gh api` GET, `gh issue view`).

Refs used: fork `origin/master` = `19537de1`, `upstream/master` = `cca30662`, `upstream/dev` = `d0cd3edf`. Fork master is 0 behind upstream/master, 40 behind upstream/dev.

Method for "applies as-is": each PR diff was dry-run with `git apply --cached --check` against a throwaway index (outside the repo, deleted afterwards) loaded from `origin/master`, once for the whole diff and once per file. No tests, type checks, lint, or builds were run, so every "should pass" statement below is static reasoning and is marked UNVERIFIED where it matters.

The upstream open-PR list was re-read at audit time and is exactly these 8.

### Summary

| PR | Title | Classification | One-line reason | Port size |
|---|---|---|---|---|
| #1084 | Show unrevealed mods count as editable filter | ACCEPT | Hidden hard `min N` trade constraint is present in fork; diff applies cleanly to fork master; has tests | 5 files, +92/-27 (66 lines are tests) |
| #1088 | Allow emptying sockets in the augment editor | ADAPT | Problem present in fork; 3 of 5 files conflict on context only; should land with dev commit `88dfc8c0` (marital/martial key mismatch, also present in fork) | 7 files, about +140/-15 including `88dfc8c0` |
| #1080 | Log errors in input hook listeners instead of crashing | ADAPT | Abort mechanism confirmed in the installed `uiohook-napi` 1.5.4; `Shortcuts.ts` conflicts with fork ports; needs log flood guard | 4 files + 1 test, about 60-90 lines |
| #1078 | Fix chat commands on Linux firing before chat is focused | ADAPT | Race is present in fork code; fork's async `restoreShortly` makes the port a one-file change; Linux/Proton runtime UNVERIFIED | 1 file about +25/-8, + 1 new test file about 60 lines |
| #1015 | Add setting to prefer 'Base Item' preset on magic items | DEFER | Feature request with no issue and no maintainer response; no tests; questionable early-return guard; adds another fork-only config key | 8-10 files, about +40/-4 plus tests |
| #1003 | Overlay and widget behavior improvement | REJECT | Five unrelated default-behaviour changes, Windows-only testing, concrete regressions (fixed widgets become draggable, clipboard restore race) | n/a |
| #985 | Fix broken data parsing: replace NDJSON binary-index with parse+Map | REJECT | Stated root cause does not exist in fork (data is LF, index is built from the same bytes); rewrite has a confirmed regression and triples requests to rate-limited APIs; maintainer pushed back | n/a |
| #964 | Wayland | REJECT | Root `pkexec` input helper from a single-maintainer npm package staged through a predictable `/tmp` path; lint failing; conflicting; bundles #985; headline item-copy flow does not work per testers; upstream dev chose force-X11 instead | n/a (alternative: dev `7bb7ba86`, 6 files +259/-18) |

Cross-cutting findings:

- **Config version collision.** Fork `renderer/src/web/Config.ts:706-735` uses `configVersion` 36-39 for fork-only migrations (copy mode, OCR, window title). `upstream/dev` uses 36 for a different migration (`itemCheck.filterBladeKey = null`, `upstream/dev:renderer/src/web/Config.ts:695-703`). Any PR that adds a migration (#1015) and any later dev sync must renumber; a fork user at v39 will silently skip upstream's v36 body unless it is re-added under a new number.
- **Fork bug found while auditing #1088 (not one of the 8 PRs):** saved augments for martial weapons are written under `maritalWeapon` (`origin/master:renderer/src/web/price-check/item-editor/AugmentEditor.vue:133,268-269`, `item-editor.ts:84`) but read from `lookup.martialWeapon` (`origin/master:renderer/src/parser/augment-builder.ts:88-93`). They are never applied. Fixed upstream in dev commit `88dfc8c0` (4 files, +41/-7).
- No fork PR duplicates any of these. Open fork PRs: only #46 (`chore/fork-docs-and-setup`).

---

### #1084 Show unrevealed mods count as editable filter - ACCEPT

Author Celteron, base `dev`, +92/-27, 5 files, MERGEABLE/CLEAN.

**1. Problem.** Fixes upstream #1060 (open, no comments). Price checking an item with unrevealed ("Veiled") desecrated mods adds a hard `pseudo.pseudo_number_of_unrevealed_mods` `min N` filter that the UI never shows and cannot change.

Real in fork:
- `origin/master:renderer/src/web/price-check/trade/pathofexile-trade.ts:1227-1250` pushes the pseudo stat unconditionally whenever `filters.veiled` is enabled, with the comment `// HACK: add pseudo stat for veiled count(dont want on my ui though)` (line 1231).
- `origin/master:renderer/src/web/price-check/filters/FiltersBlock.vue:119-123` renders `filters.veiled` with `filter-btn-logical` (on/off only).
- `origin/master:renderer/src/web/price-check/filters/create-item-filters.ts:457-466` stores the count as `veiledCount`; `interfaces.ts:78-82` types it.

**2. Applies as-is.** Yes. All 5 files exist; 4 of the 5 are byte-identical to `upstream/master` in fork (blob match), the test file is identical to dev. `git apply --cached --check` on `origin/master` succeeds for every file (offsets -1 and -19 lines). No dependency on dev-only commits: veiled parsing is identical between fork and dev (`git diff origin/master upstream/dev -- renderer/src/parser` has no veiled/desecrated lines). The fork has not diverged in these files.

**3. Review.**
- Change is a rename `veiledCount` -> `value` so the object satisfies `FilterNumeric` (`interfaces.ts:109-113`), a component swap to `filter-btn-numeric` (same pattern as `unidentifiedTier` at `FiltersBlock.vue:109-113`), and a `veiledCount > 0` guard. `grep` on fork shows no other reader of `veiledCount`.
- `FilterBtnNumeric.vue` uses `step="any"`, so a fractional or negative value can be typed. Negative is dropped by the guard; a fraction would be sent as `min: 1.5`. Cosmetic, same as the existing tier filter.
- Clearing the input and blurring disables the whole veiled filter (`FilterBtnNumeric.vue` `inputMinBlur`), not just the count; typing `0` keeps `veiled=true` and drops the count. Acceptable, matches the PR's tests.
- Tests: two cases using the Heart of the Well text from the issue (count shown and editable; count dropped at 0). Uses `createTestCreateOptions`, which exists at `origin/master:renderer/specs/helper.ts:20`.
- No IPC, shell, or file-path surface. Renderer only, identical on all platforms.

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS. No reviews. One author comment (tested on SteamOS/KDE/Wayland). No maintainer response yet (PR is 5 days old).

**5. Classification: ACCEPT.** Port as-is: 5 files, +92/-27. Tests to carry: the two cases in `renderer/specs/web/price-check/trade/pathofexile-trade.test.ts`. UNVERIFIED: that those tests pass on fork master (not executed).

---

### #1088 Allow emptying sockets in the augment editor - ADAPT

Author Celteron, base `dev`, +96/-8, 5 files, MERGEABLE/CLEAN.

**1. Problem.** Fixes upstream #1054 (open; maintainer confirmed "clear must be broken"), related #1053 (open). A saved rune default cannot be removed: there is no way to put an empty socket back in the editor, and Clear does not change the open item, so a following Save re-saves the auto-filled runes.

Real in fork:
- `origin/master:renderer/src/web/price-check/item-editor/AugmentEditor.vue:301-311` `replaceAugment` returns unless `selectedAugment.value` is truthy; there is no UI element that selects "empty".
- `AugmentEditor.vue:285-288` `handleClear` only sets `savedConfig.value[s] = []`; the open item keeps the applied runes.
- `origin/master:renderer/src/web/price-check/item-editor/augment.ts:35-39` `useAugment` requires a non-null `EditorItem`.
- Saved `null` slots already suppress auto-fill: `origin/master:renderer/src/parser/Parser.ts:1427-1434` returns when every saved entry is `null`. So only the UI path is missing, as the PR states.

**2. Applies as-is.** No. Per-file dry run on `origin/master`:

| File | Fork vs dev | Result |
|---|---|---|
| `renderer/src/web/price-check/item-editor/augment.ts` | identical blob `643dc5f7` | applies |
| `renderer/src/web/price-check/item-editor/AugmentsList.vue` | fork = upstream/master; dev only reorders Tailwind classes | applies |
| `renderer/src/web/price-check/item-editor/AugmentEditor.vue` | fork = upstream/master; dev differs by Tailwind class order (`4532bf4a`) and the marital->martial rename (`88dfc8c0`) | conflict (context only) |
| `renderer/src/parser/Parser.ts` | fork diverged from both; dev adds `item.augmentSockets.available` (dev line 1385-1387) right above the hunk | conflict (context only; target block at fork `Parser.ts:1419-1455` is logically identical to dev) |
| `renderer/specs/Parser/augment.test.ts` | fork = upstream/master (523 lines); dev adds imports and tests from `88dfc8c0` | conflict (import context) |

Dev-only dependencies: none functional. `socketBound` is referenced by the template in fork already (`AugmentEditor.vue:14-15,305`) but never set in fork (`augment-builder.ts:62-79` has no `socketBound`), so those branches are inert. `ParsedItem.augmentSockets.available` (dev only) is not used by the PR.

**3. Review.**
- Correct use of a three-state `selectedAugment` (`undefined` = nothing, `null` = empty socket, object = augment); both guards are switched to `!== undefined` / `=== undefined`.
- `reapplySavedAugments` clears every non-`existing` augment through `useAugment(item, null, i)`, then re-runs the saved-augment fill extracted as `applySavedAugments`. This relies on `item.augmentSockets.empty` being the parse-time count (it is never updated by `useAugment`), which holds in fork (written only during parsing: initialisers at `Parser.ts:890,897,911` and the assignment at `:1413-1415`).
- Clear now also discards augments the user placed by hand in the open editor. Intended by the PR; worth one line in the PR description.
- Pre-existing, untouched: `useAugment` bounds check is off by one (`augments.length < index`, `augment.ts:40`).
- New clickable `<img>` has no keyboard access; same pattern as the existing socket images (`AugmentEditor.vue:18-25`). i18n key `filters.empty_rune_socket` exists (`origin/master:renderer/public/data/en/app_i18n.json:198`); image exists (`renderer/public/images/augments/empty-socket.png`).
- Tests: two parser-level cases (saved empty sockets stay empty; Clear falls back class -> all -> none). No component test for the new selector.
- Renderer only; identical on all platforms. No IPC/shell/path surface.

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS. No reviews or comments (PR is 5 days old). Maintainer had said in #1054 he would add a view/remove UI for saved augments, so upstream may land a different UI.

**5. Classification: ADAPT.** Named changes:
1. Port dev commit `88dfc8c0` first or in the same PR (`maritalWeapon` -> `martialWeapon` in `AugmentEditor.vue:133-134,268-269,317`, `item-editor.ts:84`, `app_i18n.json:553`, plus its test). Without it, Clear on "martial weapons" still targets a key that is never read, and the #1088 hunks keep conflicting. Upstream did not migrate existing `maritalWeapon` config entries; they become orphaned. Decide whether to copy them to `martialWeapon` in a fork migration (would need config v40, see collision note above) or accept the loss.
2. Re-anchor the `Parser.ts` hunk at fork `Parser.ts:1417-1419` (close `applyAugmentSockets` after the `if (item.augmentSockets) {...}` block, call `applySavedAugments(item)`, export the remainder as `applySavedAugments`).
3. Re-anchor `AugmentEditor.vue` hunks on fork's class ordering; do not import dev's Tailwind reformat.
4. Append the new `describe("saved empty sockets")` block and the two imports to fork's `augment.test.ts`.

Size: #1088 alone 5 files about +96/-8; with `88dfc8c0` 7 distinct files, about +140/-15. Tests: the two from #1088 plus the martial-weapon test from `88dfc8c0`. UNVERIFIED: test pass on fork (traced by hand through `Parser.ts:1354-1456` and `augment-builder.ts:81-116`, not executed).

---

### #1080 Log errors in input hook listeners instead of crashing - ADAPT

Author Celteron, base `dev`, +89/-47, 4 files, MERGEABLE/CLEAN.

**1. Problem.** Fixes upstream #1073 (open, no comments): Linux AppImage aborted with `FATAL ERROR: tsfn_to_js_proxy napi_call_function` (SIGABRT). Claim: `uiohook-napi` calls `napi_fatal_error` when a JS listener throws, so an exception in any `uIOhook` listener kills the process before `uncaughtException` can log it.

Real in fork (mechanism confirmed, trigger not):
- Installed `main/node_modules/uiohook-napi/src/lib/addon.c:174-175` (version 1.5.4; fork pins `"uiohook-napi": "1.5.x"`, `origin/master:main/package.json:26`): `status = napi_call_function(...); NAPI_FATAL_IF_FAILED(status, "tsfn_to_js_proxy", "napi_call_function");`. A throwing listener makes `napi_call_function` fail, so the process aborts. The message matches the issue.
- Unprotected listeners in fork: `origin/master:main/src/shortcuts/Shortcuts.ts:97-101,102-109,111-121`; `main/src/windowing/OverlayVisibility.ts:15-26,28-32,34-38`; `main/src/windowing/WidgetAreaTracker.ts:71-88,90-95` (registered at `:61-62`).
- Fork's `uncaughtException` logger (`origin/master:main/src/main.ts:98-100`) cannot see these.
- UNVERIFIED: which listener threw in #1073 (single occurrence, no stack, not reproduced). Candidates in fork are the calls into `OverlayWindow.assertOverlayActive/assertGameActive` (`WidgetAreaTracker.ts:83,86,93`), `server.sendEventTo` (`OverlayVisibility.ts:49-52`), and `gameInput.keyTap` (`Shortcuts.ts:116-118`).
- Platform: the abort path is in shared native code, so it applies to Windows/macOS/Linux alike.

**2. Applies as-is.** Partly.

| File | Result on fork master |
|---|---|
| `main/src/main.ts` | applies (offset +13; fork line 109) |
| `main/src/windowing/OverlayVisibility.ts` | applies (blob identical to dev) |
| `main/src/windowing/WidgetAreaTracker.ts` | applies (blob identical to dev) |
| `main/src/shortcuts/Shortcuts.ts` | conflict: fork constructor takes `ports` and builds `new HostClipboard(logger, clipboard)` (`Shortcuts.ts:65-77`), and the wheel handler uses `this.gameInput.keyTap` (`:116,118`) instead of `uIOhook.keyTap` |

No dependency on dev-only commits; the conflict is fork divergence (platform ports, PR #4 of the fork).

**3. Review.**
- Correct and minimal in intent, but the same `try { ... } catch (error) { logger.write(...) }` block is pasted 8 times.
- Log flooding: `Logger.write` appends to an unbounded string and broadcasts every entry (`origin/master:main/src/RemoteLogger.ts:4-15`). A `mousemove` listener that throws on every event would grow `history` and spam the renderer at input-event rate. The PR has no dedupe or rate limit.
- `(error as Error).stack` logs `undefined` if a non-Error is thrown.
- No tests in the PR.
- No IPC/shell/path surface. The stack text goes to the in-app debug log only.

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS (an earlier Tests failure was upstream's `test.yml` calling a removed script, unrelated; author noted it). No reviews. Author merged current dev in on 2026-12-05 and retested on SteamOS. No maintainer response.

**5. Classification: ADAPT.** Named changes:
1. Add one small helper (for example `guardHookListener(logger, tag, fn)` next to `RemoteLogger.ts` or in `main/src/platform/`) and wrap the 8 listeners with it instead of 8 inline try/catch blocks.
2. In the helper, log each distinct failure once (or cap repeats) to avoid the flood described above; stringify non-Error throws.
3. Thread `logger` into `OverlayVisibility` (`main.ts:109`) and `WidgetAreaTracker` (`Shortcuts.ts:74`) as the PR does.
4. Keep fork's `this.gameInput.keyTap` in the wheel handler.

Size: 4 existing files + helper + 1 test, about 60-90 lines. Tests: one unit test for the helper in `renderer/specs/` (the fork's location for main-process tests, see `renderer/specs/host-clipboard.test.ts`): a wrapped listener that throws does not propagate, logs once, and keeps passing arguments through on success.

---

### #1078 Fix chat commands on Linux firing before chat is focused - ADAPT

Author Celteron, base `dev`, +31/-10, 2 files, MERGEABLE/CLEAN.

**1. Problem.** Fixes upstream #1061 (open, no comments). On Linux/Proton the chat edit control gets focus asynchronously after `Enter`; the paste sent in the same tick can land in the game. Secondly, after a zone-changing `/` command the "restore last chat" key sequence collides with the loading screen and leaves chat open.

Present in fork code:
- `origin/master:main/src/shortcuts/text-box.ts:38-46`: `input.keyTap(Key.Enter)` then `Key.A`/`Key.V` with no delay.
- `text-box.ts:48-55`: the restore tail (`Enter`, `ArrowUp` x2, `Escape`) runs for every sent message, including `/` commands.
- UNVERIFIED: the runtime race itself. It needs Linux + Proton; the reporter measured it on Ubuntu 24.04 X11 and the author on SteamOS. Not reproduced here.

**2. Applies as-is.** No. Both files conflict:
- `main/src/shortcuts/text-box.ts`: fork's callbacks are `async`, await `clipboard.writeText`, and send keys through an injected `GameInputPort` (`text-box.ts:17-57`).
- `main/src/shortcuts/HostClipboard.ts`: fork's `restoreShortly` is async and already awaits the callback before it starts the restore timer (`HostClipboard.ts:110-154`, timer at `:138-152`).

Upstream's two files are identical on `upstream/master` and `upstream/dev` (blobs `152aa1fb`, `c4f7b1f0`), so there is no dev-only dependency; the conflict is fork divergence only.

**3. Review.**
- Upstream needs the `pasteDelay` parameter because its `restoreShortly` starts the 120 ms restore timer when the synchronous callback returns; delaying the paste by 150 ms without extending the timer would paste the restored clipboard. The PR handles that correctly (`RESTORE_AFTER + pasteDelay`).
- In fork the `HostClipboard` change is unnecessary: awaiting a 150 ms delay inside the async callback automatically pushes the restore timer back. The port is therefore a single-file change.
- Side effect: the `isRestored` throttle (`HostClipboard.ts:113-117`) holds 150 ms longer on Linux, so chat hotkeys pressed within about 270 ms of each other are dropped on Linux (120 ms elsewhere). Acceptable.
- Platform parity: the PR adds two Linux-only behaviours (delay; no chat reopen after `/` commands). The delay is a timing workaround of the same kind as the existing Linux clipboard workarounds (`HostClipboard.ts:59-69`), not a feature difference. The `/`-command early return is a small behaviour difference; the issue argues commands have nothing worth restoring, which is true on every OS, but the upstream author deliberately left Windows/macOS untouched and there is no evidence for those platforms.
- No tests in the PR. No IPC/shell/path surface.

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS. No reviews. Author retested on top of dev on 2026-12-05 (SteamOS 3.9.7, KDE, Proton 11.0-3, "F5 /hideout lands every time"). No maintainer response.

**5. Classification: ADAPT.** Named changes (only `main/src/shortcuts/text-box.ts`):
1. Add `LINUX_CHAT_FOCUS_DELAY = 150` and compute the delay from the platform.
2. Keep the opening key (`Enter` / `Ctrl+Enter`) immediate; defer the edit keys (`Home`/`Home`/`Delete` or `Ctrl+A`), the paste, and the send tail behind `await` of the delay inside the existing async callback.
3. Skip the restore tail when on Linux and `text.startsWith("/")`.
4. Do not touch `HostClipboard.ts`.
5. Follow the fork's existing injection pattern for testability (`pressKeysToCopyItemText(..., input, resolver, isMac)` in `main/src/shortcuts/CopyInput.ts`, tested in `renderer/specs/copy-input-adapter.test.ts`): pass the platform (or delay) as a defaulted parameter rather than reading `process.platform` deep inside.

Size: 1 file about +25/-8, plus a new `renderer/specs/text-box.test.ts` of about 60 lines. Tests (fake timers, fake `GameInputPort`, fake clipboard): non-Linux key order unchanged and synchronous after the clipboard write; Linux sends `Enter` first and the paste only after 150 ms; clipboard restore happens after the paste on Linux; `/hideout` with `send` on Linux ends after the first `Enter`; a plain message still gets the restore tail. Record in `PROJECT_STATUS.md` that Linux/Proton runtime behaviour is untested by the fork. UNVERIFIED: whether GeForce NOW sessions show the same late-focus race (no evidence either way; do not extend the delay to GFN without runtime evidence).

---

### #1015 Add setting to prefer 'Base Item' preset on magic items - DEFER

Author chrisheib, base `master`, +44/-4, 8 files, CONFLICTING/DIRTY.

**1. Problem.** No linked issue. Feature request: a setting that makes the "Base Item" preset active by default for magic items. The author's own description calls it a "naive implementation" with open points (translations missing, unsure about the early-return guard, placement).

In fork this is a missing preference, not a bug: `origin/master:renderer/src/web/price-check/filters/create-presets.ts:100-113` always returns `active: pseudoPreset.id`.

**2. Applies as-is.** No. It conflicts with its own base and with fork: `app_i18n.json` and `settings-price-check.vue` apply; `Config.ts`, `widgets.ts`, `CheckedItem.vue`, `PriceCheckWindow.vue`, `create-presets.ts`, `specs/vitest.setup.ts` conflict (the PR's context still has `autoFillEmptyRuneSockets`, removed upstream and absent in fork, e.g. `widgets.ts:54-56`, `create-presets.ts:30`). It bumps `configVersion` 34 -> 35; upstream master already uses 35 and fork is at 39 (`Config.ts:694-735`). Does not apply to `upstream/dev` either.

**3. Review.**
- `(likelyFinishedItem(item) || !hasCraftingValue(item)) && !shouldDefaultBaseItemOnMagic` disables the "pseudo preset only" early return for every magic item when the setting is on. Magic items that are corrupted/unmodifiable or have no crafting value (`common.ts:23-51`) would then open on a Base Item preset that the app otherwise deliberately hides. The author flags this guard as uncertain.
- The PR does not update the other `createPresets` callers present in fork: `renderer/src/web/overlay/DevWidget.vue:184` and `renderer/specs/helper.ts:29,40`. With a required option these fail type checking.
- The unrelated `vitest.setup.ts` `arrayBuffer` change ("attempt to fix chinese tests") rides along.
- English string only. No tests for the new branch.
- Renderer only; no platform or security impact.

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS (on a stale base). No reviews, no maintainer comment in 5 months. One author comment about an unrelated test typing error.

**5. Classification: DEFER.** Reason: unconfirmed feature request, not a fix; implementation has an acknowledged logic question; it would add a fork-only config key that upstream may never adopt, widening the config divergence. Unblock by any of: the fork owner asking for the behaviour; upstream accepting it (then take upstream's final shape and version number). If ported: keep the early return and only change which preset is active when both presets exist; make the option optional or update `DevWidget.vue:184` and `specs/helper.ts`; skip the migration (an absent key is falsy and the checkbox renders unchecked) or use v40; drop the `vitest.setup.ts` hunk. Size about 8-10 files, +40/-4, plus tests in `renderer/specs/web/price-check/filters/` for: setting off (unchanged), magic item with both presets (Base Item active), magic item that hits the early return (pseudo only), rare item (unchanged).

---

### #1003 Overlay and widget behavior improvement - REJECT

Author mehmetyildizdev, base `master`, +122/-89, 5 files, MERGEABLE/CLEAN.

**1. Problem.** No linked issue. Five personal usability changes in one PR: drag widgets from anywhere; widget actions on right-click instead of hover (removes the Move button); centre the settings window and restyle the credits banner; 100 ms delay before stash search; force the menu widget visible.

None is a confirmed defect in fork. The only bug-shaped claim (a stash-search click "passing through" to the game) is UNVERIFIED: the widget triggers on `@click`, i.e. after mouse-up (`origin/master:renderer/src/web/stash-search/WidgetStashSearch.vue:17`), and no issue documents it.

**2. Applies as-is.** `Config.ts` (offset +64), `OverlayWindow.vue`, `Widget.vue`, `SettingsWindow.vue` apply to fork master (those three are identical to upstream/master in fork); `main/src/shortcuts/text-box.ts` conflicts (fork's `stashSearch` is async with an input port, `text-box.ts:59-73`). `SettingsWindow.vue` no longer applies to `upstream/dev`.

**3. Review.**
- **Clipboard restore race (security-relevant).** The PR wraps the whole stash search in `setTimeout(..., 100)` inside `restoreShortly`. In upstream's synchronous `restoreShortly` the previous clipboard is restored 120 ms after the callback returns (`RESTORE_AFTER = 120`, same constant in fork `HostClipboard.ts:12`), which leaves 20 ms between the paste keystroke and the restore. The comment at `HostClipboard.ts:8-11` describes the failure mode: the game reads the restored clipboard, "potentially containing password", into the search box.
- **Fixed widgets become draggable.** `handleWidgetMouseDown` starts a drag on any left mouse-down outside `button/a/input/textarea` and never checks `moveHandles`. Fork has widgets declared `move-handles="none"`: `renderer/src/web/item-check/WidgetItemCheck.vue:4`, `renderer/src/web/overlay/WidgetDelveGrid.vue:2`. Their anchors would change and persist.
- `<select>` and clickable `div` rows are not excluded, so ordinary clicks start a drag and toggle `opacity-75` on every mouse-down.
- `menuWidget.wmWants = "show"` is placed outside the versioned migration block, so it runs on every config load.
- Removes `invisible-on-blur` from the settings widget and the Move button for all users; changes defaults without an opt-in.
- Tested by the author on one Windows 11 machine only. No tests.

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS. No reviews, no comments, no maintainer response in 5.5 months.

**5. Classification: REJECT.** Unrequested default-behaviour changes bundled in one PR, single-platform testing against a fork that requires identical behaviour on three, and two concrete regressions. If the stash-search delay is ever wanted, implement it in fork as an awaited delay inside the async callback (the same shape as the #1078 port) after reproducing the problem; nothing else here is worth salvaging.

---

### #985 Fix broken data parsing: replace NDJSON binary-index with proper parse+Map - REJECT

Author hparadiz, base `dev`, +680/-298, 7 files (456 lines are `docs/data-parsing.md`), CONFLICTING/DIRTY.

**1. Problem.** No linked issue. Claims: (a) `items.ndjson`/`stats.ndjson` have CRLF endings while `.index.bin` offsets were built for LF, causing `SyntaxError ... at position 5`; (b) `overviewData.json` is parsed by fragile string search; (c) `priceCache` used object keys so it never hit; (d) `Host.proxy` should retry 3 times.

In fork:
- (a) Not real. All 18 tracked data files (`renderer/public/data/{en,ru,ko,cmn-Hant,de,es,fr,ja,pt}/{items,stats}.ndjson`) contain zero CR bytes on `origin/master`. Index files are not tracked (`renderer/public/data/.gitignore`: `*.index.bin`); they are generated from the same files by `npm run make-index-files` (`renderer/package.json:13`, `.github/workflows/main.yml:25`, `.github/workflows/test.yml:48`), so offsets and data cannot disagree in a CI build. The maintainer also normalised the files to LF after this PR.
- (c) Already fixed: fork builds a string key (`origin/master:renderer/src/web/background/Prices.ts:350`). Maintainer: "Added in the caching fix".
- (b) The string-search parser exists (`Prices.ts:264-291`, `:471-`), inherited design; no failure is documented. Maintainer: "I haven't personally had any stability issues with it ... Do you have some real examples?" No example was provided.
- (d) Not a bug.

**2. Applies as-is.** No. `renderer/src/assets/data/index.ts` and `renderer/src/web/background/Prices.ts` conflict on fork master and on `upstream/dev` (dev rewrote index generation in `ca7a05a0`: `index.ts` +66, `make-index-files.mjs` 236 lines changed). The other files apply.

**3. Review.**
- **Confirmed regression.** The new `makeIterator` matches against `JSON.stringify(item)` (compact, no space after `:`), but callers pass search strings in the data files' spaced format. At the PR head, `renderer/src/assets/data/index.ts:218` still calls `ITEMS_ITERATOR('"craftable": {"category": "SoulCore"}')`, which can never match compact JSON. Fork has the same style of callers at `origin/master:renderer/src/assets/data/index.ts:328,342,344` (soul cores, catalysts). Those lists would come back empty.
- **Proxy retry harms rate-limited APIs.** `Host.proxy` is used for the trade API (`pathofexile-trade.ts:1271,1315`, `pathofexile-bulk.ts:78`). The PR retries every non-OK response up to 3 times (including 429), consumes the error body, and throws instead of returning the response, so callers can no longer read rate-limit headers (`adjustRateLimits(..., response.headers)` at `pathofexile-trade.ts:1282,1318`) or API error bodies.
- Lookup semantics change: item lookups return all records for a key instead of the contiguous run with the `disc`/`unique` stop rule; matcher map is last-write-wins. Not analysed further.
- Memory: every record is parsed up front and a second serialized copy is kept.
- Replaces the existing `parseXchg`/`splitJsonBlob` tests with tests that exercise inline test code, not the module. Unrelated edits: UTC -> local date getters in `client-log.test.ts`, a global `unhandledrejection` logger.
- Author's own statement on the PR: "I haven't fully tested this code and you should for sure just look at it as an option."

**4. Upstream status.** CI: Lint & Format SUCCESS, Tests SUCCESS (stale base). No reviews. Maintainer took the two real fixes (cache key, LF) into upstream and questioned the rest; no follow-up evidence from the author since 2026-06-22.

**5. Classification: REJECT.** The real parts are already in fork; the remainder is an unrequested rewrite of the data layer with a confirmed regression and a harmful retry policy. Nothing to port.

---

### #964 Wayland - REJECT

Author hparadiz, base `dev`, +1672/-425, 25 files, CONFLICTING/DIRTY. Includes all of #985.

**1. Problem.** Related upstream issue #673 (Wayland problems; linked from fork `docs/issues.md:53`). Native Wayland does not deliver global hotkeys to unfocused windows. The PR launches a native helper as root through `pkexec` that reads evdev devices and reports configured hotkeys, and reworks overlay show/hide for Wayland.

The underlying limitation is real for any Electron overlay on native Wayland. Fork has no Wayland input path; its only Wayland handling is skipping window discovery (`origin/master:main/src/windowing/GameWindow.ts:107-112`). The fork's current scope is macOS and GeForce NOW.

**2. Applies as-is.** No, and not close. Conflicts start at `main/build/script.mjs` and `main/electron-builder.yml`. Fork has diverged in nearly every main-process file the PR rewrites: `ipc/types.ts`, `main/src/main.ts`, `main/src/shortcuts/Shortcuts.ts` (the PR moves the whole action dispatch into a `runAction` copied from upstream, which lacks fork's copy modes, OCR fallback, and input ports), `main/src/windowing/GameWindow.ts`, `main/src/windowing/OverlayWindow.ts`, `renderer/src/web/Config.ts`, `renderer/src/web/price-check/PriceCheckWindow.vue`, `main/package.json`, `main/package-lock.json`. Also conflicting against `upstream/dev`.

**3. Review.**
- **Root helper.** `linuxHelper.start({ allDevices: true, elevation: "pkexec", ... })` runs a prebuilt native binary as root that reads every input device. Dependency is `"linux-evdev-wayland-helper": "^0.2.1"`: single maintainer (the PR author), three published versions, last published 2026-06-19 (npm registry metadata checked). The caret range accepts any later 0.2.x. The helper's C source was not reviewed (UNVERIFIED).
- **Predictable `/tmp` staging before privilege elevation.** `stageHelperBinary` copies the binary to `path.join(os.tmpdir(), "linux-evdev-helper")`, `chmod 0755`, then executes that path as root. The path is fixed and in a world-writable directory; anything running as the user can replace the file between copy and `pkexec`, turning a user-approved prompt into arbitrary root execution; a file pre-created there by another local user blocks startup.
- Removes the `if (process.env.VITE_DEV_SERVER_URL) return;` guard in `ConfigStore.save`, so dev runs write the real config; dev script opens a remote-debugging port.
- Violates the fork's parity rule: a Linux-only elevated daemon and a separate window-management path.
- Tester reports on the PR: helper could not start from the AppImage until staged to `/tmp` (the fix that introduced the issue above); hotkeys froze after first overlay open (later fixed); the one-key price check (`Ctrl+D`) does not work because key output still goes through uiohook/XTEST; numpad and F11/F12 hotkeys never match; price-check widget not shown because the window is hidden; clipboard unreadable while the game is focused unless launched with `--ozone-platform=x11`; several testers only got it working with `--ozone-platform=x11`. One commenter objects to a root daemon on principle.
- Bundles #985 with its regression (see above).

**4. Upstream status.** CI: Lint & Format FAILURE, Tests SUCCESS. No formal reviews. Maintainer (2026-06-19): no time to review yet, asked for more Wayland testers. Author's last update on the item-copy problem was 2026-06-25 (clipboard read "inconsistent"); last commit 2026-06-22. Meanwhile upstream dev merged `7bb7ba86` "Force X11 on Linux, like awakened-poe-trade (#1081)" on 2026-12-07, which is the opposite direction (always run under XWayland).

**5. Classification: REJECT.** Security posture (root input reader, `/tmp` exec race, unpinned single-maintainer binary), incomplete core flow, failing lint, heavy conflict with fork architecture, outside current fork scope, and superseded upstream. If Linux/Wayland support becomes a fork goal, evaluate dev commit `7bb7ba86` instead (6 files, +259/-18, mostly lockfile; patches the AppImage `AppRun` to append `--ozone-platform=x11` and forces X11 in dev mode); that is a merged dev commit, not one of the 8 open PRs, and was not audited in depth here.

---

### Not verified

- No test, type check, lint, or build was executed for any port candidate. "Applies" means `git apply --cached --check` against `origin/master` only.
- #1084, #1088: the PR tests were traced by hand against fork code; pass/fail on fork is UNVERIFIED.
- #1080: the abort mechanism is confirmed in `addon.c`; which listener threw in upstream #1073 is unknown and not reproduced.
- #1078: the Linux/Proton focus race was not reproduced (no Linux runtime). Whether GeForce NOW has the same race is unknown.
- #1003: the "click passes through to the game" claim was not reproduced.
- #985: lookup-semantics differences (multi-record items, duplicate matchers) were not analysed beyond the confirmed iterator regression.
- #964: the helper's C source and the 164-line `OverlayWindow.ts` change were only skimmed; tester reports are quoted from PR comments, not reproduced.
- Dev commits `88dfc8c0` and `7bb7ba86` are referenced as related work; only their stats and key hunks were read.

## Open upstream issues 38 to 554

Audited 2026-12-10 against fork `origin/master` at `19537de1` (app version 0.16.3, same as upstream master). Source read with `git show origin/master:<path>`; nothing was built or run. UNVERIFIED = not checkable from source alone.

Counts: FIX 6 (5 distinct changes), ALREADY-ADDRESSED 9, DEFER 17, SKIP 26.

| # | title | type | disposition | evidence / reason (with source paths) |
|---|---|---|---|---|
| 38 | Chrome saying virus detected | environment-specific limitation (unsigned Windows build, AV false positive) | DEFER | `main/electron-builder.yml` has no Windows signing config (targets `nsis` + `portable` only) and `mac.identity: null` (line 35). Needs a code-signing certificate or an OSS signing service; decide in the fork release phase. No fork release exists yet. |
| 47 | Lossless scaling not always working after the overlay closes | environment-specific limitation (third-party frame-gen tool attaches to the overlay window) | SKIP | The option added for this is present: `overlayAlwaysClose` (`renderer/src/web/Config.ts:167,179`, `renderer/src/web/price-check/PriceCheckWindow.vue:487`). Alt-tab re-attach is outside app control. Later mitigation `hideOverlayOnBlur` (`main/src/windowing/OverlayWindow.ts:215-234`) and `--no-overlay` exist; effect on Lossless Scaling UNVERIFIED. |
| 55 | See if gem tag is needed | obsolete | SKIP | Gems are in data and tradeable now: 870 `"namespace": "GEM"` rows in `renderer/public/data/en/items.ndjson`; gem categories mapped in `renderer/src/web/price-check/trade/pathofexile-trade.ts:77`. |
| 87 | White Screen Overlay | environment-specific limitation (transparent overlay on some GPUs/handhelds) | SKIP | Reports tie it to iGPU vs eGPU and handhelds; not reproducible from source. Workaround `--no-overlay` (`docs/cmd-flags.md:8`); that mode has the crash in #393, see FIX D. |
| 96 | The overlay is on the wrong monitor on Wayland | plausible bug not reproduced | DEFER | `main/src/windowing/OverlayWindow.ts:44-54` spreads `OVERLAY_WINDOW_OPTS` from `electron-overlay-window` unchanged; the `type: "normal"` override suggested in the thread is not applied. Small code, but needs a multi-monitor Linux Wayland/X11 runtime to validate (taskbar/overview side effects). |
| 97 | W10 Flagging as Wacatac.B!ml | duplicate of #38 | SKIP | Same unsigned-build false positive as #38. |
| 106 | Exiled Exchange stops AMD Fluid Motion Frames | environment-specific limitation | SKIP | Driver frame-gen disabled by any overlay window; reporter confirmed `--no-overlay` works. `hideOverlayOnBlur` (`main/src/windowing/OverlayWindow.ts:215-234`) UNVERIFIED on AMD. |
| 115 | Common Issues - Read before creating new issues | question-support (pinned upstream index) | SKIP | Upstream meta issue. Fork equivalent is `docs/issues.md`. |
| 133 | Do you plan implement in EE2 work with Geforce Now | feature request | ALREADY-ADDRESSED | Fork: GFN detection `ipc/HostEnvironment.ts:81-122`; clipboard-failure guidance and opt-in OCR fallback `main/src/shortcuts/Shortcuts.ts:324-352,388-416`; `docs/gfn-feasibility.md`, `docs/ocr-guide.md`. Experimental; no live GFN session validated (`PROJECT_STATUS.md:196`). |
| 212 | [Not Recognized Modifier] - Time lost jewels | game-data update | ALREADY-ADDRESSED | Commenter confirmed fixed 2025-09-06. `renderer/public/data/en/stats.ndjson` has 91 lines matching "Small Passive Skills in Radius also grant"; `Time-Lost Ruby` present in `items.ndjson`. Runtime parse UNVERIFIED. |
| 215 | Does not run on macos | environment-specific limitation (Accessibility permission, unsigned app) | ALREADY-ADDRESSED | Fork onboarding loop `main/src/main.ts:33-75` (dialog, opens Accessibility settings, waits for grant); `docs/macos-setup.md`. Gatekeeper behaviour of an unsigned release build (`main/electron-builder.yml:35`) UNVERIFIED (`docs/macos-qa.md:29`). |
| 229 | add mouse button support for chat commands | feature request | DEFER | Not implemented: `renderer/src/web/settings/HotkeyInput.vue:3` captures `keyup` only; `ipc/KeyToCode.ts` has no mouse codes. Medium: hotkey model + uiohook mouse events in `main/src/shortcuts/Shortcuts.ts`. |
| 242 | EE2 doesn't detect PoE2 window if launched with gamescope | environment-specific limitation | DEFER | Attach is by X11 window title via `electron-overlay-window` (`main/src/windowing/GameWindow.ts:83`); a nested gamescope/Wayland game is not visible to it. Fork window discovery (`GameWindow.ts:93-120`) does not change this. Needs Linux gamescope runtime. |
| 265 | Alternate keyboard layouts are buggy, especially on KDE/Linux | environment-specific limitation (uiohook key codes are layout-independent) | DEFER | Copy chord is sent as uiohook key codes (`main/src/shortcuts/CopyInput.ts:22-26`), so "C" lands on the physical QWERTY-C key under Dvorak. Fix is layout-aware mapping; needs Linux/alt-layout runtime. Workarounds in fork: manual item text (`renderer/src/web/overlay/manual-item-text.ts`), OCR fallback. |
| 276 | Chat commands | plausible bug not reproduced | DEFER | `main/src/shortcuts/text-box.ts:26-46`: `@last` relies on the game's Ctrl+Enter prefill; `/` commands skip Ctrl+A (`AUTO_CLEAR`, lines 8-15, 41-43), matching the reported "@nick/leave". No delays between key taps. Needs live game to confirm and tune. |
| 279 | Update pages | question-support (upstream docs task) | SKIP | Upstream tracking task. Fork docs already have `docs/features.md`, `docs/quick-start.md`; docs work is in flight on `origin/chore/fork-docs-and-setup`. |
| 280 | Update DEVELOPING.md | question-support (docs task) | ALREADY-ADDRESSED | On `origin/master` `DEVELOPING.md:13` still links the Kvan7 workflow and says "as of 2023-12-03". The in-flight branch `origin/chore/fork-docs-and-setup` (`ba8dd4b6`) changes `DEVELOPING.md` (22 lines); not merged yet. |
| 284 | Publish to WinGet | feature request | SKIP | Out of scope until the fork publishes releases; `main/electron-builder.yml` has no winget step. |
| 286 | Age of an item in the stash | feature request | SKIP | Maintainer declined (needs persistent local tracking or a new account-search widget). Out of fork scope. |
| 295 | Polls/Discussions, Feedback wanted! | question-support (upstream meta) | SKIP | Upstream discussion pointer. |
| 297 | Support for Steam Deck | environment-specific limitation | SKIP | Game Mode is gamescope (same root cause as #242); Desktop Mode blocked by controller input. Unsupported, no device to test. |
| 303 | [Linux] [Browser] Can't close Price Check Menu | plausible bug not reproduced | FIX | Logic defect confirmed by reading, reporter's settings unknown: `renderer/src/web/price-check/PriceCheckWindow.vue:486-499` and `renderer/src/web/overlay/OverlayWindow.vue:348-364` test `overlayAlwaysClose` before `!Host.isElectron`, so a browser client with "Always fully close the overlay" enabled sends `focus-game`, which main ignores unless `isInteractable` (`main/src/windowing/OverlayWindow.ts:106-114`). Default settings take the `wm.hide` path. Upstream PR #433 (merged 2025-02-24, `main/src/windowing/WidgetAreaTracker.ts`) is present. See FIX C. |
| 310 | chaos damage not accounted for in dps calcs for weapons | confirmed bug (upstream calls it a deliberate omission) | DEFER | Still present: `renderer/src/parser/Parser.ts:1039-1141` parses physical/elemental/fire/cold/lightning lines but no "Chaos Damage:" line; `renderer/src/parser/ParsedItem.ts:58` `weaponCHAOS` is never assigned; `renderer/src/web/price-check/filters/pseudo/item-property.ts:182` chaos stat commented out; total DPS = pdps + edps (`item-property.ts:251-255`, `renderer/src/web/item-check/ItemInfo.vue:77-79`). UNVERIFIED whether the trade2 `dps` filter includes chaos; check live before changing. |
| 330 | EE2 don't work via VPN connection | environment-specific limitation | SKIP | Reporter says `localhost` is unreachable with the VPN on; overlay loads `http://localhost:<port>` (`main/src/windowing/OverlayWindow.ts:79-80`). Root cause UNVERIFIED, not reproducible here. |
| 338 | Price check not working - Not copying item text | question-support | SKIP | Thread shows a hotkey mismatch (pressing Ctrl+V while Ctrl+D was configured); no `copy-item` action in logs. No defect identified. |
| 341 | Feature Request - Post Death Diagnostics | feature request | SKIP | New widget plus persistent logging; out of fork scope. |
| 349 | Intermittent Issue with Ctrl+D and Clipboard on macOS M1 Pro | confirmed bug (root cause in thread: Ctrl+Alt+C dropped under Wine/D3DMetal, plain Ctrl+C works) | ALREADY-ADDRESSED | Fork copy modes: `ipc/CopyChord.ts:8` (plain = Ctrl only), `main/src/shortcuts/CopyInput.ts:15`, setting in `renderer/src/web/settings/general.vue:50-52`; OCR/manual fallback `main/src/shortcuts/Shortcuts.ts:324-352`. Residual: re-asserting game focus before the synthetic copy is not done (UNVERIFIED on macOS); plain text has no roll ranges, which triggers FIX A. |
| 353 | New cheatsheets for poe2? | question-support (upstream tracking) | SKIP | Upstream idea tracker pointing at a discussion. |
| 367 | Allow the @last placeholder to be replaced universally | feature request | DEFER | `main/src/shortcuts/text-box.ts:26-37` handles `@last` only at the start or end. A general version needs clipboard polling or Client.txt parsing; design unresolved upstream (Kakao client). |
| 376 | Add localization support for hover view | feature request | DEFER | Blocked by #377; needs text generation from trade stat hashes. Large. |
| 377 | Update listings hover view | feature request | DEFER | `DisplayItem` (`renderer/src/web/price-check/trade/pathofexile-trade.ts:499-530`) and `trade/TooltipItem.vue` exist; no link between result stats and price-check filters. Large upstream roadmap item. |
| 378 | Parse filter/stats from trade result object | feature request | DEFER | No `resultFilterLink` type anywhere in `renderer/src/web/price-check/trade`. Part of #377. |
| 379 | Parse values from stats on result | feature request | DEFER | Tooltip parsing exists and is tested (`renderer/specs/web/price-check/trade/pathofexile-trade.test.ts`, 4 tests) but rolls are not linked to parsed stats. Part of #377. |
| 380 | Add comparison with user item for each listing | feature request | DEFER | Depends on #377-#379 and #458. |
| 382 | [PoE2] - Remove support unneeded stuff from support gem | confirmed bug | FIX | Still present: `renderer/src/web/price-check/filters/create-item-filters.ts:560-563` sets `filters.gemLevel` unconditionally. Support gems have no "Level:" line, so `parseGem` (`renderer/src/parser/Parser.ts:823-850`, skips `ItemCategory.SupportGem`) leaves `gemLevel` undefined; `undefined < 19` is false, so an enabled empty "Level:" filter renders (`filters/FiltersBlock.vue:89-93`). Same code on upstream master. See FIX B. |
| 393 | Library in Tracking Mode | confirmed bug | FIX | Screenshot: "Error: You are using the library in tracking mode" from `OverlayController.activateOverlay`. Still present: with `--no-overlay` no BrowserWindow is created (`main/src/windowing/OverlayWindow.ts:37`), yet `assertOverlayActive` (`OverlayWindow.ts:95-104`) always calls `OverlayController.activateOverlay()`, which throws when no window is attached (`electron-overlay-window@4.0.2` `dist/index.js:179-182`). Reached from the overlay hotkey (`main/src/shortcuts/Shortcuts.ts:267-269`) and `main/src/windowing/WidgetAreaTracker.ts:83,93`. Same code on upstream master. See FIX D. |
| 424 | Add empty suffix/prefix rule | feature request | ALREADY-ADDRESSED | Implemented upstream and inherited: `renderer/src/web/price-check/filters/create-stat-filters.ts:179,657` (`item.has_empty_modifier`), `filters/FilterModifierItemHasEmpty.vue:44-50`. |
| 425 | .exe file won't run to install | environment-specific limitation | SKIP | Resolved in thread by moving the installer / clean reinstall. Not an app defect. |
| 427 | Mac - crash on startup | environment-specific limitation (permission race + macOS 15.3 bug) | ALREADY-ADDRESSED | Fork waits for the Accessibility grant instead of exiting: `main/src/main.ts:33-75`. Thread attributes the rest to macOS 15.3, fixed in 15.4. UNVERIFIED on a release build. |
| 432 | shortcuts control + D not working | plausible bug not reproduced | ALREADY-ADDRESSED | Logs show `copy-item` fired but Ctrl+Alt+C produced no text while manual Ctrl+C worked. Fork plain copy mode covers that case (`ipc/CopyChord.ts:8`, `renderer/src/web/settings/general.vue:50-52`) and failure guidance is shown (`main/src/shortcuts/Shortcuts.ts:324-352`). UNVERIFIED for this user's machine. |
| 440 | Ctrl + D | obsolete (stale item data) | SKIP | Screenshot is "Unknown item" for `Expert Feathered Tiara` (Korean client). "Expert" bases no longer exist: 0 matches in `renderer/public/data/en/items.ndjson` and `ko/items.ndjson`; `Feathered Tiara` is present. |
| 451 | Trader link copy | feature request | FIX | Not implemented: `renderer/src/web/price-check/trade/TradeLinks.vue:4-23` has only `@click` handlers. Maintainer posted a working snippet (right-click copies the link). See FIX E (optional, small). |
| 452 | Price checking does not work when using a gamepad (Ctrl+D) | obsolete (upstream-game problem) | SKIP | Maintainer 2026-02-19: PoE2 now supports advanced description copy in controller mode. Residual plain-text handling is covered by FIX A (#471/#552). |
| 458 | Link resultFilterLink objects on display item to filters | feature request | DEFER | No stat-by-hash lookup or link objects exist; part of #377. |
| 467 | Running EE2 limits POE2 to 60FPS when game is in foreground | environment-specific limitation (G-Sync/FreeSync with an overlay window) | SKIP | Thread links the cause to VRR with a transparent topmost window. Mitigations `hideOverlayOnBlur` (`main/src/windowing/OverlayWindow.ts:215-234`) and `--no-overlay`; UNVERIFIED on affected hardware. |
| 470 | Cloudflare issue after installing | environment-specific limitation | SKIP | Cloudflare challenge on the trade site (VPN/IP reputation); no app defect identified. |
| 471 | Unexpected behavior when using mouse/keyboard to price check in controller mode | confirmed bug | FIX | Cause is item text without roll ranges. Symptom 1 (fill ± ignored): see #552 / FIX A. Symptom 2 (unique stats hidden as "Roll is not variable"): `renderer/src/web/price-check/filters/create-stat-filters.ts:588-594` hides every unique stat without bounds; fixing that needs per-unique roll data, DEFER. Game side now copies advanced text in controller mode (maintainer 2026-02-19), but the fork's plain copy mode, manual entry and OCR produce the same text shape. |
| 479 | Afmf2 frame generation | duplicate of #106 | SKIP | Same AMD driver frame-gen limitation. |
| 494 | HOTCOOL price check: Invalid query | plausible bug not reproduced | DEFER | Request path `renderer/src/web/price-check/trade/pathofexile-trade.ts:1271-1281`; host chosen in `renderer/src/web/Config.ts:92-103`. Probed 2026-12-10: `pathofexile.tw/api/trade2/search/<league>` accepts an empty query and an app-shaped query (status `securable`, category, collapse, price); it rejects English base names ("Unknown item base type"), so localized names from `renderer/public/data/cmn-Hant/items.ndjson` must match the TW site. May already be fixed server-side; needs a Hotcool client to confirm. |
| 502 | Randomly exceeding trade limit | plausible bug not reproduced | SKIP | No repro steps or logs; one follow-up was Cloudflare blocking. Limiter code `renderer/src/web/price-check/trade/common.ts:51-57` gives no lead. |
| 504 | Some rares are not searchable when using Korean | game-data update | ALREADY-ADDRESSED | Maintainer reported a fix the same day; fork has `ko` modifier regex (`renderer/public/data/ko/client_strings.js:57-58,159`) and the stats from the reported items exist in `renderer/public/data/ko/stats.ndjson`. Runtime parse UNVERIFIED. |
| 513 | Shortcuts not working with PROTON_ENABLE_WAYLAND=1 | environment-specific limitation | DEFER | Global hotkeys come from `uiohook-napi` (`main/package.json:26`), which is X11-only; a Wayland-native game window never delivers key events. Needs a compositor-specific path (portal GlobalShortcuts or helper). Large, needs Linux runtime. |
| 516 | App crash on install, and crash after install on launch exe. Windows 11 | plausible bug not reproduced | SKIP | Only evidence is a Windows fault record (exception 0x80000003 in v0.9.3, old Electron). Not assessable; fork is on Electron 45. |
| 518 | App using too much CPU | plausible bug not reproduced | SKIP | Single report, installer build only, no profile; not assessable from source. |
| 525 | Neither the installer or the portable start | environment-specific limitation | SKIP | Workaround in thread: run installer as administrator / install for all users. No logs. |
| 526 | EE2 not compatible with RTX HDR | environment-specific limitation | SKIP | Request was "hide the overlay window when nothing is shown". That exists now, inherited from upstream `28dd6072` (2026-08-28): `hideOverlayOnBlur`, `main/src/windowing/OverlayWindow.ts:215-234`, setting in `renderer/src/web/settings/general.vue:119-124`. Effect on RTX HDR UNVERIFIED. |
| 552 | Automatic +- Fill values is not being applied to price check on mac | confirmed bug | FIX | Screenshot shows stats without tier info (plain item text). Without roll ranges `parseRoll` sets `min = max = value` (`renderer/src/parser/stat-translations.ts:318-323`); the default is then clamped to those bounds (`renderer/src/web/price-check/filters/create-stat-filters.ts:533-534`, also `:330-331` and `filters/pseudo/index.ts:574-575`), so ±% always collapses to the exact value. Affects the fork's plain copy mode, manual entry and OCR text. With advanced text the clamp to the tier range is expected behaviour. See FIX A. |
| 554 | Add unit tests for pathofexile-trade.ts | question-support (test task) | DEFER | `renderer/specs/web/price-check/trade/pathofexile-trade.test.ts` exists but has 4 tests, all tooltip parsing; `createTradeRequest` and `requestTradeResultList` are untested. Add coverage alongside changes to that file. |

### FIX candidates

#### FIX A - Fill ±% ignored when item text has no roll ranges (#552, #471 symptom 1)
- Files: `renderer/src/web/price-check/filters/create-stat-filters.ts` (lines 330-331 and 533-534), `renderer/src/web/price-check/filters/pseudo/index.ts` (574-575); probably a flag on `ParsedItem` set in `renderer/src/parser/Parser.ts` (plain path `parseModifiersPoe2` at 1229 vs advanced path `parseModifiers` at 1298). Tests in `renderer/specs/web/price-check/filters/create-stat-filters.test.ts`. Rough size: 30-50 lines plus tests.
- Root cause: `renderer/src/parser/stat-translations.ts:318-323` falls back to `min = max = value` when the text has no `(min-max)` ranges; `filterDefault` is then clamped with `Math.max(default.min, bounds.min)` / `Math.min(default.max, bounds.max)`, which pins it to the exact value. A stat with a fixed value in advanced text looks identical at roll level, so the distinction has to be made per item (text had mod-info lines or not).
- Test: parse a plain-text rare (no `{ Prefix Modifier ... }` lines) with `searchStatRange: 10` and assert `roll.default.min` is about 10% below the value; assert an advanced-text rare still clamps to its tier range. Manual: set copy mode to compatibility (plain) and price check a rare.

#### FIX B - Support gems show an empty, enabled "Level" filter (#382)
- Files: `renderer/src/web/price-check/filters/create-item-filters.ts` (560-563; same pattern at 514-518 and 530-534). Tests in `renderer/specs/web/price-check/filters/create-item-filters.test.ts`. Rough size: 3-6 lines plus a test.
- Root cause: `filters.gemLevel` is created with `item.gemLevel!` even when the parser found no level; `undefined < 19` evaluates false, so the filter is enabled with no value.
- Test: build filters for the "Martial Tempo" text from the issue (current data name is `Rapid Attacks I`) and assert `filters.gemLevel` is undefined; assert a skill gem with a level still gets the filter.

#### FIX C - Browser client cannot close the price check when "Always fully close the overlay" is on (#303, hypothesis)
- Files: `renderer/src/web/price-check/PriceCheckWindow.vue` (486-499), `renderer/src/web/overlay/OverlayWindow.vue` (348-364). Rough size: reorder two `if` chains, about 6 lines.
- Root cause: `overlayAlwaysClose` is checked before `!Host.isElectron`, so a browser client sends `OVERLAY->MAIN::focus-game`, which `assertGameActive` ignores when `isInteractable` is false (`main/src/windowing/OverlayWindow.ts:106-114`). Not confirmed as the reporter's exact case.
- Test: start with `--no-overlay`, enable the setting, paste an item in the browser, click the close button. Component-level: mount with `Host.isElectron` false and assert `wm.hide` is called.

#### FIX D - Overlay hotkey throws "You are using the library in tracking mode" under `--no-overlay` (#393)
- Files: `main/src/windowing/OverlayWindow.ts` (95-104; guard `assertOverlayActive` when `this.window` is undefined, before `isInteractable` is set). Rough size: 2-4 lines.
- Root cause: `OverlayController.activateOverlay()` throws when no BrowserWindow was attached, and `--no-overlay` attaches none. Callers: `main/src/shortcuts/Shortcuts.ts:269`, `main/src/windowing/WidgetAreaTracker.ts:83,93`. `--no-overlay` is the documented workaround for #47, #87, #106, #467, #479, #526, so this crash hits those users.
- Test: run `--no-overlay`, press the overlay hotkey (Shift+Space); no main-process error dialog and price check still opens in the browser.

#### FIX E - Right-click a trade link button to copy the URL (#451, optional small feature)
- Files: `renderer/src/web/price-check/trade/TradeLinks.vue` (buttons at 4-23, setup at 45-64). Rough size: about 8 lines.
- Root cause: feature never landed upstream; maintainer's snippet uses `@contextmenu.prevent` with `navigator.clipboard.writeText(props.getLink())`.
- Test: right-click "Trade" after a price check and paste; verify in both the Electron overlay and a browser client (clipboard API needs focus and a localhost origin).

## Open upstream issues 555 to 910

Method: every open issue in the range read with comments (58 issues). Fork source read only through `git show origin/master:<path>` / `git grep origin/master`. Nothing was executed against the game, Windows, or Linux; regex claims were checked with standalone `node` snippets. UNVERIFIED = could not be confirmed from source.

| # | title | type | disposition | evidence / reason (with source paths) |
|---|---|---|---|---|
| 555 | Generalize currency elements | feature request (owner task, no spec) | SKIP | No behaviour described; nothing to verify. Out of scope. |
| 571 | EE2 Frame Rate Issues with AMD Freesync Enabled | environment-specific limitation | DEFER | Overlay is a transparent always-on-top `BrowserWindow` (`main/src/windowing/OverlayWindow.ts:44-54`). Fork inherits two mitigations: `--no-overlay` (`OverlayWindow.ts:37`, `docs/cmd-flags.md:8`) and opt-in "hide overlay on blur" that hides the window when nothing is rendered (`OverlayWindow.ts:215-234`, `renderer/src/web/settings/general.vue:119`, default off `renderer/src/web/Config.ts:180`). Whether hiding restores VRR is UNVERIFIED; needs Windows + VRR hardware before changing the default. |
| 575 | Application can't install properly | plausible bug not reproduced (NSIS `System.dll` 0xc0000005 on Win11 24H2) | DEFER | Fork `main/electron-builder.yml` has the same `nsis: oneClick: false / allowToChangeInstallationDirectory: true` as upstream. Upstream tried `oneClick: true` (3732270d) and reverted it (37b8ff1c); a commenter reports `oneClick: true` fixes it locally. Fork has no release yet; `portable` target is the workaround. Needs a Win11 24H2 machine to validate any installer change. |
| 578 | installing update resets | plausible bug not reproduced | SKIP | One-line report, 0.11.3, no comments. `main/src/AppUpdater.ts:26-67` is stock electron-updater. UNVERIFIED, not reproducible here. |
| 579 | CTRL+scrolling through tabs gets stuck randomly | plausible bug not reproduced | DEFER | `main/src/shortcuts/Shortcuts.ts:111-121` sends arrow keys only when the cursor is outside `isStashArea` (`Shortcuts.ts:468-482`), whose rectangle uses fixed fractions (154/1600..1192/1600 and `uiSidebarWidth`). If that rectangle does not match PoE2's own Ctrl+scroll zone, both or neither handle the wheel, which matches "stuck or jumps 2 tabs". Hypothesis UNVERIFIED; needs live game to calibrate. |
| 618 | Desecrated mods can have not all modifiers unveiled at once | duplicate (remaining work = #728) | SKIP | Total unrevealed count is already sent: `renderer/src/web/price-check/filters/create-item-filters.ts:457-466` and `renderer/src/web/price-check/trade/pathofexile-trade.ts:1227-1250` (`pseudo.pseudo_number_of_unrevealed_mods`). Per prefix/suffix split is #728. |
| 636 | Disables G-Sync | duplicate of #571 | SKIP | Same overlay-window cause and mitigations as #571. |
| 638 | Exile Exchange removed from PC and can't instal again | duplicate of #575 | SKIP | Same installer failure; reporter recovered a day later. |
| 646 | Exiled Exchange 2 unable to access TRADE | question-support | SKIP | `net::ERR_NETWORK_ACCESS_DENIED` from GGG/Cloudflare IP flagging (GGG support reply in thread). Proxy already sends session cookies (`main/src/proxy.ts:45-54`), so the built-in browser login workaround applies. Upstream-service problem. |
| 668 | 0.12.1 problem to check price (Traditional Chinese) | game-data update | SKIP | Owner attributed it to pseudo stats missing on the Chinese realm at 0.12.1. Fork `renderer/public/data/cmn-Hant/stats.ndjson` was regenerated 2026-09-05 (572c1925) and now has matchers such as `增加#%能量護盾`, while the reported text is `能量護盾增加 89(80-91)%`. Cannot tell which form the live client emits today. UNVERIFIED. |
| 673 | EE2 Overlay not functioning CachyOS | environment-specific limitation (Wayland) | FIX | Electron >= 38 runs as a native Wayland client by default (electron `docs/breaking-changes.md`, 38.0); fork uses `electron ^45.6.1` with X11-only `electron-overlay-window 4.0.2` (`main/package.json`) and never forces X11 (`git grep -i ozone origin/master -- main` is empty; `main/src/main.ts:25-28`). Fork docs only link back to this upstream issue (`docs/issues.md:53`). Awakened PoE Trade fixed the same thing with a 3-line change (SnosMe/awakened-poe-trade 9b2b5e3d). See FIX candidates. Effect UNVERIFIED without a Linux Wayland session. |
| 680 | Windows update, EE2 unusable (admin rights dialog) | question-support | SKIP | Working as designed: explicit dialog at `main/src/windowing/OverlayWindow.ts:177-189`; requirement documented in `docs/download.md:42-44`. |
| 695 | EE2 holds Ctrl+Alt+C (Yolomouse conflict) | environment-specific limitation | ALREADY-ADDRESSED | Fork item copy mode `plain` sends only Ctrl+C (`ipc/CopyChord.ts:8`, `renderer/src/web/settings/general.vue:50-52`), avoiding the Ctrl+Alt+C chord another app grabs; modifier release is enforced after the copy (`main/src/shortcuts/CopyInput.ts:27-32`). Not runtime-tested with Yolomouse. |
| 697 | Overlay is misaligned in 0.12.3 | obsolete | SKIP | Cause was `windowOpts.type = "notification"` (upstream ef389554), reverted upstream in 0bb1e916 (2025-12-20). Fork has no such option (`git grep notification origin/master -- main/src` is empty; `OverlayWindow.ts:44-54`). The later 0.13.10 mixed-DPI multi-monitor comment is UNVERIFIED and needs Linux. |
| 703 | EE2 can't work properly in administrator mode | plausible bug not reproduced | SKIP | Log shows the hotkey fires and the clipboard stays empty. Cannot reproduce. Fork now surfaces guidance/OCR suggestion on that failure (`main/src/shortcuts/Shortcuts.ts:324-352`) and has manual item-text entry (`renderer/src/web/overlay/WidgetMenu.vue:59-71`). UNVERIFIED. |
| 712 | Enable goodness for unique items maybe | feature request | SKIP | Empty owner note. Out of scope. |
| 717 | Add ttl to CE (stack size) valuation | feature request | SKIP | Empty owner note. Out of scope. |
| 726 | Pre-highlight async trade location | feature request | SKIP | Empty owner note; needs live game. Out of scope. |
| 728 | Add veiled prefix/suffix to items with more than one veiled mod | confirmed gap | FIX | Fork sends only the total (`pathofexile-trade.ts:1233`), although `pseudo.pseudo_number_of_unrevealed_prefix_mods` / `_suffix_mods` exist in data (`renderer/public/data/en/stats.ndjson:30-31`, `renderer/specs/data/stats.json:143-149`) and each veiled mod already carries `info.generation` (`renderer/src/parser/advanced-mod-desc.ts:121-127`). See FIX candidates. |
| 730 | Investigate new OCR methods maybe? | feature request | ALREADY-ADDRESSED | Fork added a Tesseract-based item OCR path with bundled models: `main/src/vision/link-main.ts:42-56`, `main/src/shortcuts/Shortcuts.ts:388-423`, `main/ocr-languages.json`, `docs/ocr-guide.md`. Heist-gem OCR (`Shortcuts.ts:124-156`) is unchanged. |
| 731 | Add performance integration tests maybe | feature request | SKIP | Tooling task. Out of scope. |
| 734 | Check item level floor to brackets for other items | feature request | SKIP | Empty owner note. Out of scope. |
| 737 | Add Sanctify goodness calculation maybe | feature request | SKIP | Empty owner note. Out of scope. |
| 747 | Unknown Accuracy modifier on Chieftain Cuirass | plausible bug not reproduced | SKIP | Screenshot shows a phantom "196 to Accuracy Rating, Explicit, Tier 1" not present in the copy text. Owner cannot reproduce. No module-level mutable state found in `renderer/src/parser` or `renderer/src/web/price-check/filters` (grep only). UNVERIFIED. |
| 752 | warn [ClipboardPoller] No item text found (Steam client) | question-support | SKIP | No hotkey log, not reproducible. Fork gives guidance and optional OCR when the clipboard read fails (`Shortcuts.ts:324-352`); `docs/nothing-happens.md` covers the cause. |
| 754 | Add handling of non-currency items from poe ninja | feature request | SKIP | Types exist (`renderer/src/web/background/Prices.ts:35`); behaviour UNVERIFIED. Out of scope. |
| 769 | Tool is fetching league names for poe1 | confirmed bug, fixed | ALREADY-ADDRESSED | Fork loads `/api/trade2/data/leagues` (`renderer/src/web/background/Leagues.ts:52-54`) and the Browser button opens the trade2 URL (`renderer/src/web/price-check/BackgroundInfo.vue:58-60`). Inherited from upstream 0.15.4. |
| 777 | Known POE2 bugs effecting EE2 | question-support (tracker) | SKIP | Tracker only; items are #836 and #900. |
| 779 | "A JavaScript error occurred in the main process" | confirmed bug, fixed | ALREADY-ADDRESSED | Uncaught errors are logged instead of raising the dialog (`main/src/main.ts:98-103`); proxy request errors are handled (`main/src/proxy.ts:70-73`). Inherited. Connection resets to `api.exiledexchange2.dev` are network-side. |
| 793 | 0.13.7 - AppImage issue | duplicate of #673 | SKIP | Same Electron-on-Wayland cause; resolved by `--ozone-platform=x11` in thread. Covered by the #673 fix. |
| 804 | Setting corrupted to any? | feature request | SKIP | Declined by the owner (one click toggles it). Out of scope. |
| 808 | Add back base item for all again | feature request | DEFER | Owner applied a partial change; a contributor's config option is upstream PR #1015 (open, 8 files, not in fork). Port only after upstream reviews it. |
| 809 | 0.13.8: Parse error on unidentified rare boots | confirmed bug, fixed | ALREADY-ADDRESSED | `REQUIRES_LINE` at `renderer/public/data/en/client_strings.js:180` matches `Requires: 78 (unmet) Intelligence` and `Requires: 113 (unmet) Intelligence` (checked with node). Inherited. |
| 811 | J'arrive pas a voir le montant (French) | feature request, now shipped; residual confirmed bug | FIX | French is selectable (`renderer/src/web/settings/general.vue:14`, `renderer/public/data/fr`). But `MODIFIER_LINE` at `renderer/public/data/fr/client_strings.js:160` starts with `(?<type>[^"]+)`, which swallows the whole `« name » (Palier : N)` text, so name, tier, and prefix/suffix are never captured (node check: groups = `{type: <whole line>}`). Source of the regex: `dataParser/src/constants/client_string_data.py:305`. See FIX candidates. Whether the full item now parses is UNVERIFIED (parser not run). |
| 814 | cant open overlay with shift space | question-support | SKIP | No version, log, or details. |
| 816 | Overlay fails to appear over PoE2 on Linux since v2-0.13.6 | duplicate of #673 | SKIP | Owner pointed to #673; same Wayland default. Covered by the #673 fix. |
| 817 | Overlay failing to load CachyOS | duplicate of #820 | SKIP | KWin Wayland with 1.45x scaling; overlay shown but not interactive without auto-hide. Same class as #820. UNVERIFIED. |
| 818 | Missing libfuse2 when trying to launch AppImage | environment-specific limitation | SKIP | AppImage runtime needs FUSE 2 on the host; not an app bug. Mention `libfuse2` in the Linux doc section added for #673. |
| 819 | An error occurred while parsing the item (Spanish unique) | plausible bug not reproduced | SKIP | 0.13.8. es `REQUIRES_LINE` and `MODIFIER_LINE` (`renderer/public/data/es/client_strings.js:160,181`) match the sample lines (node check); upstream Spanish fix 2fd8bce2 (2026-06-16) is in fork history. Full parse not run. UNVERIFIED, likely obsolete. |
| 820 | Linux overlay non-responsive in v0.13.8 | environment-specific limitation | DEFER | Several users report the price-check window stays click-through even with X11 flags. Depends on X11-only `electron-overlay-window 4.0.2` (`main/package.json`) and compositor focus rules. Needs a Linux Wayland/XWayland session; re-test after the #673 change. |
| 823 | Check augment price when checking items | feature request | ALREADY-ADDRESSED | `renderer/src/web/price-check/trade/ExtractionValue.vue:59-90` compares socketed augment prices with Orb of Extraction; mounted in `TradeListing.vue:157`. Inherited. |
| 826 | bonded mods show up? | plausible bug not reproduced | SKIP | No copy text ("need to find one"). Only handling found: `renderer/src/parser/Parser.ts:1364` excludes `Bonded` refs from augment matching. UNVERIFIED. |
| 832 | Private League pricechecking doesn't work | question-support | FIX | Works after signing in through the built-in browser; documented in `docs/private-leagues.md`. The in-app field shows only "or Private League" (`renderer/public/data/en/app_i18n.json:389`, `renderer/src/web/price-check/settings-price-check.vue:29`), so the "Invalid query" error gives no hint. Tiny hint text; see FIX candidates. |
| 836 | Cannot parse "Cast on *" meta skill gems | upstream-game bug, worked around | ALREADY-ADDRESSED | Clipboard poller accepts text starting with the rarity line (`main/src/shortcuts/HostClipboard.ts:161-173`); parser handles a missing item class (`renderer/src/parser/Parser.ts:579-583, 657-659, 2279-2282`). Inherited; not runtime-tested. |
| 848 | Code cleanup | feature request (refactor task) | SKIP | Cosmetic; 113 relative `../` import lines remain in `renderer/src`. Would create merge noise against upstream. |
| 849 | "ć" typed instead of "Y" in chat | question-support | SKIP | Owner attributes it to a hotkey conflict. Ctrl+Alt+C equals AltGr+C on some layouts, so `plain` copy mode (`ipc/CopyChord.ts:8`) may avoid it. UNVERIFIED hypothesis; insufficient detail. |
| 855 | Overlay breaks Nvidia Reflex ingame | duplicate of #571 | SKIP | Same overlay-window cause; reporter confirmed `--no-overlay` works. |
| 858 | Remove item name translation check | feature request (cleanup pending GGG fix) | SKIP | Fallback still present at `renderer/src/parser/Parser.ts:354-371`. Removing it depends on GGG fixing forum thread 3913283; UNVERIFIED and harmless to keep. |
| 865 | Look into trade history api | feature request | SKIP | Empty owner note. Out of scope. |
| 869 | Campaign timings | feature request | SKIP | Upstream work in progress (`docs/client-log-parser.md`). Out of scope. |
| 870 | Toggle for swapping price check and item check | feature request | SKIP | Empty owner note; no such option in `renderer/src/web/Config.ts`. Out of scope. |
| 871 | Regex gen, price in range | feature request | SKIP | Empty owner note. Out of scope. |
| 872 | Full controller support investigation | feature request | SKIP | Large; no controller input code in `main/src`. Out of scope. |
| 891 | list for me for when i get home from work | game-data update | DEFER | Owner checklist for the 0.5 league (new client strings, emotions, artifacts, crafted mods). Partly ticked. Needs data regeneration and live samples. |
| 899 | Rebound chat hotkey breaks hideout (F5) and other hotkeys | confirmed bug (from source) | FIX | `main/src/shortcuts/text-box.ts:29,33,40,51` always taps `Key.Enter` to open chat; `main/src/host-files/GameConfig.ts:87-89` reads only `show_advanced_item_descriptions` from the game config. See FIX candidates. |
| 900 | Trying to price check from chat linked items | upstream-game bug | DEFER | Chat-linked items copy as plain text without `{ ... }` mod lines. `parseModifiers` returns `SECTION_SKIPPED` unless a mod-info/enchant/rune/grants-skill line is found (`renderer/src/parser/Parser.ts:1298-1319`), so explicit mods are dropped. Read from source, not run. The fork's own OCR draft path builds the same plain shape (`Parser.ts:232-264`; its test asserts only rarity, `renderer/specs/Parser/integration.test.ts:18-29`), so a plain-line fallback (existing `parseModifiersPoe2`, `Parser.ts:1229-1296`) would serve both. Medium size; needs real PoE2 chat-copy fixtures. |
| 902 | Price check not functional on linux | environment-specific limitation | SKIP | Clipboard regression in Proton Experimental; reporters fixed it by switching to Proton 10.0-4. Fork already carries the Proton/KDE clipboard workarounds (`main/src/shortcuts/HostClipboard.ts:59-69`). |
| 910 | failed to load leagues | plausible bug not reproduced (Cloudflare/GGG rate limit) | DEFER | PoE1-URL part is fixed (see #769). Remaining reports: "Rate limit exceeded" on the first request, cured by deleting Electron session data or signing in. Fork has `docs/failed-load-leagues.md` and Retry/Browser buttons (`BackgroundInfo.vue:10-17`); a league-load failure still blocks price checks (`Leagues.ts:46-79`, no cached list). Needs the live API to design a fix (cached league list or a "reset trade session" action). |

### FIX candidates

#### #673 (also covers #793, #816, doc note for #818): force XWayland on Linux
- Files: `main/src/main.ts` (after line 27), `docs/issues.md` (Linux section, line 53), optionally `docs/cmd-flags.md`.
- Root cause: Electron >= 38 defaults to native Wayland in a Wayland session; `electron-overlay-window` 4.0.2 only supports X11, so the overlay does not attach or take input.
- Change: port SnosMe/awakened-poe-trade 9b2b5e3d, i.e. `if (process.platform === "linux") app.commandLine.appendSwitch("ozone-platform", "x11")`. About 3 lines. Replace the doc link with the actual guidance: launch flag `--ozone-platform=x11` or `XDG_SESSION_TYPE=x11`, do not set `PROTON_ENABLE_WAYLAND=1` for the game, install `libfuse2` for the AppImage.
- Unverified: that the JS-level switch is applied early enough on Electron 45 (APT ships it on Electron 39). If it is not, fall back to a relaunch with the flag.
- Test: on KDE Plasma or GNOME Wayland, start the AppImage with no flags; overlay must attach to the XWayland game window, Shift+Space and the price-check hotkey must work. Re-check #820 (click-through price window) in the same session. No Linux runtime was available for this audit.

#### #728 (closes the remainder of #618): send unrevealed prefix/suffix counts
- Files: `renderer/src/web/price-check/filters/create-item-filters.ts:457-466`, `renderer/src/web/price-check/filters/interfaces.ts:78-81`, `renderer/src/web/price-check/trade/pathofexile-trade.ts:1227-1250`, test in `renderer/specs/web/price-check/trade/pathofexile-trade.test.ts`.
- Root cause: only `veiledCount` (total) is computed and sent as `pseudo.pseudo_number_of_unrevealed_mods`; the prefix/suffix split available on `m.info.generation` is discarded.
- Change: count veiled mods by `generation` and push `pseudo.pseudo_number_of_unrevealed_prefix_mods` / `pseudo.pseudo_number_of_unrevealed_suffix_mods` for non-zero counts. About 25 lines.
- Test: parse the half-revealed sceptre text from #618 (3 x "Desecrated Suffix"), build the trade request with the veiled filter enabled, assert suffix count 3 and no prefix filter.

#### #811: French modifier header regex never captures name, tier, or generation
- Files: `dataParser/src/constants/client_string_data.py:305` (FRENCH override of `MODIFIER_LINE`), generated copies `renderer/public/data/fr/client_strings.js:160` and `dataParser/output/fr/client_strings.js`; new French case in `renderer/specs/Parser/advanced-mod-desc.test.ts`.
- Root cause: the override keeps `(?<type>[^"]+)` from the English pattern, but French quotes names with `« »`, so `type` greedily consumes the entire header and the optional name/tier/rank groups match nothing. `type` then never equals `PREFIX_MODIFIER` (`'Préfixe : «'`, `fr/client_strings.js:57`), so `generation` and `tier` stay undefined (`renderer/src/parser/advanced-mod-desc.ts:71-145`).
- Change: stop `type` at the guillemet, e.g. `(?<type>[^«(]+«?)(?:\s*(?<name>[^»]*?)\s*»)?...` (node check returns type `Préfixe : «`, name `Protecteurs`, tier `7`). One regex in the Python source plus the regenerated line.
- Unverified: the current in-game French header wording. The 0.13.8 sample in #811 says `Modificateur de préfixe : « ... »`, while fork data says `Préfixe : «`. A current French Ctrl+Alt+C sample is needed for the fixture.
- Test: `parseModInfoLine` on a French prefix header returns generation `prefix`, the name, and the tier.

#### #832: in-app hint that private leagues need sign-in
- Files: `renderer/public/data/en/app_i18n.json` (near line 389), `renderer/src/web/price-check/settings-price-check.vue:28-34`.
- Root cause: private-league trade queries need an authenticated session; the UI only says "or Private League", and the failure shows as "Invalid query".
- Change: one hint line under the private-league input pointing to the built-in browser sign-in (same content as `docs/private-leagues.md`). About 5 lines. Low priority.
- Test: render the settings page with a custom league id; hint visible. No live private league was available.

#### #899: chat key is hard-coded to Enter
- Files: `main/src/host-files/GameConfig.ts:87-89` (read the chat binding next to `show_advanced_item_descriptions`, reuse `parseConfigHotkey` at lines 99-134), `main/src/shortcuts/text-box.ts:17-57` (take the chat key as a parameter for the taps at lines 29, 33, 40, 51), `main/src/shortcuts/Shortcuts.ts:194-207, 270-276` (reserved-key list and call site), test alongside `renderer/specs/copy-input-adapter.test.ts`.
- Root cause: `typeInChat` opens chat with `Key.Enter` unconditionally, so `/hideout` and other chat-command hotkeys do nothing when the player rebinds chat.
- Change: about 40 lines; default stays Enter when the config has no binding. The Enter taps that send the message (`text-box.ts:49`) stay as they are.
- Unverified: the exact `[ACTION_KEYS]` name of the chat binding in `poe2_production_Config.ini`; a real config file is required. If it cannot be read reliably, expose a "chat key" setting instead.
- Test: unit test with a fake `GameInputPort` asserting the configured key is tapped; then live check with chat rebound in PoE2.

## Open upstream issues 913 to 1093

Paths are relative to the fork repo at `origin/master` unless prefixed `upstream/dev:`. UNVERIFIED = could not be confirmed from source (no runtime reproduction was possible here). 58 open issues in range; none skipped.

| # | title | type | disposition | evidence / reason (with source paths) |
|---|---|---|---|---|
| 913 | [Bug]: Crash on Startup | environment-specific limitation | SKIP | Chromium "GPU process isn't usable" on one Windows machine (0.15.4). Fork already calls `app.disableHardwareAcceleration()` on non-mac (`main/src/main.ts:25-27`) and `app.enableSandbox()` (`:28`); reporter only runs with `--disable-gpu --disable-gpu-sandbox --disable-direct-composition`. UNVERIFIED, no affected machine, maintainer could not explain it. |
| 914 | Keeps switching from Instant to Online | confirmed bug | FIXED-IN-UPSTREAM-DEV | Present in fork: with "remember listing type" on, `prevListingType` is read from the previous item's filters (`renderer/src/web/price-check/CheckedItem.vue:154-157,175-177`), but any bulk/currency check overwrites it with `"online"` (`CheckedItem.vue:204-206`), so the next item inherits "online". Upstream `420f2a60` replaces the remember flag with a persisted `listingType` in the price-check widget config (`3a33b2b4` fixes its settings radios). 28-file change. |
| 916 | Controls do not work in Linux Appimage on Fedora 44 KDE | environment-specific limitation | FIXED-IN-UPSTREAM-DEV | Wayland session: hotkeys/overlay only work when EE2 runs with `--ozone-platform=x11` (confirmed by a second Fedora 44 KDE user in the thread). Fork does not force X11 (no `ozone` reference under `main/`; `main/build/script.mjs`, `main/electron-builder.yml`). Upstream `7bb7ba86` patches AppRun to append `--ozone-platform=x11`. Residual, not fixable in EE2: game started with `PROTON_ENABLE_WAYLAND=1` (native Wayland) gets no input hook. UNVERIFIED at runtime. |
| 921 | [Bug]:desecrated items error | question-support | SKIP | No item text, no version, no description; labelled `invalid` upstream. Not assessable. |
| 929 | [Bug]: Ein Fehler ist beim Parsen des Gegenstands aufgetreten. | question-support | SKIP | English item text checked with EE2 set to German (0.15.4). Fork reports this case explicitly as a language mismatch (`renderer/src/parser/Parser.ts:591`, `renderer/public/data/en/app_i18n.json:140-141`) and knows the `Corruption Enhancement` header (`renderer/public/data/en/client_strings.js:61,66`). Parser was not executed here: UNVERIFIED, likely obsolete. |
| 932 | [Bug]: Can't access to settings | question-support | SKIP | Overlay key set to `Shift + BracketRight` does not fire. Mapping is `BracketRight -> ]` (`ipc/KeyToCode.ts:107,218`); on layouts where `]` needs AltGr the accelerator cannot match. UNVERIFIED (layout unknown). Workaround exists in fork: tray "Open in Browser" (`main/src/AppTray.ts:47-52`) or config reset. |
| 934 | [Bug]: Ctrl+Scroll gets stuck on gems tab | environment-specific limitation | SKIP | EE2 only sends arrow keys when the cursor is outside the stash area (`main/src/shortcuts/Shortcuts.ts:111-121`, `isStashArea` `:468-482`); inside it the game handles the wheel itself and a scrollable tab consumes it. Upstream-game behaviour; maintainer states it cannot be fixed without blocking game input. UNVERIFIED. |
| 937 | revisit hiding low value annoints on double annoint bases | feature request | SKIP | Maintainer design note. `applyAnointmentRules` hides the first anointment unless it uses a hardcoded high-value oil (`renderer/src/web/price-check/filters/pseudo/anointments.ts:21-25,53-65`); no expected behaviour defined for two anointments. |
| 942 | Change default granted skills to be more dynamic | feature request | SKIP | Maintainer data-pipeline TODO. The quoted Python constant is not in the committed `dataParser/` of fork or `upstream/dev` (grep empty); the renderer equivalent is hardcoded by ref (`renderer/src/parser/Parser.ts:1910-1912`). No user-visible defect reported. |
| 950 | Make tooltip parsing mods be independent of mod types | feature request | SKIP | Maintainer refactor task with no defect description. Not assessable beyond that. |
| 957 | [Bug]: Can't bind hotkeys using controller | feature request | SKIP | No gamepad input path exists (`uiohook-napi` keyboard/mouse only; no gamepad code under `main/src`, `ipc/`). Large feature, out of fork scope; duplicate of upstream #872. |
| 958 | Dynamic parsing for extra quality? | feature request | SKIP | Maintainer TODO. Extra max quality is special-cased by unique name (`renderer/src/parser/Parser.ts:2061` `case "Serle's Grit"`). No defect reported. |
| 959 | Cool to add notes/calcs/info to some unqiues or items | feature request | SKIP | Idea only (info panels for specific uniques). Out of scope. |
| 960 | fixed stats, but with augments needs to be fixed probably | plausible bug not reproduced | SKIP | Screenshot and trade link only, no item text. Related code: fixed-stat variant tagging (`renderer/src/web/price-check/filters/create-stat-filters.ts:403-429`). UNVERIFIED; not reproducible from the report. |
| 961 | Fix data parser issue with runemastered vs normal uniques | game-data update (data generator bug) | DEFER | `UNIQUE_ITEMS_FIXED_STATS` is keyed by `refName` only (`dataParser/src/constants/known_stats.py:136`, `dataParser/src/services/nd_builder_service.py:391-394`), so the normal and Runemastered entries of one unique (e.g. `renderer/public/data/en/items.ndjson:3264-3265`) get the same fixed stats and icon. Needs dataParser change plus data regeneration; maintainer says the fix is manual. User-visible effect UNVERIFIED. |
| 966 | [Bug]: Pricechecking Mask of the Sanguimancer with Blood Magic fails | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork data has two stats matching `Blood Magic` (`renderer/public/data/en/stats.ndjson:769` option stat and `:941` keystone) and no `filter` resolve strategy in `renderer/src/parser/stat-translations.ts`. Upstream `d95f53e1` adds the `filter` strategy plus data changes (later corrected by `785b82c5`). |
| 975 | [Bug]: unid Reverie shaman mantle | game-data update | DEFER | Fork and `upstream/dev` both ship 5 `UNIQUE` entries with no `name`/`refName` and icon `%NOT_FOUND%`, two of them for Shaman Mantle (`renderer/public/data/en/items.ndjson:4062-4063`). `UnidentifiedResolver.vue:42-58` auto-selects the single nameless candidate. Not fixed upstream; needs dataParser name lookup fix and regeneration. Screenshot content UNVERIFIED. |
| 981 | add copy all button to debug | feature request | FIX | Debug tab renders logs in a `<pre>` with no copy action (`renderer/src/web/settings/debug.vue:1-10`); same in `upstream/dev`. Small, and useful for the fork's clipboard/OCR diagnostics. See FIX candidates. |
| 982 | [KDE] Price check is not working after updating to 6.7 | environment-specific limitation | ALREADY-ADDRESSED | Thread traces it to late clipboard delivery under Wine 11 / KWin 6.7; latest comment (2026-12-05) cannot reproduce on current Proton. Fork mitigations: OCR fallback after clipboard timeout (`main/src/shortcuts/Shortcuts.ts:324-353,388-423`), fallback guidance and editable manual item text (`renderer/src/web/price-check/PriceCheckWindow.vue:63-102`), poll log with elapsed time and clipboard length (`main/src/shortcuts/HostClipboard.ts:94-96`). Root timing unchanged: `POLL_LIMIT = 500` ms (`HostClipboard.ts:5-6`). UNVERIFIED on Linux. |
| 988 | [Bug]: Can't price check currency items | environment-specific limitation | SKIP | `ERR_CERT_COMMON_NAME_INVALID` for `api.exiledexchange2.dev`, resolved by the reporter by changing DNS. Fork depends on the same upstream-operated host (`renderer/src/web/background/Prices.ts:173,193,200`, `main/src/proxy.ts:18`). Not a code defect. |
| 993 | reload data clipping off screen | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork `renderer/src/web/price-check/filters/UnknownModifier.vue:3,21` lacks `min-w-0 flex-1` / `shrink-0`, so a long unknown mod pushes the reload button out. Upstream `d8feb9d9` (2-line class change). |
| 999 | [Bug]: Mouse Cursor is invisible | plausible bug not reproduced | SKIP | Windows, intermittent, no steps or logs beyond "No item text found". No cursor handling in fork main code. UNVERIFIED, not reproducible from the report. |
| 1007 | [Bug]: listing type is not persistently stored | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork keeps listing type only in memory; every new session starts from `opts.listingType ?? "securable"` (`renderer/src/web/price-check/filters/create-item-filters.ts:50`), and `rememberListingType` only carries the previous item's value (`CheckedItem.vue:175-177`). Upstream `420f2a60` persists `listingType` in config with a settings control. |
| 1008 | [Bug]: Bronzebeard 'Reduced Effect of Chill/Shock On You' inverts the mods for search | game-data update | FIXED-IN-UPSTREAM-DEV | Fork data: chill and shock stats lack `"inverted": true` (`renderer/public/data/en/stats.ndjson:707,718`) while ignite has it (`:713`). `upstream/dev:renderer/public/data/en/stats.ndjson:687,698` add it; commit `ccdd91b8`. |
| 1011 | [Bug]: Price Check - Fill Stat Values Are Not Applied to Tablets and Waystones | feature request | SKIP | By design per maintainer: exact-filter range is capped at 2% and forced to 0 for tablets (`renderer/src/web/price-check/filters/create-stat-filters.ts:44-47`). Not changed in `upstream/dev`. |
| 1013 | [Bug]: "Atziri's Step" searches a positive value for a negative only modifier (Deflection Damage Prevented) | game-data update | FIXED-IN-UPSTREAM-DEV | Fork matcher `#% to amount of Damage Prevented by Deflection` carries `"negate": true` (`renderer/public/data/en/stats.ndjson:2154`), flipping -7 to +7. Removed in `upstream/dev:renderer/public/data/en/stats.ndjson:2114`; commit `ccdd91b8`. |
| 1016 | [Bug]: Only the tenths value of `% to Critical Hit Chance` mod parsed despite it being in hundredths | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork `decimalPlaces` keeps 1 decimal for values between 2.3 and 10 (`renderer/src/web/price-check/filters/util.ts:1-14`) and the crit property uses `dp: true` (`pseudo/item-property.ts:383`), so 4.95 becomes 4.9. Upstream `1631ee20`. |
| 1019 | [Bug]: Helbrym's Hide not regonized by app | question-support | SKIP | Item is recognized; no listings under the default "Instant only" filter and none on the currency exchange. Explained by maintainer. |
| 1020 | [Bug]: Prices from the poe.ninja website are not displayed. | environment-specific limitation | SKIP | Cloudflare is blocked in the reporter's country, so `api.exiledexchange2.dev` (R2 bucket) is unreachable. Same host dependency as #988. Needs a poe.ninja endpoint the upstream maintainer has to negotiate. |
| 1022 | [Bug]: CRASH on launch on dworak layout. Windows | environment-specific limitation | SKIP | Access violation inside third-party layout DLL `kbddvp.dll` at startup; EE2 code is not in the faulting module. Likely reached through the native keyboard hook dependency. UNVERIFIED; needs that layout installed. |
| 1023 | [Bug]: Chat command bug in Window | plausible bug not reproduced | DEFER | Hotkeys keep firing in Explorer after the game was focused once. Fork registers/unregisters global shortcuts only on game focus change (`main/src/shortcuts/Shortcuts.ts:79-89`); `typeInChat` taps Enter three times (`main/src/shortcuts/text-box.ts:40,49,51`), matching "file executed three times". Why blur is missed is UNVERIFIED; needs live Windows runtime. |
| 1024 | [Bug]: Failed to Load leagues | question-support | SKIP | Trade API returned `{"result":[]}`; thread resolved by clearing stored session data. Fork then throws on `tradeLeagues.value[STANDARD].id` and shows the generic error (`renderer/src/web/background/Leagues.ts:57-73`); documented in `docs/failed-load-leagues.md`. Trade-site side. |
| 1025 | [Bug]: Unexpected token doctype is not valid json | question-support | SKIP | Trade site answered with an HTML page (outage or bot check). Documented in `docs/invalid-json.md`. No version or details given. |
| 1026 | [Bug]: Exile exchange not working | question-support | ALREADY-ADDRESSED | "No item text found" on Windows; something intercepts Ctrl+Alt+C, and the user also bound EE2 actions to reserved Ctrl+C / Ctrl+V. Fork offers a plain Ctrl+C copy mode (`ipc/CopyChord.ts:4-13`, `renderer/src/web/settings/general.vue:50`) and shows fallback guidance when the clipboard path fails (`main/src/shortcuts/Shortcuts.ts:324-353`, `renderer/src/web/price-check/PriceCheckWindow.vue:63-102`). Reporter's interfering app UNVERIFIED. |
| 1031 | [BUG]: Overlay never appears on a Wayland session, and Ctrl+D is swallowed before it reaches the game | environment-specific limitation | FIXED-IN-UPSTREAM-DEV | Electron starts as a native Wayland client, so the X11-only overlay module has no window and shortcuts go through the desktop portal. Fork has no X11 forcing. Upstream `7bb7ba86` forces `--ozone-platform=x11` in AppRun and dev mode (adds `patch-package` and `main/build/app-builder-lib+26.18.0.patch`; fork is on `electron-builder ^26.18.0`). Stale portal shortcut entries need manual removal by the user. UNVERIFIED at runtime. |
| 1033 | [Bug]: "Unknown item" error when price-checking certain items in Russian localization | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork regex only accepts the neuter form: `ITEM_EXCEPTIONAL: /^Образцовое (.*)$/` and same for `ITEM_SYNTHESISED` (`renderer/public/data/ru/client_strings.js:141,144`). Upstream `c6641a5a` adds all gender/number forms for ru, de, es, fr, pt, cmn-Hant. |
| 1041 | [Bug]: Overlay doesn't follow the game window on Linux/XWayland, rect only read at startup | environment-specific limitation | DEFER | Bounds come from the native module (`main/src/windowing/GameWindow.ts:19-21` `OverlayController.targetBounds`, `electron-overlay-window 4.0.2`); under Hyprland the X11 configure events reportedly never arrive. Needs live Hyprland. `upstream/dev` bumps the module to 5.0.1 inside `4532bf4a`; effect on this issue UNVERIFIED. |
| 1042 | [Bug]: Linux AppImage dumps core on every exit (SIGABRT in main, SIGBUS in a child) | environment-specific limitation | SKIP | Two other users could not reproduce on 0.16.3 (quit and SIGTERM both clean). Attributed to AppImage FUSE unmount order, not app code. `7bb7ba86` also switches the AppImage toolset; effect UNVERIFIED. |
| 1044 | [Bug]: EE crashes on startup on Kubuntu | environment-specific limitation | SKIP | SIGTRAP at startup, core dump module list only, no stack. Consistent with (but not proven to be) the Chromium sandbox failing under Ubuntu's AppArmor user-namespace restriction; fork enables the sandbox (`main/src/main.ts:28`). UNVERIFIED. |
| 1047 | [Bug]: Overlay stays on top of game client/do not work in the background | plausible bug not reproduced | DEFER | Windows, 3440x1440, 0.16.3, after a game patch. Related code is the hide-on-blur path (`main/src/windowing/OverlayWindow.ts:215-234`); `main/src/windowing` is unchanged between merge base and `upstream/dev`, so no upstream fix. Needs live Windows runtime. UNVERIFIED. |
| 1048 | [Bug]: Installing the .exe | question-support | SKIP | Not a bug report; a tip to move the installer out of Downloads. |
| 1051 | [Bug]: EE2 does not use specific charm basetype (or implicit) when pricechecking charms | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork forces the category (relaxed) search on for charms (`renderer/src/web/price-check/filters/create-item-filters.ts:206-218`), dropping the base type. Upstream `9cca3261`. |
| 1052 | [Bug]: Broken transparency | duplicate (of #1047) | SKIP | Same symptom, version (0.16.3), resolution (3440x1440) and onset as #1047. |
| 1053 | [Bug]: pseudo resistance - rune slots | question-support | FIXED-IN-UPSTREAM-DEV | The runes are the user's saved default augments applied to empty sockets (`renderer/src/parser/augment-builder.ts:81-116`). Upstream `62d1cea5` adds a list in advanced settings to view and remove saved augments. Fork has only the in-editor Clear button (`item-editor/AugmentEditor.vue:285-288`). |
| 1054 | [Bug]: Adds Runes to my search that arent on the item. | confirmed bug | FIXED-IN-UPSTREAM-DEV | Key mismatch in fork: editor saves/clears under `maritalWeapon` (`renderer/src/web/price-check/item-editor/AugmentEditor.vue:133,268-269`, `item-editor.ts:84`) while the reader uses `martialWeapon` (`renderer/src/parser/augment-builder.ts:91-93`). Upstream `88dfc8c0` fixes the key, `62d1cea5` adds removal in settings. Reporter's exact "Clear does nothing" on a Bow is UNVERIFIED (Clear does not refresh the open item). |
| 1055 | [Bug]: A third of FPS when Exiled Exchange is running | environment-specific limitation | SKIP | Reporter traced it to the driver's Triple Buffering setting. |
| 1056 | [Bug]: corrupted | question-support | SKIP | No item text or version; labelled `invalid` upstream. Not assessable. |
| 1058 | [Bug]: Socket-bound augments not accounted for | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork filter uses `augmentSockets.current` (`renderer/src/web/price-check/filters/create-item-filters.ts:269-277`); `ParsedItem.augmentSockets` has no `available` field (`renderer/src/parser/ParsedItem.ts:80-85`). Upstream `f415a716` adds it, `be294a96` uses it. |
| 1060 | [Bug]: Unrevealed (veiled) modifier count is applied to the trade search but never shown in the UI | confirmed bug | FIX | Present in fork and in `upstream/dev`: hidden `pseudo.pseudo_number_of_unrevealed_mods` with `min = veiledCount` (`renderer/src/web/price-check/trade/pathofexile-trade.ts:1227-1250`), count stored in `filters.veiled.veiledCount` (`filters/create-item-filters.ts:457-466`, `filters/interfaces.ts:78-82`), UI shows an on/off chip only (`filters/FiltersBlock.vue:119-123`). See FIX candidates. |
| 1061 | [Bug]: Chat command hotkeys (/hideout on F5, fast travel) fire unreliably on Linux - paste races chat focus | plausible bug not reproduced | DEFER | Code path matches the report: Enter then Ctrl+A/Ctrl+V with no delay and the chat-restore tail after send (`main/src/shortcuts/text-box.ts:39-55`), `RESTORE_AFTER = 120` (`main/src/shortcuts/HostClipboard.ts:12`). Not changed in `upstream/dev`. Proposed fix is small (150 ms Linux delay, 250 ms restore, no restore tail for `/` commands) but the timings need live Linux/Proton validation. |
| 1066 | [Bug]: Price check reports impossible number of sockets on listed wands | question-support | FIXED-IN-UPSTREAM-DEV | Column shows the granted skill's gem sockets under the label "Sockets" (`renderer/public/data/en/app_i18n.json:369`). Upstream `87540ae2` renames it to "Gem Sockets". |
| 1067 | [Bug]: Overseer tablets with 1-2 rollable mods are always searched with count instead of the proper mod | game-data update | FIXED-IN-UPSTREAM-DEV | Fork merges two trade ids into one stat (`renderer/public/data/en/stats.ndjson:1882`: `explicit.stat_3240183538` + `explicit.stat_3040603554`), which produces a count group. `upstream/dev` splits them with a `select` on `Overseer Tablet`; commit `ccdd91b8`. |
| 1068 | [Bug]: Corrupted 5mod tablets are not searchable | confirmed bug | FIXED-IN-UPSTREAM-DEV | Fork drops explicit mods for rare items with 5+ explicits (`renderer/src/web/price-check/filters/create-stat-filters.ts:85-88`). Upstream `14591e3d` exempts Tablet and Jewel. |
| 1069 | [Bug]: Linux/GNOME: overlay stops accepting clicks after first use (focus handling removed), and Ctrl+D silently fails until GNOME "remote interaction" is allowed | environment-specific limitation | DEFER | Part 1: fork has no Linux focus toggle (no `setFocusable` in `main/src/windowing/OverlayWindow.ts:95-114`), as reported. Part 2: GNOME drops injected XTest input until the portal permission is granted, a desktop-side prompt. Both need live GNOME/XWayland validation; part 2 is a docs note for the fork's Linux guidance. UNVERIFIED. |
| 1070 | [Bug]: Expedition Tablet - Verisium Remnant unknown mod | game-data update | FIXED-IN-UPSTREAM-DEV | Stat missing in fork data (`renderer/public/data/en/stats.ndjson` has no "Surpassing chance to contain an additional Verisium Remnant"); present at `upstream/dev:renderer/public/data/en/stats.ndjson:1382`. Commit `b1021021`. |
| 1071 | [Bug]: Expedition Tablet - Art missing | game-data update | FIXED-IN-UPSTREAM-DEV | Fork entry has `"icon": "%NOT_FOUND%"` (`renderer/public/data/en/items.ndjson:1282`); `upstream/dev` has the poecdn URL. Commit `b1021021`. |
| 1073 | [Bug]: Linux AppImage aborts when opening stash: tsfn_to_js_proxy napi_call_function | plausible bug not reproduced | FIX | Mechanism confirmed in the installed dependency: `uiohook-napi 1.5.4` aborts the process when any JS listener throws (`main/node_modules/uiohook-napi/src/lib/addon.c:174-175`). Fork has 8 unguarded listeners (`main/src/shortcuts/Shortcuts.ts:97,102,111`, `main/src/windowing/OverlayVisibility.ts:15,28,34`, `main/src/windowing/WidgetAreaTracker.ts:71,90`). Which listener threw for the reporter is UNVERIFIED. Hardening only; see FIX candidates. |
| 1093 | [BUG]: increased Effectiveness not recognized in Japanese | game-data update | FIXED-IN-UPSTREAM-DEV | Fork matcher is `モンスターのエフェクティブが#%増加する` (`renderer/public/data/ja/stats.ndjson:1970`); the game text uses `モンスターはエフェクティブが…`. Corrected at `upstream/dev:renderer/public/data/ja/stats.ndjson:1919`; commit `2e86db4d` (not yet in an upstream release). |

### FIX candidates

#### #1060 Unrevealed modifier count hidden and not editable
- Files: `renderer/src/web/price-check/filters/interfaces.ts:78-82`, `renderer/src/web/price-check/filters/create-item-filters.ts:457-466`, `renderer/src/web/price-check/filters/FiltersBlock.vue:119-123`, `renderer/src/web/price-check/trade/pathofexile-trade.ts:1227-1250`, test in `renderer/specs/web/price-check/trade/pathofexile-trade.test.ts`. About 20-30 lines plus the test. `veiledCount` has no other readers.
- Root cause: the count lives in `filters.veiled.veiledCount` and is injected as a hidden `pseudo.pseudo_number_of_unrevealed_mods` stat with `min = count`; the UI binds `filters.veiled` to `filter-btn-logical`, which shows no number. A count of 0 would still push the stat.
- Change: give `filters.veiled` a `value` (shape of `FilterNumeric`, `interfaces.ts:109-113`), render it with `filter-btn-numeric` like `unidentifiedTier` (`FiltersBlock.vue:109-113`), read `value` in the trade request and skip the stat when it is 0.
- Test: vitest with the Heart of the Well text from the issue (4 unrevealed): request contains the stat with `min: 4`; set `filters.veiled.value = 2` gives `min: 2`; `disabled = true` removes both the stat and `misc_filters.filters.veiled`. Live trade-site check not possible here.

#### #981 Copy-all button in the Debug tab
- Files: `renderer/src/web/settings/debug.vue:1-10` (button next to the checkbox calling `navigator.clipboard.writeText(logs)`), one label key in `renderer/public/data/en/app_i18n.json` (near `debug_hotkeys`, `:425`). About 10-15 lines.
- Root cause: not a defect; the log is only selectable by hand in a scrolling `<pre>`.
- Test: mount the component in vitest with a stubbed `navigator.clipboard` and assert the full log string is written; manual click check in the settings window.

#### #1073 Process abort when a uIOhook listener throws (hardening; trigger UNVERIFIED)
- Files: `main/src/shortcuts/Shortcuts.ts:97,102,111`, `main/src/windowing/OverlayVisibility.ts:15,28,34`, `main/src/windowing/WidgetAreaTracker.ts:71,90` (wrap each listener body in one shared try/catch helper that logs through `Logger`), unit test under `renderer/specs/` next to `host-clipboard.test.ts`. About 30 lines plus the test.
- Root cause: `uiohook-napi 1.5.4` calls `NAPI_FATAL_IF_FAILED` after `napi_call_function` (`src/lib/addon.c:174-175`), so a JS exception in any listener becomes `FATAL ERROR: tsfn_to_js_proxy napi_call_function` and SIGABRT instead of reaching the `uncaughtException` handler (`main/src/main.ts:98-100`). One known throwing path: `OverlayController.activateOverlay()` throws without an Electron window (`electron-overlay-window/dist/index.js:179-182`), reachable from `WidgetAreaTracker.handleMouseMove` via `OverlayWindow.assertOverlayActive` (`main/src/windowing/OverlayWindow.ts:95-104`) when started with `--no-overlay`. The reporter did not use that flag, so their trigger is unknown; the guard would also log it.
- Test: unit test that a wrapped listener which throws does not propagate and writes one `error` log entry. The original crash cannot be reproduced here.

### upstream/dev commits not in fork master (40)

| hash | subject | kind |
|---|---|---|
| d0cd3edf | Add trap category? | feature |
| 499035b3 | add open in filterblade | feature |
| 21f13171 | Update price-check.md | chore (docs) |
| 82a21009 | Update item-drop.db.json | data update |
| 0b6b65cb | more magic enable/disable on exact | feature |
| ee8fda0b | Create item-drop.db.json | data update |
| 561bea3b | add slightly different item | data update |
| 62d1cea5 | Add removable socketables in advanced settings | feature (#1053, #1054) |
| 133d9fc8 | game copys w/o alt now | bug fix (copy chord hardcoded to Ctrl+C; overlaps fork `itemCopyMode`, default `advanced` at `renderer/src/web/Config.ts:182`) |
| 7bb7ba86 | Force X11 on Linux, like awakened-poe-trade (#1081) | bug fix (#916, #1031) |
| 3a33b2b4 | fix online filter radios in settings (#1087) | bug fix |
| 785b82c5 | Fixes filter strat not falling back to null properly | bug fix (follow-up to d95f53e1) |
| 134b031d | Merge pull request #1082 from Celteron/fix/unknown-mod-reload-overflow | chore (merge) |
| 0fea7b0a | Merge branch 'dev' into fix/unknown-mod-reload-overflow | chore (merge) |
| b9ee4e8c | add as plugin maybe | chore (build) |
| 854eb554 | fix tests still running make index | chore (CI) |
| 66d91e80 | Merge pull request #1083 from Celteron/fix/martial-weapon-augments | chore (merge) |
| 88dfc8c0 | Fix saved augments for martial weapons never being applied | bug fix (#1054) |
| 03e56ac7 | fix dropped pseudo movement speed | bug fix (data) |
| ccdd91b8 | Data format fixes | data update (#1008, #1013, #1067) |
| 1167bd73 | Add addition resolve v2 types | feature (stat resolver) |
| 4532bf4a | format tailwind classes | chore (formatting; also bumps `electron-overlay-window` 4.0.2 to 5.0.1, electron, electron-builder, prettier) |
| 420f2a60 | save online filter from upstream | bug fix (#914, #1007) |
| d8feb9d9 | fix reload button getting pushed out by long unknown mods | bug fix (#993) |
| a45979b8 | add Thai i think | feature (Thai language data) |
| e131141f | Better support twice corrupted | feature |
| db09a8fd | move paren deletion | chore (parser refactor) |
| b1021021 | [Bug]: Expedition Tablet - Verisium Remnant unknown mod Fixes #1070 Fixes #1071 | data update (#1070, #1071) |
| ca7a05a0 | automate creation of index files | chore (build) |
| be294a96 | [Bug]: Socket-bound augments not accounted for Fixes Kvan7/Exiled-Exchange-2#1058 | bug fix (#1058) |
| 14591e3d | [Bug]: Corrupted 5mod tablets are not searchable Fixes Kvan7/Exiled-Exchange-2#1068 | bug fix (#1068) |
| c6641a5a | [Bug]: "Unknown item" error when price-checking certain items in Russian localization Fixes #1033 | bug fix (#1033) |
| f415a716 | working tree, for available sockets | feature (prerequisite of be294a96) |
| 87540ae2 | [Bug]: Price check reports impossible number of sockets on listed wands Fixes #1066 | bug fix (label, #1066) |
| 2e86db4d | data update | data update (#1093) |
| 9cca3261 | [Bug]: EE2 does not use specific charm basetype (or implicit) when pricechecking charms Fixes #1051 | bug fix (#1051) |
| 1631ee20 | [Bug]: Only the tenths value of `% to Critical Hit Chance` mod parsed despite it being in hundredths Fixes #1016 | bug fix (#1016) |
| d95f53e1 | [Bug]: Pricechecking Mask of the Sanguimancer with Blood Magic fails Fixes #966 | bug fix (#966) |
| 0a8fe61b | add support for match v2 from upstream | feature (stat matcher format) |
| 16abd209 | Add support for beta COE | feature |
