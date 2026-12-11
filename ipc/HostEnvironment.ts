export type HostPlatform = "windows" | "macos" | "linux" | "other";
export type CloudProvider = "geforce-now";

export interface HostEnvironment {
  platform: HostPlatform;
  cloudProvider?: CloudProvider;
}

export type GameVersion = "poe1" | "poe2" | "unknown";

export interface GameWindowTarget {
  title: string;
  gameVersion: GameVersion;
  cloudProvider?: CloudProvider;
  resolution:
    | "manual"
    | "detected"
    | "ambiguous"
    | "fallback"
    | "permission-required"
    | "unavailable";
}

const DEFAULT_GAME_WINDOW_TITLE = "Path of Exile 2";
// The GeForce NOW client's window while it streams the game, read from a macOS
// session on 2026-12-11.
const GEFORCE_NOW_GAME_WINDOW_TITLE = "Path of Exile 2 on GeForce NOW";
const GEFORCE_NOW_TITLE = /geforce\s*now|nvidia\s+games?\s+streaming|\bgfn\b/i;

export function detectGameVersionFromTitle(title: string): GameVersion {
  if (/path of exile\s*2|\bpoe\s*2\b/i.test(title)) return "poe2";
  if (/path of exile|\bpoe\s*1\b/i.test(title)) return "poe1";
  return "unknown";
}

// A browser tab or document about the game also has the game's name in its
// title, so the name alone must be the whole title.
// shortcut: a tab titled "<game> ... GeForce NOW" still matches, tighten once
// real GeForce NOW window titles are known.
function isGameWindowTitle(title: string): boolean {
  return (
    /^path of exile(\s*2)?$/i.test(title.trim()) ||
    (GEFORCE_NOW_TITLE.test(title) &&
      detectGameVersionFromTitle(title) !== "unknown")
  );
}

export function resolveGameWindowTarget(
  configuredTitle: string,
  sourceTitles: string[],
  detectionStatus:
    "available" | "permission-required" | "unavailable" = "available",
  geforceNowRunning = false,
): GameWindowTarget {
  const configured = configuredTitle.trim();
  if (configured) {
    const sourceTitle = sourceTitles.find((title) =>
      title.toLocaleLowerCase().includes(configured.toLocaleLowerCase()),
    );
    const title = sourceTitle ?? configured;
    return {
      title,
      gameVersion: detectGameVersionFromTitle(title),
      cloudProvider: detectHostEnvironment("", [title, ...sourceTitles])
        .cloudProvider,
      resolution: "manual",
    };
  }

  if (detectionStatus !== "available") {
    // Without window titles, a running GeForce NOW client is the only evidence.
    if (geforceNowRunning) {
      return {
        title: GEFORCE_NOW_GAME_WINDOW_TITLE,
        gameVersion: "poe2",
        cloudProvider: "geforce-now",
        resolution: detectionStatus,
      };
    }
    return {
      title: DEFAULT_GAME_WINDOW_TITLE,
      gameVersion: "unknown",
      resolution: detectionStatus,
    };
  }

  const gameTitles = sourceTitles.filter(isGameWindowTitle);
  if (gameTitles.length === 1) {
    const title = gameTitles[0];
    return {
      title,
      gameVersion: detectGameVersionFromTitle(title),
      cloudProvider: detectHostEnvironment("", sourceTitles).cloudProvider,
      resolution: "detected",
    };
  }
  if (gameTitles.length > 1) {
    return {
      title: DEFAULT_GAME_WINDOW_TITLE,
      gameVersion: "unknown",
      resolution: "ambiguous",
    };
  }

  const geforceNowTitles = sourceTitles.filter(
    (title) => detectHostEnvironment("", [title]).cloudProvider,
  );
  if (geforceNowTitles.length === 1) {
    return {
      title: geforceNowTitles[0],
      gameVersion: "unknown",
      cloudProvider: "geforce-now",
      resolution: "detected",
    };
  }
  if (geforceNowTitles.length > 1) {
    return {
      title: DEFAULT_GAME_WINDOW_TITLE,
      gameVersion: "unknown",
      resolution: "ambiguous",
    };
  }

  return {
    title: DEFAULT_GAME_WINDOW_TITLE,
    gameVersion: "unknown",
    resolution: "fallback",
  };
}

export function detectHostEnvironment(
  platform: string,
  windowTitles: string[],
): HostEnvironment {
  const hostPlatform: HostPlatform =
    platform === "win32"
      ? "windows"
      : platform === "darwin"
        ? "macos"
        : platform === "linux"
          ? "linux"
          : "other";
  const cloudProvider = windowTitles.some((title) =>
    GEFORCE_NOW_TITLE.test(title),
  )
    ? "geforce-now"
    : undefined;
  return { platform: hostPlatform, cloudProvider };
}

export function detectHostEnvironmentFromSources(
  platform: string,
  configuredTitle: string,
  sourceTitles: string[],
): HostEnvironment {
  return detectHostEnvironment(platform, [configuredTitle, ...sourceTitles]);
}
