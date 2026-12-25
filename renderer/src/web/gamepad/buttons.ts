/** What is read of a `Gamepad`; `navigator.getGamepads()` holds nulls too. */
export interface PadState {
  readonly buttons: ReadonlyArray<{ readonly pressed: boolean }>;
}

type Pads = ReadonlyArray<PadState | null>;

const MAX_BUTTONS = 2;
const MAX_INDEX = 31;

// the Gamepad API's standard mapping, by index
const NAMES = [
  "A / Cross",
  "B / Circle",
  "X / Square",
  "Y / Triangle",
  "L1",
  "R1",
  "L2",
  "R2",
  "Select / Share",
  "Start / Options",
  "L3",
  "R3",
  "D-pad up",
  "D-pad down",
  "D-pad left",
  "D-pad right",
  "Home",
];

export const buttonName = (index: number): string | undefined => NAMES[index];

/**
 * `pressed` on the poll where all of `buttons` are down on a controller that
 * was in `released`: seen without them since it appeared, by its index. One
 * that appears with them down gives no press until they are released.
 */
export function pressStep(
  released: ReadonlySet<number>,
  pads: Pads,
  buttons: readonly number[],
): { released: ReadonlySet<number>; pressed: boolean } {
  const isDown = (pad: PadState) =>
    buttons.every((i) => pad.buttons[i]?.pressed);
  return {
    released: new Set(
      pads.flatMap((pad, index) => (pad && !isDown(pad) ? [index] : [])),
    ),
    pressed: pads.some(
      (pad, index) => pad && released.has(index) && isDown(pad),
    ),
  };
}

/** The setting's recorder: the most held together in one press, done on release. */
export function recordStep(
  recorded: readonly number[],
  pads: Pads,
): { held: number[]; done: boolean } {
  const down = pads
    .flatMap((pad) => pad?.buttons.map((b, i) => (b.pressed ? i : -1)) ?? [])
    .filter((i) => i >= 0 && i <= MAX_INDEX);
  const now = [...new Set(down)].slice(0, MAX_BUTTONS);
  return {
    held: now.length > recorded.length ? now : [...recorded],
    done: recorded.length > 0 && now.length === 0,
  };
}

/** A saved or imported value: anything but up to two different indexes is off. */
export function validGamepadButtons(value: unknown): number[] {
  const valid =
    Array.isArray(value) &&
    value.length <= MAX_BUTTONS &&
    new Set(value).size === value.length &&
    value.every((i) => Number.isInteger(i) && i >= 0 && i <= MAX_INDEX);
  return valid ? [...(value as number[])] : [];
}
