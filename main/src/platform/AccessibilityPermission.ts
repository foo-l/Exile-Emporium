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
}

const SETTINGS_URL =
  "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility";
const WAIT_MS = 60_000;
const CHECK_EVERY_MS = 1_000;
const OPEN_SETTINGS = 0;

const FIRST_ROUND = {
  message: "Exile Emporium needs Accessibility permission to run.",
  detail:
    'In System Settings, open Privacy & Security > Accessibility and turn on Exile Emporium. macOS 27 names this list "Device Control and Data Access". If Exile Emporium is not in the list, add it with the + button. The app starts by itself once the switch is on. It needs this permission to detect its hotkeys and to press the game\'s copy keys.',
};
// After a full wait, the usual cause is a list entry that no longer matches this copy of the app.
const LATER_ROUND = {
  message: "Exile Emporium still has no Accessibility permission.",
  detail:
    "If Exile Emporium is already switched on in the list, macOS holds an entry that does not match this copy of the app. Select Exile Emporium in the list, remove it with the − button, then add it again with the + button. The app starts by itself once the switch is on.",
};

/** Resolves true once the app is trusted, false when the user quits. */
export async function ensureAccessibilityPermission(
  ports: AccessibilityPorts,
): Promise<boolean> {
  if (ports.isTrusted()) return true;

  for (let round = 0; ; round++) {
    const { response } = await ports.showMessageBox({
      type: "warning",
      title: "Accessibility permission required",
      ...(round === 0 ? FIRST_ROUND : LATER_ROUND),
      buttons: ["Open Accessibility Settings", "Quit"],
      defaultId: OPEN_SETTINGS,
      cancelId: 1,
    });
    if (response !== OPEN_SETTINGS) return false;

    ports.requestListing();
    try {
      await ports.openSettings(SETTINGS_URL);
    } catch {
      // The dialog includes the manual path if this deep link is unavailable.
    }

    if (await ports.waitUntil(ports.isTrusted, WAIT_MS, CHECK_EVERY_MS)) {
      return true;
    }
  }
}
