import { useEffect, useState } from "react";

type QueryState<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "error" };

export function useCatalogQuery<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<QueryState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    void load(request.signal).then(
      (data) => {
        if (!request.signal.aborted) setState({ status: "ready", data });
      },
      () => {
        if (!request.signal.aborted) setState({ status: "error" });
      },
    );
    return () => request.abort();
  }, [attempt, load]);

  return {
    state,
    retry() {
      setState({ status: "loading" });
      setAttempt((value) => value + 1);
    },
  };
}
