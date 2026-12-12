export interface AccessibilityDialog {
  type: "warning";
  title: string;
  message: string;
  detail: string;
  buttons: string[];
  defaultId: number;
  cancelId: number;
}

/** The macOS and Electron calls the permission flow needs; main.ts passes the real ones. */
export interface AccessibilityPorts {
  /** `systemPreferences.isTrustedAccessibilityClient(false)` */
  isTrusted: () => boolean;
  /** `app.whenReady()`: Electron throws when a dialog is asked for before the app is ready. */
  whenReady: () => Promise<unknown>;
  /** `systemPreferences.isTrustedAccessibilityClient(true)`: macOS adds the app to the list. */
  requestListing: () => void;
  showMessageBox: (
    options: AccessibilityDialog,
  ) => Promise<{ response: number }>;
  openSettings: (url: string) => Promise<void>;
  waitUntil: (
    condition: () => boolean,
    timeoutMs: number,
    intervalMs: number,
  ) => Promise<boolean>;
  /** `app.relaunch` with the restart mark, then `app.quit()`. */
  restart: () => void;
  /** `app.isInApplicationsFolder()`; true for a development run. */
  isInApplicationsFolder: () => boolean;
  /** This start came from the dialog's Restart button (the restart mark is in argv). */
  startedAfterRestart: boolean;
}

export interface AccessibilityResult {
  granted: boolean;
  /** The app's log line for how the check ended. */
  outcome: string;
}

const SETTINGS_URL =
  "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility";
const WAIT_MS = 60_000;
const CHECK_EVERY_MS = 1_000;
const LOG_PREFIX = "info [Accessibility] Permission:";
const OPEN = "Open Accessibility Settings";
const RESTART = "Restart";
const QUIT = "Quit";

export const APPLICATIONS_HINT =
  "Exile Emporium does not run from the Applications folder. Quit it, move it into Applications and start it from there: for a copy that runs from the disk image or the Downloads folder, macOS can keep a permission entry that does not match it.";

const FIRST_ROUND = {
  message: "Exile Emporium needs Accessibility permission to run.",
  detail:
    'In System Settings, open Privacy & Security > Accessibility and turn on Exile Emporium. macOS 27 names this list "Device Control and Data Access". If Exile Emporium is not in the list, add it with the + button. The app continues once macOS reports the permission. If that does not happen within a minute, this dialog comes back and offers to restart the app. It needs this permission to detect its hotkeys and to press the game\'s copy keys.',
};
const STILL_MISSING = "Exile Emporium still has no Accessibility permission.";
// After a full wait: the running app may still be told "no" until it restarts.
const LATER_ROUND = {
  message: STILL_MISSING,
  detail:
    "If the switch for Exile Emporium is already on in the list, press Restart: macOS sometimes reports the permission to an app only after a restart. If the switch is off, press Open Accessibility Settings and turn it on.",
};
// After a restart from the dialog: the list entry does not match this copy of the app.
const MISMATCH_ROUND = {
  message: STILL_MISSING,
  detail:
    'The app was restarted and macOS still reports no permission. Press Open Accessibility Settings. If the switch for Exile Emporium is off, turn it on. If it is on, macOS holds an entry that does not match this copy of the app: select Exile Emporium in the list, remove it with the − button, then add it again with the + button. The list is in System Settings under Privacy & Security > Accessibility (macOS 27 names it "Device Control and Data Access").',
};

const plural = (n: number) => `${n} round${n === 1 ? "" : "s"} of the dialog`;

/** Resolves granted once the app is trusted; not granted when the user quits or restarts. */
export async function ensureAccessibilityPermission(
  ports: AccessibilityPorts,
): Promise<AccessibilityResult> {
  const restarted = ports.startedAfterRestart;
  const afterRestart = "trusted after a restart from the dialog";
  if (ports.isTrusted()) {
    return {
      granted: true,
      outcome: `${LOG_PREFIX} ${restarted ? afterRestart : "trusted at start"}`,
    };
  }
  await ports.whenReady();

  for (let round = 1; ; round++) {
    const first = round === 1 && !restarted;
    const text = first ? FIRST_ROUND : restarted ? MISMATCH_ROUND : LATER_ROUND;
    const buttons = first ? [OPEN, QUIT] : [RESTART, OPEN, QUIT];
    const hint = ports.isInApplicationsFolder() ? "" : ` ${APPLICATIONS_HINT}`;
    const { response } = await ports.showMessageBox({
      type: "warning",
      title: "Accessibility permission required",
      message: text.message,
      detail: text.detail + hint,
      buttons,
      // the likely fix is the default; after a restart that is the list entry
      defaultId: restarted && !first ? buttons.indexOf(OPEN) : 0,
      cancelId: buttons.indexOf(QUIT),
    });
    const choice = buttons[response] ?? QUIT;
    if (choice === RESTART) {
      ports.restart();
      return {
        granted: false,
        outcome: `${LOG_PREFIX} the user chose Restart in round ${round}`,
      };
    }
    if (choice === QUIT) {
      return {
        granted: false,
        outcome: `${LOG_PREFIX} the user chose Quit in round ${round}`,
      };
    }

    ports.requestListing();
    try {
      await ports.openSettings(SETTINGS_URL);
    } catch {
      // The dialog includes the manual path if this deep link is unavailable.
    }

    if (await ports.waitUntil(ports.isTrusted, WAIT_MS, CHECK_EVERY_MS)) {
      const rounds = plural(round);
      return {
        granted: true,
        outcome: `${LOG_PREFIX} ${
          restarted
            ? `${afterRestart} and ${rounds}`
            : `trusted after ${rounds}`
        }`,
      };
    }
  }
}
