export function recordAuthTiming(stage: string, start: number) {
  performance.measure?.(`levup.auth.${stage}`, { start });
}

export async function timeAuthOperation<T>(stage: string, run: () => Promise<T>): Promise<T> {
  const start = performance.now();
  try {
    return await run();
  } finally {
    recordAuthTiming(stage, start);
  }
}
