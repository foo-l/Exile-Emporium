export async function waitUntil(
  condition: () => boolean,
  timeoutMs: number,
  intervalMs: number,
): Promise<boolean> {
  const startedAt = Date.now();

  while (!condition()) {
    const remaining = timeoutMs - (Date.now() - startedAt);
    if (remaining <= 0) return false;

    await new Promise<void>((resolve) => {
      setTimeout(resolve, Math.min(intervalMs, remaining));
    });
  }

  return true;
}
