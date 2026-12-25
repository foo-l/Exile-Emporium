/** The first image file of a paste or a drop. */
export function firstPicture<T extends { kind: string; type: string }>(
  items: ArrayLike<T>,
): T | undefined {
  return Array.from(items).find(
    (item) => item.kind === "file" && item.type.startsWith("image/"),
  );
}
