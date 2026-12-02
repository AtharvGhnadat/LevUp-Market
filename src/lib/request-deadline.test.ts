import { expect, it, vi } from "vitest";
import { requestDeadline } from "./request-deadline";

it("aborts a stalled request and preserves a caller cancellation", () => {
  vi.useFakeTimers();
  try {
    const stalled = requestDeadline(12_000);
    vi.advanceTimersByTime(12_000);
    expect(stalled.reason).toMatchObject({ name: "TimeoutError" });

    const caller = new AbortController();
    const cancelled = requestDeadline(12_000, caller.signal);
    const reason = new DOMException("Cancelled", "AbortError");
    caller.abort(reason);
    expect(cancelled.reason).toBe(reason);
    expect(requestDeadline(12_000, caller.signal).reason).toBe(reason);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
