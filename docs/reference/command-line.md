---
title: Command-line options
---

# Command-line options

Add these options to the command that starts the app.

## `--no-overlay`

The app creates no overlay window. It opens its page in your default web browser instead.

## `--listen=[host][:port]`

Sets the address and port of the app's built-in server. By default the server listens on `127.0.0.1` only, on a random port that changes at every start.

- `--listen=:8584` keeps the port fixed, so a bookmark of the page keeps the same address.
- `--listen=0.0.0.0` listens on every network interface. It can help with VPN clients that block connections to local addresses.

Do not set one specific address other than `127.0.0.1`: the overlay and "Open in Browser" always open the page at `localhost`, which a server listening only on another address does not answer.

`--listen` without a value, or with a port that is not a number, keeps the defaults.

### What the key protects

The server holds a key that changes every time the app starts. "Open in Browser" in the tray menu opens an address that contains the key; the server then stores it in a browser cookie. A bookmark of the page works only after the page was opened once from the tray menu since the app started.

These parts of the server refuse requests without the key:

- the app's HTML pages,
- `/config` (your settings),
- `/uploads` (images you added to Image Strip widgets),
- `/read-picture` (a picture you paste or drop into the menu's paste box),
- `/proxy` (the app's requests to the trade site and the price services),
- `/events` (the live connection between the page and the app).

Every other file in the app's own folder is served to anyone who can reach the port, without the key: the app's scripts, its JSON data files and its images. The OCR models are stored outside that folder and are not served.

::: warning
With `--listen=0.0.0.0`, or any address other than `127.0.0.1`, every device on your network can reach the port and download those files. Another device can also open the app's page if it gets the address with the key. Use it only on a network you trust.
:::

## `--no-updates`

The app still checks for updates at start and every 16 hours, and shows when one is available. It does not download or install it. This option only matters where the app downloads updates itself: the Windows installer build, the Linux AppImage and, as an experiment, macOS. The portable Windows build never downloads updates.

## `--after-permission-restart`

On macOS, the app sets this itself when you press **Restart** in the Accessibility permission dialog. A start that carries it and still has no permission goes straight to the advice for an entry that does not match this copy of the app. Do not add it by hand. Starting the app from Finder never carries it.

## Electron options

The app is built on Electron, so it also accepts [Electron's command-line options](https://www.electronjs.org/docs/latest/api/command-line-switches).
