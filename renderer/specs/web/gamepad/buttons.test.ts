import { describe, expect, it } from "vitest";
import {
  buttonName,
  pressStep,
  recordStep,
  validGamepadButtons,
  type PadState,
} from "@/web/gamepad/buttons";

const pad = (...down: number[]): PadState => ({
  buttons: Array.from({ length: 17 }, (_, i) => ({
    pressed: down.includes(i),
  })),
});

/** The number of presses counted over successive polls. */
function presses(buttons: number[], ...polls: Array<Array<PadState | null>>) {
  let released: ReadonlySet<number> = new Set();
  let count = 0;
  for (const pads of polls) {
    const step = pressStep(released, pads, buttons);
    released = step.released;
    if (step.pressed) count += 1;
  }
  return count;
}

describe("pressStep", () => {
  it("counts a held button once", () => {
    expect(presses([3], [pad()], [pad(3)], [pad(3)], [pad(3)])).toBe(1);
  });

  it("counts again after a release", () => {
    expect(presses([3], [pad()], [pad(3)], [pad()], [pad(3)])).toBe(2);
  });

  it("counts two buttons only when both are down, until one is released", () => {
    expect(presses([4, 5], [pad()], [pad(4)], [pad(5)])).toBe(0);
    expect(presses([4, 5], [pad(4)], [pad(4, 5)], [pad(4, 5)])).toBe(1);
    expect(presses([4, 5], [pad(5)], [pad(4, 5)], [pad(4)], [pad(4, 5)])).toBe(
      2,
    );
  });

  it("needs both buttons on one controller", () => {
    expect(presses([4, 5], [pad(), pad()], [pad(4), pad(5)])).toBe(0);
    expect(presses([4, 5], [null, pad()], [null, pad(4, 5)])).toBe(1);
  });

  it("does not count a button still held when its controller comes back", () => {
    expect(presses([3], [pad()], [pad(3)], [null], [pad(3)])).toBe(1);
    expect(presses([3], [pad(3)], [null], [pad(3)])).toBe(0);
    expect(presses([3], [pad()], [], [pad(3)])).toBe(0);
  });

  it("counts a controller first seen with the button down after one release", () => {
    expect(presses([3], [pad(3)], [pad(3)])).toBe(0);
    expect(presses([3], [pad(3)], [pad()], [pad(3)], [pad(3)])).toBe(1);
  });

  it("keeps two controllers apart", () => {
    // the first is held all the time, the second is pressed twice
    expect(
      presses(
        [3],
        [pad(3), pad()],
        [pad(3), pad(3)],
        [pad(3), pad()],
        [pad(3), pad(3)],
      ),
    ).toBe(2);
    // the second drops out and comes back held while the first is idle
    expect(presses([3], [pad(), pad(3)], [pad(), null], [pad(), pad(3)])).toBe(
      0,
    );
  });

  it("never counts with no button chosen", () => {
    expect(presses([], [pad()], [pad(3)])).toBe(0);
  });
});

describe("recordStep", () => {
  it("takes what was held together in the first press, on release", () => {
    let step = recordStep([], [pad()]);
    expect(step).toEqual({ held: [], done: false });
    step = recordStep(step.held, [pad(4)]);
    step = recordStep(step.held, [pad(4, 5)]);
    step = recordStep(step.held, [pad(5)]);
    expect(step).toEqual({ held: [4, 5], done: false });
    expect(recordStep(step.held, [pad()])).toEqual({
      held: [4, 5],
      done: true,
    });
  });

  it("keeps at most two buttons", () => {
    expect(recordStep([], [pad(1, 2, 3)]).held).toEqual([1, 2]);
  });
});

describe("validGamepadButtons", () => {
  it("keeps up to two different whole numbers from 0 to 31", () => {
    expect(validGamepadButtons([])).toEqual([]);
    expect(validGamepadButtons([0])).toEqual([0]);
    expect(validGamepadButtons([31, 4])).toEqual([31, 4]);
  });

  it.each([
    undefined,
    null,
    3,
    "3",
    {},
    [1, 2, 3],
    [1, 1],
    [-1],
    [32],
    [1.5],
    ["1"],
  ])("turns %j into none", (value) => {
    expect(validGamepadButtons(value)).toEqual([]);
  });
});

describe("buttonName", () => {
  it("names the standard mapping", () => {
    expect([0, 3, 4, 8, 12, 15, 16].map(buttonName)).toEqual([
      "A / Cross",
      "Y / Triangle",
      "L1",
      "Select / Share",
      "D-pad up",
      "D-pad right",
      "Home",
    ]);
  });

  it("has no name for other indexes", () => {
    expect(buttonName(17)).toBeUndefined();
  });
});
