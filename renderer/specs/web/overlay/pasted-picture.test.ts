import { describe, expect, it } from "vitest";
import { firstPicture } from "@/web/overlay/pasted-picture";

const text = { kind: "string", type: "text/plain" };
const pdf = { kind: "file", type: "application/pdf" };
const png = { kind: "file", type: "image/png" };
const jpeg = { kind: "file", type: "image/jpeg" };

describe("firstPicture", () => {
  it("takes the first image file among the items", () => {
    expect(firstPicture([text, pdf, jpeg, png])).toBe(jpeg);
  });

  it("takes nothing from text or other files", () => {
    expect(firstPicture([])).toBeUndefined();
    expect(firstPicture([text, pdf])).toBeUndefined();
    // a text that calls itself an image is no file
    expect(
      firstPicture([{ kind: "string", type: "image/png" }]),
    ).toBeUndefined();
  });
});
