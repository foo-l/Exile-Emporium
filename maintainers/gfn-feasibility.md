# GeForce NOW feasibility

## Decision

Visible-tooltip OCR is technically plausible when the local GeForce NOW client or browser exposes the streamed game as a capturable host window. It cannot use GeForce NOW's documented clipboard feature to read text copied inside the remote game: NVIDIA documents local-to-stream paste and says the service does not expose full clipboard functionality. The current evidence supports an experimental visual path, not clipboard parity or a compatibility claim.

This phase investigates GeForce NOW only. It does not add other cloud providers.

## Current code path

1. The item-check shortcut first asks the local clipboard service for item text.
2. If clipboard acquisition fails and experimental OCR is enabled, the overlay asks for another press. The next press of the shortcut within 15 seconds skips the copy keys and the clipboard: `Shortcuts.captureAndSendItemText` asks `GameWindow.captureScreenshot` for a frame. A GFN user therefore presses twice per item.
3. On startup, `GameWindow` enumerates host window sources where the OS allows it and resolves an automatic target. It selects a single visible PoE 1/PoE 2 title. A GFN client window without the game's name is not selected: detection repeats until the game's title appears. An explicit `windowTitle` remains a manual override. The same resolved title is used for overlay attachment and screenshot selection.
4. The bundled Tesseract WASM worker recognizes text. The price-check window finds the item in the recognized text, proposes its rarity, and lets the user correct both before the search.
5. `OverlayController.attachByTitle` attaches the overlay to a host window title.

Relevant code: `main/src/shortcuts/Shortcuts.ts`, `main/src/windowing/GameWindow.ts`, `main/src/windowing/OverlayWindow.ts`, `main/src/vision/link-main.ts`, and `main/src/vision/link-worker.ts`.

The host-environment detector and target resolver are shared code. Detection records only the coarse result and does not log source titles, screenshots, clipboard contents, or item text. macOS source enumeration is skipped unless Screen Recording permission is already granted; the app does not request that permission just to detect a target. If macOS permission is absent, the app logs that automatic detection was skipped and keeps the existing PoE 2 fallback. If window titles can be read and no game window is open when Exile Emporium starts, Exile Emporium checks again every five seconds and attaches when one opens; on Linux Wayland it does not, because each check would open the system window picker. After granting Screen Recording, restart Exile Emporium so detection and the one-time overlay attachment can run again. Changes to the manual title override also require a restart because `electron-overlay-window` only permits one target attachment per process.

Automatic title resolution is best effort. A single PoE window title wins over a GFN client title because the game source is the useful capture/overlay target. If only GFN client titles exist, the app waits for the game: on macOS the client's window is titled "GeForce NOW" without a session and "Path of Exile 2 on GeForce NOW" during one. Whether it is the same window renamed or a new one was not checked; the overlay library is patched for both. The window title of the Windows and Linux clients during a session is not known. Multiple game titles are treated as ambiguous and fall back to PoE 2 rather than silently selecting the wrong game. The app still has PoE 2-specific pricing/parser behavior; recognizing or targeting a PoE 1 window does not imply full PoE 1 support.

## Architecture options

| Option | What it can provide | Setup and limitations | Disposition |
|---|---|---|---|
| Local Electron window capture | A frame of a GFN client/browser window rendered on the user's machine | Requires capture permission where the OS requires it. Source titles, thumbnails, fullscreen behavior, and capture availability need live validation. Current code resolves one host target automatically where the platform exposes source titles, but actual stream-frame capture is unverified. | Keep as the first experiment. Reuse the normal OCR fallback and item-check UI. |
| Read back remote clipboard | The text copied by the remote game | NVIDIA documents pasting local text into the stream and states that GFN does not expose full clipboard functionality. No supported read-back API is documented. | Treat as unavailable unless NVIDIA publishes a supported interface. Do not poll or scrape undocumented internals. |
| Browser extension frame capture | A visible frame from the active GFN web tab | Chrome's `captureVisibleTab` requires `activeTab` or broad URL permission. Sending frames to Exile Emporium also requires a native-messaging bridge, which must be installed and registered with the browser. This creates browser-specific setup and another permissions surface. It is not a low-friction default path. | Keep as a prototype alternative only if local window capture fails in a real browser session. Do not ship yet. |
| Code inside the remote game/session | Direct item text, game memory, or server-side capture | No supported Exile Emporium or NVIDIA interface is available to install code into the managed game session. It would also cross a provider boundary and undermine a shared local workflow. | Out of scope. |

