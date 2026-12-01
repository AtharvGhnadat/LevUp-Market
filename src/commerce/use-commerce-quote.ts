import { useEffect, useState } from "react";
import { CheckoutError, quoteCart, type QuoteResponse } from "@/lib/cashfree";
import type { Selection } from "../../supabase/functions/_shared/commerce-types";

type QuoteState =
  | { status: "idle" | "loading" }
  | { status: "ready"; value: QuoteResponse }
  | { status: "error"; message: string; code: string };

export function useCommerceQuote(items: Selection[] | null, pin: string | null = null) {
  const key = items?.length ? JSON.stringify({ items, pin }) : "";
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; attempt: number; state: QuoteState }>();
  useEffect(() => {
    if (!key) return;
    const abort = new AbortController();
    const input = JSON.parse(key) as { items: Selection[]; pin: string | null };
    const timeout = window.setTimeout(
      () => {
        void quoteCart(input.items, input.pin, abort.signal).then(
          (value) => {
            if (!abort.signal.aborted)
              setResult({ key, attempt, state: { status: "ready", value } });
          },
          (error: unknown) => {
            if (!abort.signal.aborted)
              setResult({
                key,
                attempt,
                state: {
                  status: "error",
                  code: error instanceof CheckoutError ? error.code : "UNAVAILABLE",
                  message:
                    error instanceof CheckoutError
                      ? error.message
                      : "We could not check current prices. Try again.",
                },
              });
          },
        );
      },
      pin ? 220 : 0,
    );
    return () => {
      clearTimeout(timeout);
      abort.abort();
    };
  }, [key, attempt, pin]);

  const state: QuoteState = !key
    ? { status: "idle" }
    : result?.key === key && result.attempt === attempt
      ? result.state
      : { status: "loading" };
  return { state, retry: () => setAttempt((count) => count + 1) };
}
