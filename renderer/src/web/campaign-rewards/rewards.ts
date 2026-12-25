import type { ClientLogEvent } from "@ipc/types";

/** A permanent bonus as Client.txt reported it: the game's text, or a number of skill points. */
export type Reward = { ts: number; done: boolean } & (
  { bonus: string } | { points: number; pointType: "passive" | "weapon-set" }
);

/** The list with the reward `event` reports, ticked; the same list for any other event. */
export function addReward(list: Reward[], event: ClientLogEvent): Reward[] {
  const entry = { ts: event.ts, done: true };
  if (event.type === "permanent-bonus") {
    return [...list, { ...entry, bonus: event.permanentBonus }];
  }
  if (
    event.type === "skill-point" &&
    // atlas points are not part of the campaign
    (event.pointType === "passive" || event.pointType === "weapon-set")
  ) {
    const { points, pointType } = event;
    return [...list, { ...entry, points, pointType }];
  }
  return list;
}

/** The entries of a saved list that are whole, whatever the config file holds. */
export function validRewards(list: unknown): Reward[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (e): e is Reward =>
      typeof e?.ts === "number" &&
      typeof e.done === "boolean" &&
      ("bonus" in e
        ? typeof e.bonus === "string"
        : typeof e.points === "number" &&
          (e.pointType === "passive" || e.pointType === "weapon-set")),
  );
}
