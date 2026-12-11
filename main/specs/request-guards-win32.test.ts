import { describe, expect, it, vi } from "vitest";
import { resolveInside } from "../src/host-files/requestGuards";

// Windows path rules on every runner: a backslash is a separator only there
vi.mock("path", async () => {
  const { win32 } = await vi.importActual<typeof import("path")>("path");
  return { ...win32, default: win32 };
});

describe("resolveInside with Windows paths", () => {
  const root = "D:\\app\\dist";

  it("resolves files below the root", () => {
    expect(resolveInside(root, "/assets/a%20b.js")).toBe(
      "D:\\app\\dist\\assets\\a b.js",
    );
  });

  it("rejects backslash paths that leave the root", () => {
    expect(resolveInside(root, "/..%5C..%5Csecret.txt")).toBeUndefined();
    expect(
      resolveInside(root, "/assets%5C..%5C..%5Csecret.txt"),
    ).toBeUndefined();
  });

  it("keeps a drive-letter path below the root", () => {
    expect(resolveInside(root, "/C:%5CWindows%5Cwin.ini")).toBe(
      "D:\\app\\dist\\C:\\Windows\\win.ini",
    );
  });
});
