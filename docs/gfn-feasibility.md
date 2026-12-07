# GeForce NOW feasibility

## Decision

Visible-tooltip OCR is technically plausible when the local GeForce NOW client or browser exposes the streamed game as a capturable host window. It cannot use GeForce NOW's documented clipboard feature to read text copied inside the remote game: NVIDIA documents local-to-stream paste and says the service does not expose full clipboard functionality. The current evidence supports an experimental visual path, not clipboard parity or a compatibility claim.

This phase investigates GeForce NOW only. It does not add other cloud providers.

## Current code path

1. The item-check shortcut first asks the local clipboard service for item text.
2. If clipboard acquisition fails and experimental OCR is enabled, `Shortcuts.captureAndSendItemText` asks `GameWindow.captureScreenshot` for a frame.
3. `GameWindow.captureScreenshot` enumerates Electron window sources, then selects the one whose host title matches the configured `windowTitle`. It returns that source's thumbnail as PNG.
4. The bundled Tesseract WASM worker recognizes text. The existing price-check window lets the user review the OCR draft and fill in item class and rarity.
5. `OverlayController.attachByTitle` attaches the overlay to a host window title.

Relevant code: `main/src/shortcuts/Shortcuts.ts`, `main/src/windowing/GameWindow.ts`, `main/src/windowing/OverlayWindow.ts`, `main/src/vision/link-main.ts`, and `main/src/vision/link-worker.ts`.

The host-environment detector can recognize GeForce NOW from configured or host-visible window titles, subject to OS permission rules. That detection currently informs guidance; it does not select a different capture source or change overlay attachment. The standard path therefore still depends on the configured title matching the actual local streaming window.

## Architecture options

| Option | What it can provide | Setup and limitations | Disposition |
|---|---|---|---|
| Local Electron window capture | A frame of a GFN client/browser window rendered on the user's machine | Requires capture permission where the OS requires it. Source titles, thumbnails, fullscreen behavior, and stream surfaces need live validation. Current code only captures the configured title match (apart from the existing single-source Linux fallback). | Keep as the first experiment. Reuse the normal OCR fallback and item-check UI. |
| Read back remote clipboard | The text copied by the remote game | NVIDIA documents pasting local text into the stream and states that GFN does not expose full clipboard functionality. No supported read-back API is documented. | Treat as unavailable unless NVIDIA publishes a supported interface. Do not poll or scrape undocumented internals. |
| Browser extension frame capture | A visible frame from the active GFN web tab | Chrome's `captureVisibleTab` requires `activeTab` or broad URL permission. Sending frames to EE2 also requires a native-messaging bridge, which must be installed and registered with the browser. This creates browser-specific setup and another permissions surface. It is not a low-friction default path. | Keep as a prototype alternative only if local window capture fails in a real browser session. Do not ship yet. |
| Code inside the remote game/session | Direct item text, game memory, or server-side capture | No supported EE2 or NVIDIA interface is available to install code into the managed game session. It would also cross a provider boundary and undermine a shared local workflow. | Out of scope. |

The first option is the only one that can preserve the current desktop setup and user journey. Electron's `desktopCapturer` can enumerate and capture host windows, and its source names correspond to host window titles. macOS screen capture requires user consent. On Linux with PipeWire, Electron may return a single capture source. These platform constraints mean the route is technically plausible but must be validated on each supported desktop environment.

## Hotkeys and overlay

Global hotkey detection runs on the user's host, so the remote service does not need to implement an EE2 hotkey. Whether the chosen combination is delivered to EE2, reserved by the GFN client, or also forwarded into the game depends on the local client, OS, and focus state. Validate the existing shortcut registration and copy chord on Windows and macOS GFN clients, plus the browser client if it remains in scope.

The EE2 overlay is also a local window attached by host title. It can only appear above the stream if the local overlay implementation can attach to and remain above the client/browser window in its fullscreen mode. A remote game's fullscreen setting alone does not establish that the local host window is capturable or that the overlay stays visible. The current branch has no live-session evidence for this behavior.

## Measurements required before claiming support

Use the same normal item hotkey and price-check workflow. Do not add a separate capture action. For each tested GFN client and OS, record:

- Whether GFN is detected, without prompting for permissions.
- The host window source selected and whether any manual title change was needed.
- Capture success, actual frame dimensions, and capture latency.
- OCR latency, text completeness, and field-level errors on a representative item set.
- Whether the overlay remains visible and accepts correction while the stream is windowed and fullscreen.
- Whether the hotkey reaches EE2 and whether the same keystroke also reaches the remote game.
- Which permissions were required and the number of setup actions.

Do not log screenshots, clipboard contents, or recognized item text in diagnostics. Record only outcomes, dimensions, timings, and coarse error counts.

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
