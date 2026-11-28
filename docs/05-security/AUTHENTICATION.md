# Customer authentication architecture

19 November 2026 (IST) · Vite SPA · Supabase Auth

## Active customer flow

| Route              | Behavior                                                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/login`           | Password sign-in through Supabase and return to an allowed internal destination.                                                                                                           |
| `/signup`          | Registration with name, email and password. The inbox state handles accepted and duplicate requests with neutral copy.                                                                     |
| `/register`        | Compatibility redirect to `/signup`.                                                                                                                                                       |
| `/auth/callback`   | Exchanges the email confirmation code and its optional `sb_flow_id` through the Supabase SDK, verifies the user and strips callback parameters.                                            |
| `/forgot-password` | Requests a Supabase recovery email with a neutral confirmation.                                                                                                                            |
| `/reset-password`  | Accepts a valid PKCE recovery exchange and its `PASSWORD_RECOVERY` event. Updates credentials through Supabase, then signs out the recovery session before returning to Sign In.           |
| `/account`         | Requires a verified, non-anonymous customer identity and opens the settings index. Personal profile, academic details, security, addresses and preferences have separate protected routes. |

One app provider subscribes to SDK session events. Its startup status reserves the account area until the session is established. A sign-in or confirmation and the provider share one in-flight Supabase user check for the issued token. Token changes are verified independently. Stale verification results cannot restore the UI after session changes. The SDK owns browser persistence, refresh, and cross-tab session events. Local sign-out removes the browser session and requests provider revocation. If revocation fails after the SDK clears the browser session, the UI reports the distinction.

The application validates its return destination against available internal routes. Signup stores that validated relative path for up to one hour to carry it across the confirmation tab. Successful sign-in, confirmation, recovery, and sign-out use the app's history router. The browser cart and remembered email preference are independent of the authenticated session. Recovery opens password controls after a verified `PASSWORD_RECOVERY` event and binds the page to the Supabase session ID so token refresh can continue the same flow. A successful password update revokes sessions through Supabase before returning to Sign In.

## Audit measurements and regression checks

On 27 November 2026, the configured Supabase project returned HTTP 200 with Google and email enabled, signup allowed, and email autoconfirm off. The deployed mail templates, delivery, and dashboard-only redirect settings require a hosted check with an authorized test account. [Google setup and live smoke test](GOOGLE_SIGN_IN.md)

The local benchmark used seven fresh Chromium contexts per run, Vite, and intercepted Auth and profile responses. It measured submit click to the rendered personal-profile fields. The baseline median was 1,085 ms. The first retest was 627 ms and the final benchmark was 1,011 ms. The first profile request started at a median of 790 ms before and 605 ms on the final benchmark. Every sample moved from one document navigation, two `/user` requests, and two profile requests to zero document navigations, one `/user` request, and one profile request. Local elapsed times varied across runs.

For a staging trace, collect `performance.getEntriesByType("measure")` and filter entries whose names start with `levup.auth.`. The stages cover client construction, session restore, password and signup responses, Firebase popup and Supabase exchange, PKCE exchange, user verification, profile retrieval, the header inbox read, and the navigation frame. The popup duration includes time spent selecting an account. The navigation frame measures the first frame after the route changes. The profile measurement and browser benchmark capture later rendering and data work. Timing entries contain stage names and durations.

The Playwright tests use local credentials and provider fixtures. `e2e/auth.spec.ts` covers credential validation, registration, email confirmation, password recovery, protected routes, and sign-out. `e2e/auth-lifecycle.spec.ts` covers Google handoff, provider rejection, cancellation, private profile ownership, the per-flow PKCE verifier, expired-token refresh, overlapping submissions, and multi-tab sign-out. PostgreSQL integration tests check owner and staff access independently of these browser fixtures.

The focused unit and PostgreSQL run passed 49 tests. The authentication and workspace browser run passed 28 cases and the remaining three passed an isolated retry with a longer assertion window. TypeScript, ESLint, and the production build completed successfully. The broader runs encountered worker and startup timeouts, failures in the catalog, navigation, and working-copy Resources tests, and a custom-project draft test whose fixed fixture date is past its seven-day lifetime.

### Implementation files

| Area                           | Files                                                                                                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session state and verification | `src/auth/AuthProvider.tsx`, `auth-navigation.ts`, `verify-session.ts`, `auth-timing.ts`, `src/lib/supabase.ts`, `request-deadline.ts`                                                                            |
| Credentials and callbacks      | `src/auth/google-sign-in.ts`, `use-auth-form.ts`, `use-auth-link.ts`, `src/pages/AuthCredentialsPage.tsx`, `AuthRecoveryPage.tsx`                                                                                 |
| Routing and customer data      | `src/App.tsx`, `src/lib/routes.ts`, `src/resources/navigation.ts`, `src/components/workspace/CustomerWorkspaceLayout.tsx`, `src/workspace/repository.ts`, `use-unread-replies.ts`, `src/notifications/browser.ts` |
| Automated checks               | `src/auth/AuthProvider.test.tsx`, `google-sign-in.test.ts`, `src/lib/request-deadline.test.ts`, `e2e/auth-fixture.ts`, `auth.spec.ts`, `auth-lifecycle.spec.ts`, `playwright.config.ts`                           |
| Configuration and operations   | `.env.example`, `docs/05-security/AUTHENTICATION.md`, `GOOGLE_SIGN_IN.md`                                                                                                                                         |

## Authorization and exposure

The browser works with a publishable or legacy `anon` Supabase key. The Vite configuration rejects other key formats in the expected public key variables. Private Supabase and payment credentials belong in server-only settings.

An account route guard controls UI access. The provider's verified identity and database policies establish the applicable data boundary. The provider supplies identity email and verification. Customer screens use the browser SDK and owner-scoped PostgREST reads and writes. The existing signup trigger provisions one profile per identity. Public signup sends `full_name` as display metadata only. It does not create admin assignments or consume metadata as an authorization signal. The existing SQL uses a separate `admin_users` allowlist and RLS for protected data. The Next.js cookie-based server session and administrative MFA flow remain planned architecture.

| Data or check                  | Source of truth                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| Customer identity and sessions | Supabase Auth `auth.users.id` and its issued, refreshed, and revoked sessions        |
| Customer profile               | `profiles.id`, a primary key referencing `auth.users.id`                             |
| Orders and line items          | `orders.user_id` and the owning order for `order_items`                              |
| Purchased project files        | Active `deliverable_entitlements` for the Supabase customer UUID                     |
| Custom development briefs      | `customer_requests.user_id` and the associated reference storage policies            |
| Support tickets and replies    | `customer_tickets.user_id`, conversation RLS, and explicit staff permissions         |
| Authorization                  | PostgreSQL RLS and SQL grants tied to `auth.uid()` and the staff or admin allowlists |

### Private workspace data

Migration `20261119150227_customer_workspace.sql` extends the existing profile and introduces addresses, engineering requests, tickets, staff replies and per-customer read receipts. PostgreSQL RLS evaluates the authenticated subject. Column-level grants restrict editable profile fields, keep review status staff-controlled and reserve staff reply creation for trusted services. A composite foreign key enforces ownership of the default delivery address. The settings forms persist changes after backend confirmation. Email and verification are read from the Auth API.

The header uses only name fields and whether an owned reply is unread. A customer can ask for account deletion through Support. The request enters staff review, preserving orders and audit records. Sign-out of other sessions uses the provider's supported scope. Password changes require a verified recovery flow. On a new identity the provider rechecks the session before rendering private pages. [Verification record](../07-testing/CUSTOMER_WORKSPACE_REBUILD.md)

## Environment and deploy setup

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the browser build. `VITE_SUPABASE_ANON_KEY` is the compatibility option. Loopback HTTP is permitted for isolated local development. Hosted Auth endpoints use HTTPS.
2. Verify that Email is enabled, public signup is allowed and confirmation is required in Supabase Auth. The public settings endpoint returned HTTP 200 and confirmed those three settings for the workspace-configured project on 19 November. This read-only check did not exercise mail delivery.
3. Set Supabase Site URL to the actual HTTPS deployment and allow the exact `/auth/callback` and `/reset-password` paths for each deployed origin. Allow `http://localhost:8443/auth/callback` and `http://localhost:8443/reset-password` on the development project if that is the current local URL. Include the application base path for subdirectory deployments. Ensure both callback URLs serve the SPA shell on direct requests. [Supabase redirect URL guidance](https://supabase.com/docs/guides/auth/redirect-urls)
4. Verify the sender and SMTP configuration, published confirmation and recovery templates and same-browser delivery in a staging inbox. PKCE codes require the browser where the request started. A newly requested link can supersede the earlier verifier. Hosted allowlists, SMTP, deployment rewrites and a real inbox round trip were outside the checked public settings. [Supabase PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
5. Match the provider's configured password policy to the product requirement, check provider rate limits and use an isolated account to verify signup, confirmation, reset, sign-out and revocation before release. Repeat the two-customer authorization checks using dedicated hosted test accounts before launch. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)

The Vite app currently serves placeholder Terms and Privacy pages. Publish the approved policy pages if signup requires explicit agreement. This feature introduces no new admin, checkout or payment capability.
