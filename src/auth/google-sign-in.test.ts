import { beforeEach, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({
  popup: vi.fn(),
  credential: vi.fn(),
  exchange: vi.fn(),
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
  getSupabaseClient: () => ({ auth: { signInWithIdToken: fixture.exchange } }),
}));
vi.mock("@/lib/supabase-config", () => ({
  getSupabaseUrl: () => "https://fixture.supabase.invalid/",
  getSupabaseAnonKey: () => "sb_publishable_test",
}));
import { checkGoogleProvider, signInWithGoogle } from "./google-sign-in";
beforeEach(() => {
  vi.resetAllMocks();
  fixture.popup.mockResolvedValue({});
  fixture.signOut.mockResolvedValue(undefined);
  fixture.credential.mockReturnValue({
    idToken: "fixture-google-id",
    accessToken: "fixture-access",
  });
});
it("exchanges the Google provider credential and clears the temporary Firebase session", async () => {
  fixture.exchange.mockResolvedValue({ data: { session: {} }, error: null });
  await signInWithGoogle();
  expect(fixture.exchange).toHaveBeenCalledWith({
    provider: "google",
    token: "fixture-google-id",
    access_token: "fixture-access",
  });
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
  fixture.exchange.mockResolvedValue({ data: { session: {} }, error: null });
  fixture.signOut.mockRejectedValue(new Error("Cleanup unavailable"));
  await expect(signInWithGoogle()).resolves.toBeUndefined();
});

it("retains the provider-disabled error even when Firebase cleanup fails", async () => {
  fixture.exchange.mockResolvedValue({
    data: { session: null },
    error: { code: "provider_disabled" },
  });
  fixture.signOut.mockRejectedValue(new Error("Cleanup unavailable"));
  await expect(signInWithGoogle()).rejects.toMatchObject({ code: "provider_disabled" });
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
