export function rampVolumeSteps(
  fromNormalized: number,
  toNormalized: number,
  durationMs: number,
  applyVolume: (value: number) => Promise<void> | void,
): Promise<void> {
  const start = Math.min(1, Math.max(0, fromNormalized));
  const end = Math.min(1, Math.max(0, toNormalized));
  if (durationMs <= 100 || Math.abs(end - start) < 0.01) {
    return Promise.resolve(applyVolume(end)).then(() => undefined);
  }

  const steps = Math.min(16, Math.max(4, Math.round(durationMs / 150)));
  const intervalMs = Math.max(40, Math.round(durationMs / steps));
  let step = 0;

  return new Promise((resolve) => {
    const timer = setInterval(() => {
      step += 1;
      const ratio = Math.min(1, step / steps);
      const next = start + (end - start) * ratio;
      void Promise.resolve(applyVolume(next)).catch(() => undefined);
      if (step >= steps) {
        clearInterval(timer);
        resolve();
      }
    }, intervalMs);
  });
}
