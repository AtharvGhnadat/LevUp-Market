# Operating browser notifications

Customers open **Workspace → Notifications** to see their inbox, set delivery preferences and enable each browser individually. Orders, payments, custom requests, project files and support replies are generated from stored business records. A profile insert produces the welcome message. Changes to the confirmed email or password produce account security updates. The sign-in provider and payment enablement settings are independent.

## Install and verify

1. Compare the database migration history against the two notification migrations in this checkout. Apply missing migrations in order through the normal reviewed Supabase release process. If tables already exist without matching history, compare their columns, triggers, policies and grants first. Replaying the initial migration against existing tables fails.
2. Configure the frontend build with its existing Supabase public configuration, Firebase web API key and public VAPID key. Serve the built site and worker over HTTPS. Keep the full assets directory accessible under the deployment base.
3. Run the dispatcher on a trusted server with the installed production dependencies, the Firebase Cloud Messaging send permission for this project, and Application Default Credentials. Prefer an attached workload identity. For local validation, point the server process's GOOGLE_APPLICATION_CREDENTIALS at the replacement JSON outside the workspace. Revoke the earlier exposed key in IAM and review its audit history.
4. Supply NOTIFICATION_DATABASE_URL to the worker through the server secret manager. Use a dedicated database role with BYPASSRLS, USAGE on schema public, SELECT on notification_deliveries, notifications, user_push_tokens and notification_preferences, UPDATE on notification_deliveries and UPDATE(invalidated_at) on user_push_tokens. Verify the database TLS certificate against a trusted CA. Inject a private CA through NODE_EXTRA_CA_CERTS if required. Keep both server credentials outside Vite configuration.
5. Verify the identity with the validation-only command below. On the worker host schedule the second command once per minute using its scheduler, with the repository root as working directory and environment variables available to each invocation.

   ```sh
   node scripts/dispatch-notifications.mjs --validate-firebase
   node scripts/dispatch-notifications.mjs
   ```

## Events and operations

The migration enqueues the inbox entry and per-device delivery records in the originating transaction. Customers can mute push by category and retain operational inbox history. Promotions require explicit opt-in. A trusted workflow can call publish_workspace_update(kind, entity_id, source_id) for a revision, documentation change, custom milestone or announcement. Use the same durable source UUID on retries. File updates resolve the recipient from an active entitlement, custom updates from the request, and promotions use an eligible profile. Connect this RPC when publishing the corresponding business update.

Each dispatch invocation processes up to 100 due jobs. More workers can claim different jobs. Provider acceptance records an FCM message ID. Read status is a separate customer action. Transient failures retry with backoff, with eight attempts per job. Invalid registrations are disabled. A worker interruption after provider acceptance and before database commit can repeat delivery. Background alerts reuse a notification tag per inbox entry. Track overdue queued jobs, failed jobs by error code and scheduler exit status. The lock-screen payload contains a generic update and opens the protected inbox.

## Release check

Run the database tests, build the web application, then run `node scripts/test-notification-worker.mjs` to register the built worker in Chromium and check its background display request. On a staging HTTPS deployment, use a consenting test account and device. Create a support reply on that account, run the dispatcher, check foreground and background delivery, click the alert, mark it read and disable browser notifications. Verify another reply remains in the inbox without a new delivery for that device. Browser and OS settings can suppress alerts after the browser closes.
