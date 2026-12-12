/** A button's title: what it does, then the key bound to it when one is set. */
export function withKey(label: string, key: string | null | undefined) {
  return key ? `${label} (${key})` : label;
}
