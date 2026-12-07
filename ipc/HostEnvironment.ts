export type HostPlatform = "windows" | "macos" | "linux" | "other";
export type CloudProvider = "geforce-now";

export interface HostEnvironment {
  platform: HostPlatform;
  cloudProvider?: CloudProvider;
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
    /geforce\s*now|nvidia\s+games?\s+streaming|\bgfn\b/i.test(title),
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
