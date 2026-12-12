import { describe, expect, it, vi } from "vitest";
import {
  ensureAccessibilityPermission as runFlow,
  APPLICATIONS_HINT,
  type AccessibilityDialog,
  type AccessibilityPorts,
} from "../src/platform/AccessibilityPermission";

const TITLE = "Accessibility permission required";
const FIRST_BUTTONS = ["Open Accessibility Settings", "Quit"];
const BUTTONS = ["Restart", "Open Accessibility Settings", "Quit"];
const [RESTART, OPEN, QUIT] = [0, 1, 2];
const FIRST_MESSAGE = "Exile Emporium needs Accessibility permission to run.";
const FIRST_DETAIL =
  'In System Settings, open Privacy & Security > Accessibility and turn on Exile Emporium. macOS 27 names this list "Device Control and Data Access". If Exile Emporium is not in the list, add it with the + button. The app continues once macOS reports the permission. If that does not happen within a minute, this dialog comes back and offers to restart the app. It needs this permission to detect its hotkeys and to press the game\'s copy keys.';
const LATER_MESSAGE = "Exile Emporium still has no Accessibility permission.";
const LATER_DETAIL =
  "If the switch for Exile Emporium is already on in the list, press Restart: macOS sometimes reports the permission to an app only after a restart. If the switch is off, press Open Accessibility Settings and turn it on.";
const MISMATCH_DETAIL =
  'The app was restarted and macOS still reports no permission. Press Open Accessibility Settings. If the switch for Exile Emporium is off, turn it on. If it is on, macOS holds an entry that does not match this copy of the app: select Exile Emporium in the list, remove it with the − button, then add it again with the + button. The list is in System Settings under Privacy & Security > Accessibility (macOS 27 names it "Device Control and Data Access").';
const SETTINGS_URL =
  "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility";

function ports(
  trusted: boolean[],
  responses: number[],
  openSettings: AccessibilityPorts["openSettings"] = async () => {},
  extra: Partial<Omit<AccessibilityPorts, "showMessageBox">> = {},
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
    restart: vi.fn(),
    isInApplicationsFolder: vi.fn(() => true),
    startedAfterRestart: false,
    ...extra,
  };
}

