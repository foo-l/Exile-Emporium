---
title: Command-line options
---

# Command-line options


- `--no-overlay`
Disables the creation of the Overlay Window completely.
Can be useful for Linux users using APT in the browser.

- `--listen=[host][:port]`
Changes the listening address for the built-in server.
Can be useful for people with buggy VPN clients that won't let connect to a local address.
Use `--listen=0.0.0.0` in that case.
The page only works in a browser that opened it from the tray menu ("Open in Browser"): that address holds a key that changes every time the app starts. Other programs and other devices on the network can reach the port, but without the key the server refuses them. The page cannot be opened from another device.
By default, the server gets a random port, so bookmarking the page in the browser is useless.
You can change that as well. A bookmark works after the page was opened once from the tray menu since the app started.

- `--no-updates` Disables automatic downloading of updates and, consequently,
their installation.

Since this tool is built on top of Electron/Chromium,
it also inherits all [their command-line options](https://www.electronjs.org/docs/latest/api/command-line-switches).
