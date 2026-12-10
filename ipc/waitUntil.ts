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

/** Calls `probe` every `intervalMs` until it returns a value. */
export async function pollFor<T>(
  probe: () => Promise<T | undefined>,
  intervalMs: number,
): Promise<T> {
  for (;;) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, intervalMs);
    });
    const value = await probe();
    if (value !== undefined) return value;
  }
}
