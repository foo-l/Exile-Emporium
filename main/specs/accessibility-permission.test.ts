import { describe, expect, it, vi } from "vitest";
import {
  ensureAccessibilityPermission,
  type AccessibilityDialog,
  type AccessibilityPorts,
} from "../src/platform/AccessibilityPermission";

const TITLE = "Accessibility permission required";
const BUTTONS = ["Open Accessibility Settings", "Quit"];
const FIRST_MESSAGE = "Exile Emporium needs Accessibility permission to run.";
const FIRST_DETAIL =
  'In System Settings, open Privacy & Security > Accessibility and turn on Exile Emporium. macOS 27 names this list "Device Control and Data Access". If Exile Emporium is not in the list, add it with the + button. The app starts by itself once the switch is on. It needs this permission to detect its hotkeys and to press the game\'s copy keys.';
const LATER_MESSAGE = "Exile Emporium still has no Accessibility permission.";
const LATER_DETAIL =
  "If the switch for Exile Emporium is already on in the list, press Quit and start the app again: macOS sometimes reports the permission to an app only after a restart. If the app then asks again, macOS holds an entry that does not match this copy of the app: select Exile Emporium in the list, remove it with the − button, then add it again with the + button.";
const SETTINGS_URL =
  "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility";

function ports(
  trusted: boolean[],
  responses: number[],
  openSettings: AccessibilityPorts["openSettings"] = async () => {},
) {
  const checks = [...trusted];
  const answers = [...responses];
  return {
    isTrusted: vi.fn(() => checks.shift() ?? false),
    whenReady: vi.fn(async () => {}),
    requestListing: vi.fn(),
    showMessageBox: vi.fn(async (_options: AccessibilityDialog) => ({
      response: answers.shift() ?? 1,
    })),
    openSettings: vi.fn(openSettings),
    // Calls the condition once, as the real helper does before it waits.
    waitUntil: vi.fn(async (condition: () => boolean) => condition()),
  };
}

describe("ensureAccessibilityPermission", () => {
  it("returns true without a dialog when the app is trusted at once", async () => {
    const p = ports([true], []);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(true);
    expect(p.showMessageBox).not.toHaveBeenCalled();
  });

  it("shows the dialog only once the app is ready, because Electron refuses a dialog before that", async () => {
    let ready!: () => void;
    const p = {
      ...ports([false], [1]),
      whenReady: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            ready = resolve;
          }),
      ),
    };
    const result = ensureAccessibilityPermission(p);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(p.showMessageBox).not.toHaveBeenCalled();

    ready();
    await expect(result).resolves.toBe(false);
    expect(p.showMessageBox).toHaveBeenCalledTimes(1);
  });

  it("shows the first-round text and returns false on Quit", async () => {
    const p = ports([false], [1]);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(false);
    expect(p.showMessageBox).toHaveBeenCalledTimes(1);
    expect(p.showMessageBox).toHaveBeenCalledWith({
      type: "warning",
      title: TITLE,
      message: FIRST_MESSAGE,
      detail: FIRST_DETAIL,
      buttons: BUTTONS,
      defaultId: 0,
      cancelId: 1,
    });
    expect(p.requestListing).not.toHaveBeenCalled();
    expect(p.openSettings).not.toHaveBeenCalled();
    expect(p.waitUntil).not.toHaveBeenCalled();
  });

  it("lists the app, opens the pane and waits 60 s, checking every second", async () => {
    const p = ports([false, true], [0]);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(true);
    expect(p.requestListing).toHaveBeenCalledTimes(1);
    expect(p.openSettings).toHaveBeenCalledWith(SETTINGS_URL);
    expect(p.waitUntil).toHaveBeenCalledWith(
      expect.any(Function),
      60_000,
      1_000,
    );
    expect(p.showMessageBox).toHaveBeenCalledTimes(1);
  });

  it("ignores a failure to open the settings pane", async () => {
    const p = ports([false, true], [0], async () => {
      throw new Error("no handler");
    });
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(true);
    expect(p.waitUntil).toHaveBeenCalledTimes(1);
  });

  it("shows the later-round text after every wait that ends without the grant", async () => {
    const p = ports([false, false, false, true], [0, 0, 0]);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(true);
    const shown = p.showMessageBox.mock.calls.map(([options]) => options);
    expect(shown.map((o) => [o.message, o.detail])).toEqual([
      [FIRST_MESSAGE, FIRST_DETAIL],
      [LATER_MESSAGE, LATER_DETAIL],
      [LATER_MESSAGE, LATER_DETAIL],
    ]);
    for (const o of shown) {
      expect(o.title).toBe(TITLE);
      expect(o.buttons).toEqual(BUTTONS);
    }
    expect(p.requestListing).toHaveBeenCalledTimes(3);
  });

  it("returns false when Quit is pressed in a later round", async () => {
    const p = ports([false, false], [0, 1]);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(false);
    expect(p.showMessageBox).toHaveBeenCalledTimes(2);
    expect(p.showMessageBox.mock.calls[1][0].message).toBe(LATER_MESSAGE);
  });
});
