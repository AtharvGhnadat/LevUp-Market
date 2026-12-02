import { firebaseConfig, getFirebaseApp } from "@/lib/firebase";
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  inMemoryPersistence,
  initializeAuth,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { getSupabaseClient } from "@/lib/supabase";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase-config";
import { timeAuthOperation } from "./auth-timing";
import { CustomerSessionError, requireCustomerSession } from "./verify-session";

export const googleSignInConfigured = Boolean(firebaseConfig.apiKey);

export async function checkGoogleProvider(
  signal: AbortSignal,
): Promise<"enabled" | "disabled" | "unknown"> {
  try {
    const response = await fetch(getSupabaseUrl().replace(/\/+$/, "") + "/auth/v1/settings", {
      headers: { apikey: getSupabaseAnonKey() },
      signal,
    });
    if (!response.ok) return "unknown";
    const settings: { external?: { google?: unknown } } = await response.json();
    if (settings.external?.google === false) return "disabled";
    if (settings.external?.google === true) return "enabled";
  } catch {
    // A temporary settings check failure should not block the popup.
  }
  return "unknown";
}

function createGoogleAuth() {
  const app = getFirebaseApp();
  return initializeAuth(app, {
    persistence: inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
}
let auth: ReturnType<typeof createGoogleAuth> | undefined;

class GoogleCredentialError extends Error {}
class GoogleProviderConfigurationError extends Error {
  constructor(readonly reason: "audience_mismatch" | "nonce_mismatch") {
    super("Google provider configuration rejected the credential");
  }
}

function googleExchangeRejection(message: string) {
  if (/^unacceptable audience in id_token\b/i.test(message)) return "audience_mismatch";
  if (/^(passed nonce and nonce in id_token\b|nonces mismatch\b)/i.test(message))
    return "nonce_mismatch";
  if (/^bad id token\b/i.test(message)) return "invalid_id_token";
  return "exchange_rejected";
}

export async function signInWithGoogle() {
  auth ??= createGoogleAuth();
  const firebaseAuth = auth;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await timeAuthOperation("google.popup", () =>
    signInWithPopup(firebaseAuth, provider),
  );
  try {
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const googleIdToken = credential?.idToken;
    if (!googleIdToken) throw new GoogleCredentialError();
    const supabaseAuth = getSupabaseClient().auth;
    const { data, error } = await timeAuthOperation("google.exchange", () =>
      supabaseAuth.signInWithIdToken({
        provider: "google",
        token: googleIdToken,
        access_token: credential.accessToken,
      }),
    );
    if (error) {
      const reason = googleExchangeRejection(error.message);
      if (import.meta.env.DEV) {
        console.warn(
          `[LevUp Auth] Supabase rejected the Google exchange (${reason}, HTTP ${error.status ?? "unknown"})`,
        );
      }
      if (reason === "audience_mismatch" || reason === "nonce_mismatch") {
        throw new GoogleProviderConfigurationError(reason);
      }
      throw error;
    }
    if (!data.session) throw new CustomerSessionError();
    await requireCustomerSession(supabaseAuth, data.session);
  } finally {
    // The Firebase session is temporary and uses memory persistence.
    await signOut(firebaseAuth).catch(() => undefined);
  }
}

export function googleErrorMessage(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
  const status = error && typeof error === "object" && "status" in error ? error.status : 0;
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request")
    return "Google sign-in was cancelled. You can try again.";
  if (code === "provider_disabled" || code === "auth/operation-not-allowed")
    return "Google sign-in is not enabled here. Continue with email.";
  if (code === "auth/unauthorized-domain")
    return "Google sign-in is unavailable at this address. Continue with email.";
  if (code === "auth/network-request-failed")
    return "We could not reach Google. Check your connection and try again.";
  if (code === "auth/popup-blocked")
    return "Allow pop-ups for this site, then try Google sign-in again.";
  if (code === "auth/account-exists-with-different-credential")
    return "Try the sign-in method you used before or choose a different Google account.";
  if (status === 429 || code === "over_request_rate_limit" || code === "auth/too-many-requests")
    return "Too many attempts. Wait a moment before trying again.";
  if (error instanceof GoogleCredentialError)
    return "Google didn’t return the credential needed to sign in. Try again or use email.";
  if (error instanceof GoogleProviderConfigurationError) {
    return error.reason === "audience_mismatch"
      ? "LevUp’s sign-in service rejected the Google client ID. You can sign in with email."
      : "Google sign-in failed a nonce check. You can sign in with email.";
  }
  if (error instanceof CustomerSessionError || status === 400 || status === 401 || status === 422)
    return "We couldn’t establish your LevUp session. Try Google again or sign in with email.";
  return "Google sign-in is unavailable. Try again or continue with email.";
}
