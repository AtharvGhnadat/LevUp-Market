import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { AuthProvider } from "./AuthProvider";
import { useAuth } from "./auth-context";

const fixture = vi.hoisted(() => ({ getUser: vi.fn(), onAuthStateChange: vi.fn() }));
vi.mock("@/lib/supabase-config", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase", () => ({ getSupabaseClient: () => ({ auth: fixture }) }));
vi.mock("@/notifications/browser", () => ({ deviceEnabled: () => false }));

type Listener = (event: AuthChangeEvent, session: Session | null) => void;
const listeners = new Set<Listener>();
const unsubscribe = vi.fn();
const user = {
  id: "member",
  email: "verified@example.invalid",
  email_confirmed_at: "2026",
} as User;
const token = `header.${btoa(JSON.stringify({ session_id: "recovery-session" }))}.signature`;
const session = { access_token: token, user } as Session;

function emit(event: AuthChangeEvent, value: Session | null) {
  for (const listener of listeners) listener(event, value);
}

beforeEach(() => {
  listeners.clear();
  localStorage.clear();
  vi.resetAllMocks();
  fixture.onAuthStateChange.mockImplementation((listener: Listener) => {
    listeners.add(listener);
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            listeners.delete(listener);
            unsubscribe();
          },
        },
      },
    };
  });
  fixture.getUser.mockResolvedValue({ data: { user }, error: null });
});

it("restores once for repeated events, checks refreshed tokens, and unsubscribes", async () => {
  const { result, unmount } = renderHook(useAuth, { wrapper: AuthProvider, reactStrictMode: true });
  expect(result.current.state.status).toBe("loading");
  await waitFor(() => expect(listeners.size).toBe(1));
  act(() => {
    emit("INITIAL_SESSION", session);
    emit("SIGNED_IN", session);
  });
  await waitFor(() => expect(result.current.state).toEqual({ status: "signed-in", user }));
  expect(fixture.getUser).toHaveBeenCalledExactlyOnceWith(token);

  const refreshed = { ...session, access_token: token + "-rotated" };
  act(() => emit("TOKEN_REFRESHED", refreshed));
  await waitFor(() => expect(fixture.getUser).toHaveBeenLastCalledWith(refreshed.access_token));
  unmount();
  expect(listeners.size).toBe(0);
  expect(unsubscribe).toHaveBeenCalledOnce();
});

it("ignores verification responses that finish after sign-out", async () => {
  let finish!: (result: { data: { user: User }; error: null }) => void;
  fixture.getUser.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await waitFor(() => expect(listeners.size).toBe(1));
  act(() => emit("INITIAL_SESSION", session));
  await waitFor(() => expect(fixture.getUser).toHaveBeenCalledOnce());
  act(() => emit("SIGNED_OUT", null));
  await act(async () => finish({ data: { user }, error: null }));
  expect(result.current.state.status).toBe("signed-out");
});

it("keeps recovery restricted across token rotation and allows a different session", async () => {
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await waitFor(() => expect(listeners.size).toBe(1));
  act(() => emit("PASSWORD_RECOVERY", session));
  act(() => emit("TOKEN_REFRESHED", { ...session, access_token: token + "-rotated" }));
  expect(result.current.state.status).toBe("recovering");
  expect(fixture.getUser).not.toHaveBeenCalled();

  const newToken = `header.${btoa(JSON.stringify({ session_id: "new-session" }))}.signature`;
  act(() => emit("SIGNED_IN", { ...session, access_token: newToken }));
  await waitFor(() => expect(result.current.state.status).toBe("signed-in"));
});
