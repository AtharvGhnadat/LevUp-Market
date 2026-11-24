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

export async function signInWithGoogle() {
  auth ??= createGoogleAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  try {
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.idToken) throw new Error("Missing Google credential");
    const { data, error } = await getSupabaseClient().auth.signInWithIdToken({
      provider: "google",
      token: credential.idToken,
      access_token: credential.accessToken,
    });
    if (error) throw error;
    if (!data.session) throw new Error("Google session exchange failed");
  } finally {
    // Firebase uses memory persistence. Cleanup must not hide the Supabase result.
    await signOut(auth).catch(() => undefined);
  }
}

export function googleErrorMessage(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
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
  return "Google sign-in is unavailable. Try again or continue with email.";
}
