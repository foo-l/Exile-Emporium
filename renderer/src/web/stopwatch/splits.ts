import { Duration } from "luxon";

/** A campaign has about 100 zones; the rest is room for maps. */
export const MAX_BEST_ZONES = 200;
export const SHOWN_SPLITS = 5;

/** Zone id to the shortest stopwatch time it was reached in, oldest entry first. */
export type BestTimes = Record<string, number>;

export interface Split {
  zone: string;
  /** Not in the zone line of the log: the scene line after it brings it. */
  name?: string;
  ms: number;
  /** Seconds to the best time before this run; negative is faster. */
  diff?: number;
  /** Only on the first zone of an act in this run. */
  act?: number;
}

/** The game numbers its campaign zones by act: g2_1 is in act 2. */
function actOf(zone: string): number | undefined {
  const match = /^g(\d+)_/.exec(zone);
  return match ? Number(match[1]) : undefined;
}

/** The same list when the zone is a hideout or was already reached in this run. */
export function addSplit(
  splits: Split[],
  bests: BestTimes,
  zone: string,
  ms: number,
): Split[] {
  if (zone.includes("hideout") || splits.some((s) => s.zone === zone)) {
    return splits;
  }
  const act = actOf(zone);
  const best: number | undefined = bests[zone];
  return [
    ...splits,
    {
      zone,
      ms,
      act: splits.some((s) => actOf(s.zone) === act) ? undefined : act,
      diff: best === undefined ? undefined : Math.round((ms - best) / 1000),
    },
  ];
}

/** Scenes in brackets are the loading screen, "(null)", and the main menu, "(unknown)". */
export function nameLastSplit(splits: Split[], scene: string): Split[] {
  const last = splits.at(-1);
  if (!last || last.name || scene.startsWith("(")) return splits;
  return [...splits.slice(0, -1), { ...last, name: scene }];
}

/** The same record when the time is not faster. */
export function withBest(
  bests: BestTimes,
  zone: string,
  ms: number,
): BestTimes {
  return bests[zone] <= ms ? bests : newest({ ...bests, [zone]: ms });
}

const newest = (bests: BestTimes): BestTimes =>
  Object.fromEntries(Object.entries(bests).slice(-MAX_BEST_ZONES));

/** A record edited by hand in config.json: unusable entries go; at most MAX_BEST_ZONES. */
export function validBests(value: unknown): BestTimes {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return newest(
    Object.fromEntries(
      Object.entries(value).filter(
        ([, ms]) => Number.isFinite(ms) && (ms as number) >= 0,
      ),
    ),
  );
}

/**
 * Settings edit a copy: `null` there means cleared, otherwise the live times win.
 * An empty copy is not a clear: the times of a run since the window opened count.
 */
export function bestsAfterSettingsSave(
  live: BestTimes | undefined,
  edited: BestTimes | null | undefined,
): BestTimes {
  return edited === null ? {} : (live ?? edited ?? {});
}

export function formatDiff(seconds: number): string {
  const sign = seconds > 0 ? "+" : seconds < 0 ? "-" : "";
  return sign + Duration.fromMillis(Math.abs(seconds) * 1000).toFormat("m:ss");
}
