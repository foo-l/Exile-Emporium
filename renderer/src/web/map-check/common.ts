import { STAT_BY_MATCH_STR_V2, STATS_ITERATOR } from "@/assets/data";

export interface MapCheckConfig {
  profile: number;
  showNewStats: boolean;
  selectedStats: MapCheckStat[];
}

export interface MapCheckStat {
  matcher: string;
  decision: string;
}

export enum StatTag {
  Outdated = 1,
  HeistExclusive,
  UberMapExclusive,
}

export interface StatMatcher {
  matchStr: string;
  tag?: StatTag;
}

export function decisionHasColor(decisionSet: string, profileName: number) {
  // Three profiles stored as "---"
  // -: undefined
  // d: deadly mod
  // w: warning
  // g: good mod
  // s: marked as seen
  const idx = profileName - 1;
  return decisionSet[idx] !== "-" && decisionSet[idx] !== "s";
}

/** Whether any modifier carries a mark in the shown profile. */
export function hasMark(config: MapCheckConfig): boolean {
  return config.selectedStats.some(({ decision }) =>
    decisionHasColor(decision, config.profile),
  );
}

export function nextDecision(current: string): string {
  switch (current) {
    case "d":
      return "w";
    case "w":
      return "g";
    case "g":
      return "s";
  }
  return "d";
}

export function decisionCreate(
  value: string,
  profileName: number,
  updateSet = "---",
) {
  const idx = profileName - 1;
  const split = updateSet.split("");
  split[idx] = value;
  return split.join("");
}

export function isOutdated(profileName: number, stat: MapCheckStat): boolean {
  return (
    decisionHasColor(stat.decision, profileName) &&
    // the text is looked up, not one stat: two stats of a group can share it
    STAT_BY_MATCH_STR_V2(stat.matcher) == null
  );
}

function tagToShowOrder(tag?: StatTag): number {
  switch (tag) {
    case StatTag.UberMapExclusive:
      return 1;
    case StatTag.HeistExclusive:
      return 2;
  }
  return 0;
}

/** Every modifier text that the stat data marks as a modifier of an area. */
export function findAllAreaMods(): StatMatcher[] {
  const found = new Map<string, StatMatcher>();
  for (const line of STATS_ITERATOR("AreaMods")) {
    // a line holds one stat, or a group of stats that share a text
    const stats = "stats" in line ? line.stats : [line];
    for (const stat of stats) {
      if (
        !stat.fromAreaMods &&
        !stat.fromUberAreaMods &&
        !stat.fromHeistAreaMods
      )
        continue;

      const tag =
        stat.fromHeistAreaMods && !stat.fromAreaMods
          ? StatTag.HeistExclusive
          : stat.fromUberAreaMods && !stat.fromAreaMods
            ? StatTag.UberMapExclusive
            : undefined;

      for (const c of stat.matchers) {
        found.set(c.string, { matchStr: c.string, tag });
      }
    }
  }
  return [...found.values()].sort(
    (a, b) =>
      tagToShowOrder(a.tag) - tagToShowOrder(b.tag) ||
      a.matchStr.localeCompare(b.matchStr),
  );
}
