# macOS compatibility checklist

Run this checklist on both Apple Silicon and Intel Macs where available. Record the macOS version, Exile Emporium architecture, CrossOver or Whisky version, PoE2 version, locale, and display mode with each result.

## Accessibility permission

- Launch with Exile Emporium absent from System Settings > Privacy & Security > Accessibility.
- Confirm the setup dialog explains why permission is needed and offers Open Accessibility Settings and Quit.
- Grant access and confirm Exile Emporium continues without a relaunch.
- Deny access, return to Exile Emporium, and confirm the dialog remains actionable instead of exiting after a short timeout.
- Select Quit and confirm Exile Emporium exits cleanly.

## Item copy under CrossOver or Whisky

- In Advanced mode, price check an item with Advanced Mod Descriptions disabled and enabled in PoE2.
- In plain compatibility mode, price check the same item and verify the full modifier text arrives with Advanced Mod Descriptions enabled.
- Enable key logging and confirm the selected chord and clipboard timing appear without item text.
- Test with a non-English game language and with the game’s show-mods key rebound.

## Overlay behavior

- Attach to PoE2 using the default window title and a custom title if needed.
- Open and close the overlay repeatedly while the game is windowed and fullscreen-windowed.
- Check clickability, focus return, scaling, and placement across displays with different resolutions.

## Release installation

- Test a clean DMG install and an upgrade over an existing installation.
- Confirm Gatekeeper launch behavior and Accessibility permission persistence across upgrade.
- Record whether the tested build is signed and notarized.
