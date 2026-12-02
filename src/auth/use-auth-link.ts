import { useEffect, useRef, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { setRecoverySession } from "./auth-navigation";
import { timeAuthOperation } from "./auth-timing";
import { discardAuthSession, readSessionId, requireCustomerSession } from "./verify-session";
import { to } from "@/lib/routes";

type Mode = "confirmation" | "recovery";
type LinkState =
  | { status: "checking" | "invalid" }
  | { status: "ready"; userId: string; sessionId: string | null };

async function verifyLink(
  code: string,
  flowId: string | undefined,
  mode: Mode,
): Promise<LinkState> {
  if (!code || code.length > 2048) return { status: "invalid" };
  try {
    const auth = getSupabaseClient().auth;
    let recoveryToken: string | undefined;
    const {
      data: { subscription },
    } = auth.onAuthStateChange((event, session) => {
      if (event !== "PASSWORD_RECOVERY" || !session) return;
      recoveryToken = session.access_token;
      const sessionId = readSessionId(session);
      if (sessionId) setRecoverySession(sessionId);
    });
    const { data, error } = await timeAuthOperation("link.exchange", () =>
      auth.exchangeCodeForSession(code, flowId === undefined ? undefined : { flowId }),
    ).finally(() => subscription.unsubscribe());
    if (error || !data.session) return { status: "invalid" };
    const recovery = recoveryToken === data.session.access_token;
    const sessionId = readSessionId(data.session);
    if (recovery !== (mode === "recovery") || (recovery && !sessionId)) {
      await discardAuthSession(auth, data.session);
      return { status: "invalid" };
    }
    const user = await requireCustomerSession(auth, data.session);
    return {
      status: "ready",
      userId: user.id,
      sessionId,
    };
  } catch {
    return { status: "invalid" };
  }
}

export function useAuthLink(mode: Mode, redirect?: () => void) {
  const [{ code, flowId }] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    return {
      code: query.has("error") || query.has("error_code") ? "" : (query.get("code") ?? ""),
      flowId: query.get("sb_flow_id") ?? undefined,
    };
  });
  const [state, setState] = useState<LinkState>({ status: "checking" });
  const operation = useRef<Promise<LinkState> | null>(null);

  useEffect(() => {
    const path = mode === "recovery" ? "/reset-password" : "/auth/callback";
    window.history.replaceState(null, "", to(path));
    operation.current ??= verifyLink(code, flowId, mode);
    let active = true;
    void operation.current.then((result) => {
      if (!active) return;
      if (result.status === "ready" && redirect) redirect();
      else setState(result);
    });
    return () => {
      active = false;
    };
  }, [code, flowId, mode, redirect]);

  return state;
}
