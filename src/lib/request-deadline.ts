export function requestDeadline(timeoutMs: number, parent?: AbortSignal | null): AbortSignal {
  const controller = new AbortController();
  if (parent?.aborted) {
    controller.abort(parent.reason);
    return controller.signal;
  }

  const timer = setTimeout(
    () => controller.abort(new DOMException("Request timed out", "TimeoutError")),
    timeoutMs,
  );
  controller.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  parent?.addEventListener("abort", () => controller.abort(parent.reason), {
    signal: controller.signal,
    once: true,
  });
  return controller.signal;
}
