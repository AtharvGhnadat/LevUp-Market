import { createHash } from "node:crypto";
import type { Page, Route } from "@playwright/test";

export const fixtureEmail = "student@example.invalid";
export const fixturePassword = "Fixture password 2026";
export const fixtureName = "Sample Student";

const user = {
  id: "e8000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: fixtureEmail,
  email_confirmed_at: "2026-11-19T00:00:00.000Z",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { full_name: fixtureName, role: "admin" },
  created_at: "2026-11-19T00:00:00.000Z",
};
export const fixtureUserId = user.id;
export const fixtureGoogleUserId = "e8000000-0000-4000-8000-000000000002";
export const fixtureGoogleIdToken = "fixture-google-provider-id-token";
const sessionId = "e8000000-0000-4000-8000-000000000003";

function session(account = user, { expired = false, refreshed = false } = {}) {
  const expires = Math.floor(Date.now() / 1000) + (expired ? -600 : 3600);
  const jwtHeader = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const jwtPayload = Buffer.from(
    JSON.stringify({
      sub: account.id,
      exp: expires,
      role: "authenticated",
      session_id: sessionId,
      refreshed,
    }),
  ).toString("base64url");
  return {
    access_token: `${jwtHeader}.${jwtPayload}.synthetic-signature`,
    refresh_token: "fixture-refresh-token",
    expires_in: 3600,
    expires_at: expires,
    token_type: "bearer",
    user: account,
  };
}

export async function seedSession(page: Page, { expired = false } = {}) {
  await page.addInitScript(
    (saved) => {
      if (sessionStorage.getItem("levup-fixture-session-seeded")) return;
      sessionStorage.setItem("levup-fixture-session-seeded", "yes");
      localStorage.setItem("sb-localhost-auth-token", JSON.stringify(saved));
    },
    session(user, { expired }),
  );
}

export async function mockFirebasePopup(page: Page, errors: string[] = []) {
  await page.route(
    (url) => url.pathname.endsWith("/firebase_auth.js"),
    (route) =>
      route.fulfill({
        contentType: "text/javascript",
        body: `
        const errors = ${JSON.stringify(errors)};
        export const inMemoryPersistence = {}, browserPopupRedirectResolver = {};
        export const initializeAuth = () => ({});
        export class GoogleAuthProvider {
          setCustomParameters() {}
          static credentialFromResult(result) { return result.credential; }
        }
        export async function signInWithPopup() {
          const code = errors.shift();
          if (code) throw Object.assign(new Error('Firebase fixture'), { code });
          return { credential: { idToken: '${fixtureGoogleIdToken}', accessToken: 'fixture-google-oauth-access' } };
        }
        export async function signOut() {}
      `,
      }),
  );
}

export async function mockAuth(
  page: Page,
  options: {
    delayUser?: Promise<void>;
    revokeUser?: boolean;
    failSignOut?: boolean;
    duplicate?: boolean;
    delayPassword?: Promise<void>;
    unconfirmedPassword?: boolean;
    google?: "new" | "returning" | "reject";
    strictPkce?: boolean;
  } = {},
) {
  let currentUser = user;
  const calls: Array<{
    method: string;
    endpoint: string;
    payload: Record<string, unknown> | null;
    redirectTo: string | null;
    grantType: string | null;
  }> = [];
  await page.route("**/__auth-fixture/auth/v1/**", async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const endpoint = url.pathname.replace(/^.*\/auth\/v1\//, "");
    const method = request.method();
    const payload = request.postData() ? (request.postDataJSON() as Record<string, unknown>) : null;
    calls.push({
      method,
      endpoint,
      payload,
      redirectTo: url.searchParams.get("redirect_to"),
      grantType: url.searchParams.get("grant_type"),
    });
    const send = (json: unknown, status = 200) =>
      route.fulfill({ status, json, headers: { "x-supabase-api-version": "2024-01-01" } });

    if (endpoint === "user" && method === "GET") {
      await options.delayUser;
      if (options.revokeUser) return send({ code: "bad_jwt", msg: "Invalid token" }, 401);
      return send(currentUser);
    }
    if (endpoint === "user" && method === "PUT") return send(user);
    if (endpoint === "settings") return send({ external: { google: true } });
    if (endpoint === "token" && url.searchParams.get("grant_type") === "password") {
      await options.delayPassword;
      if (payload?.email !== fixtureEmail || payload?.password !== fixturePassword) {
        return send({ code: "invalid_credentials", msg: "Provider detail hidden by the UI." }, 400);
      }
      if (options.unconfirmedPassword)
        return send({ code: "email_not_confirmed", msg: "Email not confirmed" }, 400);
      return send(session());
    }
    if (endpoint === "token" && url.searchParams.get("grant_type") === "id_token") {
      if (options.google === "reject" || payload?.id_token !== fixtureGoogleIdToken)
        return send(
          {
            error: "invalid request",
            error_description: "Unacceptable audience in id_token: [fixture-audience]",
          },
          400,
        );
      currentUser = {
        ...user,
        id: options.google === "new" ? fixtureGoogleUserId : user.id,
        email: options.google === "new" ? "new-google@example.invalid" : user.email,
        app_metadata: {
          provider: "google",
          providers: options.google === "new" ? ["google"] : ["email", "google"],
        },
      };
      return send(session(currentUser));
    }
    if (endpoint === "token" && url.searchParams.get("grant_type") === "refresh_token") {
      if (payload?.refresh_token !== "fixture-refresh-token")
        return send({ code: "refresh_token_not_found", msg: "Refresh rejected" }, 400);
      return send(session(currentUser, { refreshed: true }));
    }
    if (endpoint === "token" && url.searchParams.get("grant_type") === "pkce") {
      if (
        !payload?.code_verifier ||
        !["verify-email-fixture", "recover-password-fixture"].includes(String(payload.auth_code))
      ) {
        return send({ code: "otp_expired", msg: "Invalid or expired" }, 400);
      }
      if (options.strictPkce) {
        const challenge = createHash("sha256")
          .update(String(payload.code_verifier))
          .digest("base64url");
        const requested = calls.find(({ endpoint }) => endpoint === "signup");
        if (requested?.payload?.code_challenge !== challenge)
          return send({ code: "bad_code_verifier", msg: "Wrong flow verifier" }, 400);
      }
      return send(session());
    }
    if (endpoint === "signup") {
      if (options.duplicate) return send({ code: "user_already_exists", msg: "User exists" }, 422);
      return send({ ...user, email_confirmed_at: null });
    }
    if (endpoint === "recover" || endpoint === "resend") return send({});
    if (endpoint === "logout") {
      if (options.failSignOut)
        return send({ code: "unexpected_failure", msg: "Logout failed" }, 400);
      return route.fulfill({ status: 204 });
    }
    return send({ code: "unexpected_fixture_request", msg: "Unexpected test endpoint" }, 400);
  });
  return calls;
}
