import { useEffect, useRef, useState, type ReactNode } from "react";
import { isSupabaseConfigured } from "@/lib/supabase-config";
import { requestDeadline } from "@/lib/request-deadline";
import { replaceAppLocation, to } from "@/lib/routes";
import { isRecoverySession, setRecoverySession } from "./auth-navigation";
import { AuthContext, type AuthState } from "./auth-context";
import { recordAuthTiming } from "./auth-timing";
import { readSessionId, verifyCustomerSession } from "./verify-session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => ({
    status: isSupabaseConfigured() ? "loading" : "unavailable",
  }));
  const [signOutPending, setSignOutPending] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const signingOut = useRef(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    let active = true;
    let revision = 0;
    let hadSession = false;
    let sessionOwner: string | null = null;
    let activeSubscription: { unsubscribe: () => void } | undefined;
    const started = performance.now();
    let restored = false;
    const accept = (value: AuthState) => {
      if (!active) return;
      if (!restored && value.status !== "loading") {
        restored = true;
        recordAuthTiming("session.restore", started);
      }
      setState(value);
    };

    void import("@/lib/supabase")
      .then(({ getSupabaseClient }) => {
        if (!active) return;
        const auth = getSupabaseClient().auth;
        const {
          data: { subscription },
        } = auth.onAuthStateChange((event, session) => {
          const current = ++revision;
          if (!session?.user?.id) {
            accept({
              status: "signed-out",
              expired: hadSession && event !== "SIGNED_OUT" && !signingOut.current,
            });
            hadSession = false;
            sessionOwner = null;
            return;
          }

          hadSession = true;
          if (session.user.id !== sessionOwner) {
            setSignOutError("");
            accept({ status: "loading" });
          }
          sessionOwner = session.user.id;
          const sessionId = readSessionId(session);
          if (event === "PASSWORD_RECOVERY" && sessionId) setRecoverySession(sessionId);
          if (
            event === "PASSWORD_RECOVERY" ||
            isRecoverySession(sessionId, event === "INITIAL_SESSION" ? session.user.id : undefined)
          ) {
            accept({ status: "recovering" });
            return;
          }

          void verifyCustomerSession(auth, session).then((verified) => {
            if (current === revision) accept(verified);
          });
        });

        activeSubscription = subscription;
      })
      .catch(() => accept({ status: "unavailable" }));

    return () => {
      active = false;
      activeSubscription?.unsubscribe();
    };
  }, []);

  const owner = state.status === "signed-in" ? state.user.id : null;
  const [pushNotice, setPushNotice] = useState("");
  const [consentVersion, setConsentVersion] = useState(0);
  useEffect(() => {
    const changed = () => setConsentVersion((v) => v + 1);
    window.addEventListener("levup:push-consent", changed);
    return () => window.removeEventListener("levup:push-consent", changed);
  }, []);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void import("@/notifications/browser")
      .then(async (browser) => {
        if (!active || !browser.deviceEnabled(owner) || !(await browser.pushSupported()) || !active)
          return;
        unsubscribe = browser.listenForPush(() => {
          if (active) {
            setPushNotice(owner);
            window.dispatchEvent(new Event("levup:notification"));
          }
        });
        await browser.refreshDevice(owner);
      })
      .catch(() => {});
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [owner, consentVersion]);

  async function signOut() {
    if (signingOut.current) return;
    signingOut.current = true;
    setSignOutPending(true);
    setSignOutError("");
    try {
      const { getSupabaseClient } = await import("@/lib/supabase");
      if (owner) {
        try {
          const deadline = requestDeadline(4_000);
          await Promise.race([
            import("@/notifications/browser").then((browser) => {
              if (!deadline.aborted && browser.deviceEnabled(owner)) {
                return browser.disableDevice(owner, deadline);
              }
            }),
            new Promise<void>((resolve) =>
              deadline.addEventListener("abort", () => resolve(), { once: true }),
            ),
          ]);
        } catch {
          /* Sign-out remains available if push or the network is unavailable. */
        }
      }
      const { error } = await getSupabaseClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      setRecoverySession(null);
      setPushNotice("");
      replaceAppLocation(to("/"));
    } catch {
      let localSessionExists = true;
      try {
        const { getSupabaseClient } = await import("@/lib/supabase");
        const { data } = await getSupabaseClient().auth.getSession();
        localSessionExists = Boolean(data.session);
      } catch {
        // If the browser session cannot be read, leave the retry available.
      }
      if (!localSessionExists) {
        setRecoverySession(null);
        setPushNotice("");
      }
      setSignOutError(
        localSessionExists
          ? "We couldn't sign you out. Please try again."
          : "You’re signed out on this device. We couldn't confirm that the session was revoked.",
      );
    } finally {
      signingOut.current = false;
      setSignOutPending(false);
    }
  }

  return (
    <AuthContext.Provider value={{ state, signOut, signOutPending, signOutError }}>
      {children}
      {owner && pushNotice === owner && (
        <aside
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-md border border-line bg-white p-4 shadow-md"
        >
          <a className="workspace-link" href={to("/dashboard/notifications")}>
            View your workspace update
          </a>
          <button className="ms-3 min-h-11" onClick={() => setPushNotice("")}>
            Dismiss
          </button>
        </aside>
      )}
    </AuthContext.Provider>
  );
}
