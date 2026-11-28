import { beforeEach, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({
  popup: vi.fn(),
  credential: vi.fn(),
  exchange: vi.fn(),
  getUser: vi.fn(),
  getSession: vi.fn(),
  signOutSupabase: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("firebase/app", () => ({ getApps: () => [], initializeApp: vi.fn() }));
vi.mock("firebase/auth", () => ({
  initializeAuth: () => ({}),
  inMemoryPersistence: {},
  browserPopupRedirectResolver: {},
  GoogleAuthProvider: class {
    static credentialFromResult = fixture.credential;
    setCustomParameters() {}
  },
  signInWithPopup: fixture.popup,
  signOut: fixture.signOut,
}));
vi.mock("@/lib/supabase", () => ({
  getSupabaseClient: () => ({
    auth: {
      signInWithIdToken: fixture.exchange,
      getUser: fixture.getUser,
      getSession: fixture.getSession,
      signOut: fixture.signOutSupabase,
    },
  }),
}));
vi.mock("@/lib/supabase-config", () => ({
  getSupabaseUrl: () => "https://fixture.supabase.invalid/",
  getSupabaseAnonKey: () => "sb_publishable_test",
}));
import { checkGoogleProvider, googleErrorMessage, signInWithGoogle } from "./google-sign-in";
const user = { id: "verified-user", email: "fixture@example.invalid", email_confirmed_at: "2026" };
const session = { access_token: "fixture-supabase-access", user };
beforeEach(() => {
  vi.resetAllMocks();
  fixture.popup.mockResolvedValue({});
  fixture.signOut.mockResolvedValue(undefined);
  fixture.getUser.mockResolvedValue({ data: { user }, error: null });
  fixture.getSession.mockResolvedValue({ data: { session }, error: null });
  fixture.credential.mockReturnValue({
    idToken: "fixture-google-id",
    accessToken: "fixture-access",
  });
});
it("exchanges the Google provider credential and clears the temporary Firebase session", async () => {
  fixture.exchange.mockResolvedValue({ data: { session }, error: null });
  await signInWithGoogle();
  expect(fixture.exchange).toHaveBeenCalledWith({
    provider: "google",
    token: "fixture-google-id",
    access_token: "fixture-access",
  });
  expect(fixture.getUser).toHaveBeenCalledExactlyOnceWith(session.access_token);
  expect(fixture.signOut).toHaveBeenCalledOnce();
});
it("rejects a missing workspace session and clears Firebase sign-in", async () => {
  fixture.exchange.mockResolvedValue({ data: { session: null }, error: null });
  await expect(signInWithGoogle()).rejects.toThrow();
  expect(fixture.signOut).toHaveBeenCalledOnce();
});
it("skips the workspace exchange when the popup is cancelled", async () => {
  fixture.popup.mockRejectedValue({ code: "auth/popup-closed-by-user" });
  await expect(signInWithGoogle()).rejects.toMatchObject({ code: "auth/popup-closed-by-user" });
  expect(fixture.exchange).not.toHaveBeenCalled();
});

it("keeps the verified Supabase session when Firebase cleanup fails", async () => {
  fixture.exchange.mockResolvedValue({ data: { session }, error: null });
  fixture.signOut.mockRejectedValue(new Error("Cleanup unavailable"));
  await expect(signInWithGoogle()).resolves.toBeUndefined();
});

it("clears the unverified Supabase session without accepting another user's identity", async () => {
  fixture.exchange.mockResolvedValue({ data: { session }, error: null });
  fixture.getUser.mockResolvedValue({
    data: { user: { ...user, id: "different-user" } },
    error: null,
  });
  await expect(signInWithGoogle()).rejects.toThrow();
  expect(fixture.signOutSupabase).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
  expect(fixture.signOut).toHaveBeenCalledOnce();
});

it.each([
  ["auth/popup-blocked", /Allow pop-ups/],
  ["auth/network-request-failed", /Check your connection/],
  ["auth/unauthorized-domain", /unavailable at this address/],
  ["auth/account-exists-with-different-credential", /sign-in method you used before/],
])("reports a recoverable message for %s", (code, message) => {
  expect(googleErrorMessage({ code })).toMatch(message);
});

it("retains the provider-disabled error even when Firebase cleanup fails", async () => {
  fixture.exchange.mockResolvedValue({
    data: { session: null },
    error: { code: "provider_disabled" },
  });
  fixture.signOut.mockRejectedValue(new Error("Cleanup unavailable"));
  await expect(signInWithGoogle()).rejects.toMatchObject({ code: "provider_disabled" });
});

it.each([
  [
    "Unacceptable audience in id_token: [fixture-audience]",
    "audience_mismatch",
    "rejected the Google client ID",
  ],
  [
    "Passed nonce and nonce in id_token should either both exist or not.",
    "nonce_mismatch",
    "failed a nonce check",
  ],
  ["Nonces mismatch", "nonce_mismatch", "failed a nonce check"],
  ["Bad ID token", "invalid_id_token", "couldn’t establish your LevUp session"],
  ["Unexpected provider response", "exchange_rejected", "couldn’t establish your LevUp session"],
])("reports a sanitized diagnostic for %s", async (message, reason, notice) => {
  const warning = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  fixture.exchange.mockResolvedValue({ data: { session: null }, error: { status: 400, message } });
  try {
    const error = await signInWithGoogle().catch((failure: unknown) => failure);
    expect(warning).toHaveBeenCalledExactlyOnceWith(
      `[LevUp Auth] Supabase rejected the Google exchange (${reason}, HTTP 400)`,
    );
    expect(googleErrorMessage(error)).toContain(notice);
    expect(fixture.getUser).not.toHaveBeenCalled();
    expect(fixture.signOut).toHaveBeenCalledOnce();
  } finally {
    warning.mockRestore();
  }
});

it("distinguishes explicit provider disablement from an unavailable settings endpoint", async () => {
  const realFetch = globalThis.fetch;
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response(JSON.stringify({ external: { google: false } })))
    .mockResolvedValueOnce(new Response(JSON.stringify({ external: { google: true } })))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  globalThis.fetch = request;
  try {
    const signal = new AbortController().signal;
    await expect(checkGoogleProvider(signal)).resolves.toBe("disabled");
    await expect(checkGoogleProvider(signal)).resolves.toBe("enabled");
    await expect(checkGoogleProvider(signal)).resolves.toBe("unknown");
    expect(request).toHaveBeenCalledWith("https://fixture.supabase.invalid/auth/v1/settings", {
      signal,
      headers: { apikey: "sb_publishable_test" },
    });
  } finally {
    globalThis.fetch = realFetch;
  }
});
