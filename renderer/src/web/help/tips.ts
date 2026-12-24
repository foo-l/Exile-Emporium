import { TipsFrequency } from "../Config";

// A tip's number is its key, `tips.tip_<n>`. 5, 9 and 14 are gone: they
// described controls the app no longer has.
export const TIP_IDS = [
  1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
  25, 26, 27, 28, 29, 30,
];

export function randomTip(): number {
  return TIP_IDS[Math.floor(Math.random() * TIP_IDS.length)];
}

export const TIP_FREQUENCY_MAP: Record<TipsFrequency, number> = {
  [TipsFrequency.Always]: 1,
  [TipsFrequency.MoreOften]: 7,
  [TipsFrequency.Normal]: 20,
  [TipsFrequency.Rarely]: 50,
  [TipsFrequency.VeryRarely]: 100,
  [TipsFrequency.Never]: -1,
};
