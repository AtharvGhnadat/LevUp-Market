import { useEffect, useReducer, useState } from "react";

type Load<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { status: "ready"; value: T } | { status: "error"; message: string };

export function useResourceQuery<T>(load: Load<T> | null, delay = 0) {
  const [revision, retry] = useReducer((value: number) => value + 1, 0);
  const [settled, setSettled] = useState<{
    load: Load<T>;
    revision: number;
    result: Result<T>;
  } | null>(null);

  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      let result: Result<T>;
      try {
        result = { status: "ready", value: await load(controller.signal) };
      } catch (error) {
        result = {
          status: "error",
          message:
            error instanceof Error ? error.message : "Resources are temporarily unavailable.",
        };
      }
      if (!controller.signal.aborted) setSettled({ load, revision, result });
    }, delay);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [load, delay, revision]);

  const state =
    load && settled?.load === load && settled.revision === revision
      ? settled.result
      : ({ status: "loading" } as const);
  return { state, retry };
}
