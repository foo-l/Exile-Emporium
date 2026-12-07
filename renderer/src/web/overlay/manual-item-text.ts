export interface ManualItemTextPosition {
  x: number;
  y: number;
}

export interface ManualItemTextPayload {
  clipboard: string;
  position: ManualItemTextPosition;
  focusOverlay: true;
  target: "price-check";
}

export function createManualItemTextPayload(
  clipboard: string,
  position: ManualItemTextPosition,
): ManualItemTextPayload | undefined {
  if (!clipboard.trim()) return undefined;

  return {
    clipboard,
    position,
    focusOverlay: true,
    target: "price-check",
  };
}
