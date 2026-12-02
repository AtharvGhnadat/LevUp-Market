# Google sign-in for LevUp Projects

Sign In and Create Account use the same Google button. Firebase Auth opens the popup and returns a Google OAuth provider credential. The app sends the Google ID token and its accompanying OAuth access token, when present, to Supabase `signInWithIdToken({ provider: "google", ... })`. Supabase validates the Google credential and issues its own session. The app verifies that session against Supabase Auth and opens the requested route only after it receives the confirmed customer identity. Firebase Auth uses in-memory persistence and the app attempts to clear it after every completed popup exchange.

Both sign-in methods use the same Supabase user UUID for profiles and customer records. Supabase owns verified identity linking and the app uses no email-based account merge. The Supabase Firebase Third-Party Auth feature supplies Firebase-issued JWTs directly to data services and serves a different session model. The storefront uses Supabase Auth's supported Google endpoint and UUID-based ownership policies. [Firebase Google authentication](https://firebase.google.com/docs/auth/web/google-signin) · [Supabase Google provider](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [Supabase identity linking](https://supabase.com/docs/guides/auth/identities)

## Configure a deployment

1. Confirm the actual deployed and staging hostnames. In the Firebase project `levup-market`, open Authentication → Sign-in method → Google. Enable the provider and select a project support email. In Authentication → Settings → Authorized domains, add the active hosts that serve the application.
2. Open the Firebase Google provider's Web SDK configuration and identify its **Web client ID**. In Supabase → Authentication → Sign In / Providers → Google, enable Google and include that Firebase ID in **Client IDs**. For an existing Google OAuth redirect flow, keep its primary client ID first and retain the paired secret. Enter any required primary client secret directly in the provider dashboard.
3. Set `VITE_FIREBASE_API_KEY` to the Firebase web app's public API key in the frontend build environment. The Supabase URL and publishable key are also required. Rebuild after changing Vite environment variables.
4. From the deployed origin, open a protected route while signed out, continue with Google and choose a test account. Confirm the return to that route, reload the account page and sign out. Also test cancellation and the Create Account entry point. Existing email/password users should verify access to their original profile and orders.
5. Have a Google Cloud IAM operator confirm that the previously exposed Firebase Admin key ID is absent from the service account's user-managed keys and review its audit history. The browser uses public Firebase web configuration. The messaging worker uses server-only Application Default Credentials. [Google Cloud IAM key management](https://docs.cloud.google.com/iam/docs/keys-create-delete) · [Firebase push runbook](../08-operations/FIREBASE_PUSH.md)

## Verify the provider before testing the popup

Open the configured project's public auth settings using the Supabase publishable key. The response at `/auth/v1/settings` must include `external.google: true`. The app disables the Google button when the project explicitly reports the provider as disabled. A successful Firebase popup still needs the Google ID token audience to match the Supabase Google configuration.

On 27 November 2026, the configured Supabase project returned HTTP 200 with Google enabled. The configured Firebase project's public authorized domains were `localhost`, `levup-market.firebaseapp.com`, and `levup-market.web.app`. Both production hosts documented in the deployment architecture, `levupprojects.com` and `levup-market.vercel.app`, were absent. The former did not resolve and the latter returned HTTP 404 during this check. On the local preview, a clean browser reached Google's real account chooser from `localhost` and closing it produced the cancellation message. From `127.0.0.1`, it reached the Firebase handler and the app reported the domain restriction before the chooser. [Deployment architecture](../01-architecture/DEPLOYMENT_ARCHITECTURE.md)

The live check ended before account selection. It leaves the hosted OAuth audience match, post-selection exchange, signup provisioning, access to existing purchases, email delivery, and Firebase Admin key revocation pending. The Playwright Firebase and Supabase fixtures exercise the application handoff independently of those hosted checks.

## Chrome popup warnings during sign-in

Chrome can report that opener policy would block `window.closed` while Firebase checks whether the Google popup was dismissed. In the local browser check, the app and Firebase handler served no enforced opener policy. Google sent `Cross-Origin-Opener-Policy-Report-Only: same-origin`. The current setup and the suggested `same-origin-allow-popups` response header both produced the warning. Closing the live Google chooser yielded the expected cancellation message with both configurations. [HTML Standard for opener policies](https://html.spec.whatwg.org/multipage/browsers.html#the-cross-origin-opener-policy-header)

To hide only these messages during local debugging, enter `-/Cross-Origin-Opener-Policy.*window\.close(d)?\b/` in the Chrome DevTools Console filter box. When a deployment serves an enforced `Cross-Origin-Opener-Policy: same-origin` and the popup fails, review `same-origin-allow-popups` on the opener's HTTP response. [Chrome DevTools filter syntax](https://github.com/ChromeDevTools/devtools-frontend/blob/main/front_end/core/text_utils/TextUtils.ts#L9-L12)

## Diagnose a failed token exchange

If `POST /auth/v1/token?grant_type=id_token` returns HTTP 400, inspect the token request's **Response** tab. The POST means that the Firebase popup returned a credential and the app reached the Supabase exchange.

| Supabase response                   | Check                                                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Unacceptable audience in id_token` | Append the Firebase Google Web client ID to the Supabase Google provider's comma-separated **Client IDs**, if absent. |
| A missing or mismatched nonce       | Check how the Google credential was issued and how the matching nonce is supplied to Supabase.                        |
| `Bad ID token` or another rejection | Check the corresponding request in Supabase Auth logs for the verifier error.                                         |

The configured `levup-market` Firebase popup advertised this public Google Web client ID. The observed Supabase primary client ID differs. Supabase can accept additional IDs, so check the accepted list in the [Supabase Google provider settings](https://supabase.com/dashboard/project/mgeygvcilbcfjkoehppm/auth/providers?provider=Google).

```text
543755432256-8hve7kdrrdknlk9qobe21ps76rt31n1s.apps.googleusercontent.com
```

In development, the console warning includes the exchange status and a fixed reason on the same line. If an open preview already logged `Multiple GoTrueClient instances`, reload it once to discard clients created by earlier Vite module versions. When requesting support, share that diagnostic line or the sanitized response error code and message. Keep the request payload and credentials private.