The first option is the only one that can preserve the current desktop setup and user journey. Electron's `desktopCapturer` can enumerate and capture host windows, and its source names correspond to host window titles. macOS screen capture requires user consent. On Linux with PipeWire, Electron may return a single capture source. These platform constraints mean the route is technically plausible but must be validated on each supported desktop environment.

## Hotkeys and overlay

Global hotkey detection runs on the user's host, so the remote service does not need to implement an Exile Emporium hotkey. Whether the chosen combination is delivered to Exile Emporium, reserved by the GFN client, or also forwarded into the game depends on the local client, OS, and focus state. Validate the existing shortcut registration and copy chord on Windows and macOS GFN clients, plus the browser client if it remains in scope.

The Exile Emporium overlay is also a local window attached by host title. It can only appear above the stream if the local overlay implementation can attach to and remain above the client/browser window in its fullscreen mode. A remote game's fullscreen setting alone does not establish that the local host window is capturable or that the overlay stays visible. The current branch has no live-session evidence for this behavior.

## Measurements required before claiming support

Use the same normal item hotkey and price-check workflow. Do not add a separate capture action. For each tested GFN client and OS, record:

- Whether GFN is detected, without prompting for permissions.
- The host window source selected and whether any manual title change was needed.
- Capture success, actual frame dimensions, and capture latency.
- OCR latency, text completeness, and field-level errors on a representative item set.
- Whether the overlay remains visible and accepts correction while the stream is windowed and fullscreen.
- Whether the hotkey reaches Exile Emporium and whether the same keystroke also reaches the remote game.
- Which permissions were required and the number of setup actions.

Do not log screenshots, clipboard contents, or recognized item text in diagnostics. Record only outcomes, dimensions, timings, and coarse error counts.

## User validation checklist

The host-side implementation is ready for a live check, but this repository environment has no active GFN stream. To test it without adding a separate app action:

1. Start a GFN session with PoE 2 first and keep the stream windowed for the first pass. Exile Emporium looks for the game window once, when it starts. A stream window opened afterwards is not picked up unless its title is exactly `Path of Exile 2`.
2. Start Exile Emporium (or quit and restart it if it was already running). Leave General → Game window title blank (automatic selection) and enable experimental screen OCR. On macOS, automatic detection does not prompt for Screen Recording. If you grant that permission for OCR capture, restart Exile Emporium again so detection can run with access.
3. Hover a representative item and press the normal price-check hotkey. If clipboard read-back is unavailable, Exile Emporium says to press the same hotkey again. Press it again within 15 seconds: that press reads the screen only and opens the usual item review.
4. Repeat with the GFN client/browser fullscreen, then with the browser client if relevant. Note whether the game source is detected, the screenshot contains the tooltip, the overlay stays visible, and the hotkey reaches Exile Emporium.
5. If auto-selection attaches to the wrong host window, copy that window's visible title into General → Game window title and repeat.

Please report only the outcome, how many presses were needed, OS/client, windowed/fullscreen mode, whether manual title selection was needed, and any visible error. Do not send screenshots or logs containing item/clipboard text unless they have been reviewed for private information.

## Current conclusion and follow-up

- **Remote clipboard read-back:** not supported by the public NVIDIA documentation found for this assessment.
- **Visible local capture and OCR:** technically achievable if the GFN video surface is exposed to Electron capture, permission is granted where required, and OCR can read the streamed tooltip.
- **Overlay and global hotkeys:** possible in principle through the local host window and local input hooks, but client-, OS-, and fullscreen-dependent; not verified.
- **Parity:** the price-check journey can remain the same if local capture works. A browser extension would add setup and is not the preferred route.
- **Status:** no live GFN session was available for this phase. Keep support experimental and do not claim GFN compatibility until the measurement list above is completed.

## References

- [NVIDIA: GeForce NOW copy and paste](https://nvidia.custhelp.com/app/answers/detail/a_id/5364)
- [Electron: desktopCapturer](https://www.electronjs.org/docs/latest/api/desktop-capturer/)
- [Electron: DesktopCapturerSource](https://www.electronjs.org/docs/latest/api/structures/desktop-capturer-source/)
- [Chrome Extensions: `tabs.captureVisibleTab`](https://developer.chrome.com/docs/extensions/reference/api/tabs#method-captureVisibleTab)
- [Chrome Extensions: native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)
