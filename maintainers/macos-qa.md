# macOS compatibility checklist

The problems these checks come from, and their state in the fork, are in [`macos-problems.md`](macos-problems.md).

Run this checklist on both Apple Silicon and Intel Macs where available. Record the macOS version, Exile Emporium architecture, CrossOver or Whisky version, PoE2 version, locale, and display mode with each result.

## Accessibility permission

- Launch with Exile Emporium absent from System Settings > Privacy & Security > Accessibility.
- Confirm the setup dialog explains why permission is needed and offers Open Accessibility Settings and Quit.
- Grant access and confirm Exile Emporium continues without a relaunch.
- Deny access, return to Exile Emporium, and confirm the dialog remains actionable instead of exiting after a short timeout.
- Select Quit and confirm Exile Emporium exits cleanly.
- Start from Finder and not from a terminal: a terminal that already has the permission makes the check pass for the wrong reason.
- Use a downloaded (quarantined) copy dragged into Applications.
- Grant the app itself, without touching the contents of the bundle, and confirm it starts.
- Wait 60 seconds without the permission and confirm the round 2 dialog ("Exile Emporium still has no Accessibility permission.") appears.
- Confirm the round 2 dialog has the buttons Restart, Open Accessibility Settings and Quit.
- With the switch on but the app still asking, press Restart, and note whether the app starts again by itself and then runs.
- If it asks again after that restart, confirm the dialog says the app was restarted; remove the entry with the − button, add it again, and confirm the app continues.
- Start a copy from the mounted disk image without the permission and confirm the dialog says "Exile Emporium does not run from the Applications folder"; confirm the copy in Applications does not say it.
- Once the app runs, open the Debug page and confirm the log has one line that starts with `info [Accessibility] Permission:`.
- Update to the next version and confirm the grant is still there.

## Item copy under CrossOver or Whisky

- In Advanced mode, price check an item with Advanced Mod Descriptions disabled and enabled in PoE2.
- In plain compatibility mode, price check the same item and verify the full modifier text arrives with Advanced Mod Descriptions enabled.
- Enable key logging and confirm the selected chord and clipboard timing appear without item text.
- Test with a non-English game language and with the game’s show-mods key rebound.

## Chat commands and stash search

The app pastes these with Command + V. Nobody has run them on a Mac (M-23), so record the client with each result: the native Mac client, CrossOver or Whisky, or GeForce NOW.

- Press the hotkey of one chat command and confirm the text arrives in the game's chat and is sent.
- With the stash open, press the hotkey of one stash search and confirm the text arrives in the search box.

## Overlay behavior

- Attach to PoE2 using the default window title and a custom title if needed.
- Open and close the overlay repeatedly while the game is windowed and fullscreen-windowed.
- Check clickability, focus return, scaling, and placement across displays with different resolutions.
- With the game in full screen, note whether the Dock icon and the menu-bar icon of Exile Emporium are still there. A click on the Dock icon does nothing today: it has no handler.
- In an Image Strip widget, open the file picker for a picture. Note whether the overlay stays open while the picker is open, and confirm the chosen picture is added.

## GeForce NOW sessions

The report and its cause are in [`macos-problems.md`](macos-problems.md), "The overlay after a GeForce NOW session".

- In `main/`, run `npm run check:overlay-retitle` from a terminal that has the Accessibility permission, and confirm it ends with `PASSED`. It opens stand-in windows and takes the focus for about 17 seconds. Run it after every change or update of `electron-overlay-window`.
- With the packaged app, play through the GeForce NOW app, end the session and leave GeForce NOW open. Put a Safari video in full screen and confirm no overlay appears over it.
- Start a second session without restarting Exile Emporium, and confirm the overlay and the price-check hotkey work.
- With Screen Recording allowed, start Exile Emporium while GeForce NOW is open without a game. Confirm the log says `GeForce NOW is open without a game`, then start the game and confirm the overlay attaches.

## Other apps while the tool runs

Two reports for the upstream apps describe lag in other apps while the tool runs; one ties it to `uiohook-napi` after 1.5.2 (M-26). Record the `uiohook-napi` version of the tested build (`main/package.json`).

- With Exile Emporium running and the game in the background or closed, type and click in another app (a text editor, a browser) for five minutes. Note every delayed or lost key or click.

## Quit

- Choose Quit from the menu-bar icon with the overlay closed, and confirm Activity Monitor shows no Exile Emporium process afterwards (M-24).
- Do the same with the overlay open.

## Release installation

- Test a clean DMG install and an upgrade over an existing installation.
- Confirm Gatekeeper launch behavior and Accessibility permission persistence across upgrade.
- Record whether the tested build is signed and notarized.
- Start an older version from the mounted disk image, without copying it to Applications, while a newer version is published. Note what the update check does and confirm the app keeps running. The updater of other apps refuses a copy on a read-only path; this was never run here.