/** The resolved value of the flow, as the old tests read it. */
async function ensureAccessibilityPermission(p: AccessibilityPorts) {
  return (await runFlow(p)).granted;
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
      buttons: FIRST_BUTTONS,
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
    const p = ports([false, false, false, true], [0, OPEN, OPEN]);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(true);
    const shown = p.showMessageBox.mock.calls.map(([options]) => options);
    expect(shown.map((o) => [o.message, o.detail])).toEqual([
      [FIRST_MESSAGE, FIRST_DETAIL],
      [LATER_MESSAGE, LATER_DETAIL],
      [LATER_MESSAGE, LATER_DETAIL],
    ]);
    expect(shown[0].buttons).toEqual(FIRST_BUTTONS);
    for (const o of shown) expect(o.title).toBe(TITLE);
    for (const o of shown.slice(1)) {
      expect(o.buttons).toEqual(BUTTONS);
      expect(o.defaultId).toBe(RESTART);
      expect(o.cancelId).toBe(QUIT);
    }
    expect(p.requestListing).toHaveBeenCalledTimes(3);
  });

  it("returns false when Quit is pressed in a later round", async () => {
    const p = ports([false, false], [0, QUIT]);
    await expect(ensureAccessibilityPermission(p)).resolves.toBe(false);
    expect(p.showMessageBox).toHaveBeenCalledTimes(2);
    expect(p.showMessageBox.mock.calls[1][0].message).toBe(LATER_MESSAGE);
  });

  it("has no Restart button and no promise of an automatic start in the first round", async () => {
    const p = ports([false], [1]);
    await ensureAccessibilityPermission(p);
    const [options] = p.showMessageBox.mock.calls[0];
    expect(options.buttons).not.toContain("Restart");
    expect(options.detail).not.toContain("starts by itself");
  });

  it("restarts from a later round and does nothing else", async () => {
    const p = ports([false, false], [0, RESTART]);
    await expect(runFlow(p)).resolves.toMatchObject({ granted: false });
    expect(p.restart).toHaveBeenCalledTimes(1);
    expect(p.requestListing).toHaveBeenCalledTimes(1); // from round 1 only
    expect(p.openSettings).toHaveBeenCalledTimes(1);
    expect(p.waitUntil).toHaveBeenCalledTimes(1);
    expect(p.showMessageBox).toHaveBeenCalledTimes(2);
  });

  it("does not restart when Quit is pressed", async () => {
    const p = ports([false, false], [0, QUIT]);
    await runFlow(p);
    expect(p.restart).not.toHaveBeenCalled();
  });

  it("shows the mismatch advice at once after a restart, with Open as the default", async () => {
    const p = ports([false], [QUIT], undefined, { startedAfterRestart: true });
    await runFlow(p);
    expect(p.showMessageBox).toHaveBeenCalledWith({
      type: "warning",
      title: TITLE,
      message: LATER_MESSAGE,
      detail: MISMATCH_DETAIL,
      buttons: BUTTONS,
      defaultId: OPEN,
      cancelId: QUIT,
    });
  });

  it("keeps the mismatch advice in every round after a restart", async () => {
    const p = ports([false, false, true], [OPEN, OPEN], undefined, {
      startedAfterRestart: true,
    });
    await runFlow(p);
    const details = p.showMessageBox.mock.calls.map(([o]) => o.detail);
    expect(details).toEqual([MISMATCH_DETAIL, MISMATCH_DETAIL]);
  });

  it("shows no dialog when trusted after a restart", async () => {
    const p = ports([true], [], undefined, { startedAfterRestart: true });
    await expect(runFlow(p)).resolves.toEqual({
      granted: true,
      outcome:
        "info [Accessibility] Permission: trusted after a restart from the dialog",
    });
    expect(p.showMessageBox).not.toHaveBeenCalled();
  });

  it.each([
    ["first", [false], [1]],
    // round 1 has two buttons: 0 is Open there
    ["later", [false, false], [0, QUIT]],
  ])(
    "adds the Applications sentence in the %s round only when the app is elsewhere",
    async (_name, trusted, answers) => {
      const elsewhere = ports(trusted, answers, undefined, {
        isInApplicationsFolder: vi.fn(() => false),
      });
      await runFlow(elsewhere);
      expect(elsewhere.showMessageBox).toHaveBeenCalledTimes(answers.length);
      for (const [o] of elsewhere.showMessageBox.mock.calls) {
        expect(o.detail).toContain(APPLICATIONS_HINT);
      }
      const inside = ports(trusted, answers);
      await runFlow(inside);
      for (const [o] of inside.showMessageBox.mock.calls) {
        expect(o.detail).not.toContain(APPLICATIONS_HINT);
      }
    },
  );

  it("adds the Applications sentence to the mismatch advice too", async () => {
    const p = ports([false], [QUIT], undefined, {
      startedAfterRestart: true,
      isInApplicationsFolder: () => false,
    });
    await runFlow(p);
    expect(p.showMessageBox.mock.calls[0][0].detail).toBe(
      `${MISMATCH_DETAIL} ${APPLICATIONS_HINT}`,
    );
  });

  describe("outcome line", () => {
    const line = (text: string) => `info [Accessibility] Permission: ${text}`;
    it.each([
      ["trusted at start", [true], [], line("trusted at start")],
      [
        "trusted after 1 round",
        [false, true],
        [0],
        line("trusted after 1 round of the dialog"),
      ],
      [
        "trusted after 2 rounds",
        [false, false, true],
        [0, OPEN],
        line("trusted after 2 rounds of the dialog"),
      ],
      ["Quit in round 1", [false], [1], line("the user chose Quit in round 1")],
      [
        "Quit in round 2",
        [false, false],
        [0, QUIT],
        line("the user chose Quit in round 2"),
      ],
      [
        "Restart in round 2",
        [false, false],
        [0, RESTART],
        line("the user chose Restart in round 2"),
      ],
    ])("%s", async (_name, trusted, answers, outcome) => {
      const p = ports(trusted, answers);
      expect((await runFlow(p)).outcome).toBe(outcome);
    });

    it("names the restart when granted after a restart and a round", async () => {
      const p = ports([false, true], [OPEN], undefined, {
        startedAfterRestart: true,
      });
      expect((await runFlow(p)).outcome).toBe(
        line(
          "trusted after a restart from the dialog and 1 round of the dialog",
        ),
      );
    });
  });
});
