import type { LoadZoneEvent } from "@ipc/types";

/** All times are times on the stopwatch, so a pause does not count. */
export interface MapSession {
  /** Ids of the maps left, each once. */
  done: string[];
  deaths: number;
  /** The last map entered; `since` is null while the character is elsewhere. */
  map: { id: string; time: number; since: number | null } | null;
}

export const newSession = (): MapSession => ({
  done: [],
  deaths: 0,
  map: null,
});

/** The ids of the areas a waystone opens start with "Map": MapRiverside. */
const isMap = (zone: string) => zone.startsWith("map");

export function enterArea(
  session: MapSession,
  { zone, seed }: Pick<LoadZoneEvent, "zone" | "seed">,
  ms: number,
): MapSession {
  // the seed tells two runs of the same map apart
  const id = `${zone}/${seed}`;
  // a character that died comes back in the map it is in
  if (session.map?.id === id && session.map.since !== null) return session;

  const left = leaveMap(session, ms);
  if (!isMap(zone)) return left;
  const time = left.map?.id === id ? left.map.time : 0;
  return { ...left, map: { id, time, since: ms } };
}

/** The log has no line for a finished map, so one counts when it is left. */
function leaveMap(session: MapSession, ms: number): MapSession {
  const { map, done } = session;
  if (!map || map.since === null) return session;
  const time = map.time + ms - map.since;
  return {
    ...session,
    done: time > 0 && !done.includes(map.id) ? [...done, map.id] : done,
    map: { ...map, time, since: null },
  };
}

export const addDeath = (session: MapSession): MapSession => ({
  ...session,
  deaths: session.deaths + 1,
});

/** The map the character is in goes on, from zero. */
export function resetSession({ map }: MapSession, ms: number): MapSession {
  return {
    ...newSession(),
    map: map && map.since !== null ? { id: map.id, time: 0, since: ms } : null,
  };
}

/** `undefined` before the first map. */
export function mapTime({ map }: MapSession, ms: number): number | undefined {
  return map ? map.time + (map.since === null ? 0 : ms - map.since) : undefined;
}

export function mapsPerHour({ done }: MapSession, ms: number): number {
  return ms > 0 ? (done.length * 3_600_000) / ms : 0;
}
