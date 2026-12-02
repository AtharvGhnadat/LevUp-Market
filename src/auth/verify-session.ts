import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import { timeAuthOperation } from "./auth-timing";

type Auth = SupabaseClient["auth"];
type Verification =
  | { status: "signed-in"; user: User }
  | { status: "signed-out"; expired: boolean }
  | { status: "unavailable" };

const inFlight = new Map<string, Promise<Verification>>();

// Used only to bind the recovery UI to the same Supabase session across refreshes.
export function readSessionId(session: Session): string | null {
  try {
    const payload = session.access_token.split(".")[1];
    const claims: { session_id?: unknown } = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return typeof claims.session_id === "string" && claims.session_id ? claims.session_id : null;
  } catch {
    return null;
  }
}

export function verifyCustomerSession(auth: Auth, session: Session): Promise<Verification> {
  const token = session.access_token;
  if (!token || !session.user?.id) {
    return Promise.resolve({ status: "signed-out", expired: false });
  }
  const existing = inFlight.get(token);
  if (existing) return existing;

  // SDK listeners are synchronous. Leave the callback before calling back into Auth.
  const verification = new Promise<Verification>((resolve) => {
    setTimeout(() => {
      void timeAuthOperation("session.verify", async () => {
        const { data, error } = await auth.getUser(token);
        if (error) {
          if (
            error.status === 401 ||
            error.status === 403 ||
            error.name === "AuthSessionMissingError"
          ) {
            return { status: "signed-out", expired: true } as const;
          }
          return { status: "unavailable" } as const;
        }
        const user = data.user;
        if (
          user?.id === session.user.id &&
          user.email &&
          user.email_confirmed_at &&
          !user.is_anonymous
        ) {
          return { status: "signed-in", user } as const;
        }
        return { status: "signed-out", expired: false } as const;
      }).then(resolve, () => resolve({ status: "unavailable" }));
    }, 0);
  }).finally(() => inFlight.delete(token));
  inFlight.set(token, verification);
  return verification;
}

export async function discardAuthSession(auth: Auth, session: Session) {
  // A newer sign-in in another tab may already have replaced this attempt.
  const { data } = await auth.getSession();
  if (data.session?.access_token === session.access_token) await auth.signOut({ scope: "local" });
}

export class CustomerSessionError extends Error {}

export async function requireCustomerSession(auth: Auth, session: Session) {
  const verified = await verifyCustomerSession(auth, session);
  if (verified.status === "signed-in") {
    const { data } = await auth.getSession();
    if (data.session?.access_token === session.access_token) return verified.user;
    throw new CustomerSessionError();
  }
  await discardAuthSession(auth, session).catch(() => undefined);
  throw new CustomerSessionError();
}
