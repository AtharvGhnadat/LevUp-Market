# Resources and Support

The November 24, 2026 implementation extends the Vite storefront, Supabase customer workspace, and notification worker. The public hub follows the approved layout in the shared storefront shell. Existing guide, documentation, FAQ, contact, and dashboard support URLs remain usable.

## Routes

| Route                                                         | Access and purpose                                                                                          |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `/resources`                                                  | Public hub, published highlights, discipline navigation, and ranked search                                  |
| `/resources/guides` and `/resources/guides/:slug`             | Public guide library and article                                                                            |
| `/resources/docs` and `/resources/docs/projects/:slug`        | Public documentation summaries and articles. The files section checks eligibility after sign-in             |
| `/resources/help` and `/resources/help/articles/:slug`        | Public buyer help library, topic filters, and article                                                       |
| `/resources/support`                                          | Public support entry with sign-in and order support routing                                                 |
| `/account/support/tickets` and `/account/support/tickets/:id` | Signed-in customer ticket intake, history, conversation, and attachments                                    |
| `/admin/resources`                                            | Resource creation, edits, publish and unpublish controls, and PDF upload for existing active administrators |
| `/admin/support`                                              | Active administrators can assign and manage tickets. Active support staff can work on assigned tickets      |

## Data and permissions

- `knowledge_entries` holds plain-text guides, documentation descriptions, and help articles. A generated, weighted search vector and a partial GIN index support published search. `search_knowledge` bounds queries to 120 characters, validates the filters, and returns 12 entries plus a row to detect the next page. The tab caches highlighted summaries for 30 seconds and clears the cache after an editorial save. Article, entitlement, ticket, and attachment reads bypass that cache.
- `knowledge_files` links private PDF objects to documentation. A file with a catalog project ID requires an active entitlement for the same object path, a qualifying paid order owned by the caller, and an order item for that project. Refunded and cancelled orders fail the check. For files intended for any signed-in customer, authorized editors can omit the project ID. All article text, including descriptions of restricted files, is public when published.
- The migration extends `customer_tickets` and `customer_support_replies` in place, preserving prior data. A customer can attach an owned order, read their own tickets, and reply to open conversations. Support staff membership lives in a separate allowlist. Staff can update status on an assigned ticket, and only active administrators can change the assignment. The database sets each message's author and role.
- Both buckets are private, with file metadata filtered by RLS. The `resource-files` Edge Function verifies the JWT through Supabase Auth and checks authorization under the caller's role before using the server-only Storage client. Signed downloads expire after 60 seconds. Uploads accept PDF for documentation and PDF, PNG, or JPEG for support, up to 5 MiB each and 10 per ticket. They check extensions, declared MIME type, and file headers. Treat uploaded files as untrusted input. The function removes the uploaded object when metadata registration fails.
- PostgreSQL rate windows cover resource search, ticket creation, messages, and authorized file operations. Anonymous search has a shared project ceiling, so apply per-IP throttling at the public gateway before a high-traffic rollout. Rate windows keep one row per operation and caller. Privileged content changes, assignment and status updates, staff replies, and documentation uploads record identifiers and action metadata in the existing audit table.
- Staff replies and status changes create in-app notifications. The existing Firebase worker handles optional device delivery according to customer preferences. [Notification operations](FIREBASE_PUSH.md)

The Project Guides and Documentation libraries also support structured topics. The public workspace uses topic filters and separate article views, and the editorial workspace saves a topic for the relevant content type. Migrations `20261129000002_project_guides_topics.sql` and `20261129000003_documentation_topics.sql` add topic fields, update search and editorial RPCs, and seed published content.

## Staging setup and acceptance

1. Review and apply `20261124123749_resources_support.sql` after the existing workspace and notification migrations. The migration seeds 11 editorial entries. Apply the Project Guides and Documentation topic migrations in order after the Product Details migration (`20261129000001`). The matching local preview supports public resources on a localhost development server when the schema is unavailable.
2. Deploy `resource-files` against the same Supabase project with gateway JWT verification enabled. Set `LEVUP_RESOURCE_ORIGINS` to the comma-separated exact storefront origins, including the staging URL. The function prefers the default keys from Supabase's server-provided key dictionaries and supports the legacy environment variables. Keep the secret key in the function environment. [Supabase function authentication](https://supabase.com/docs/guides/functions/auth) · [Supabase function environment variables](https://supabase.com/docs/guides/functions/secrets)
3. Provision staff in `support_staff` through a trusted database operation. Existing active `admin_users` can manage content and assignments without a second account system. To fulfill a restricted document, the trusted order workflow must write the generated `knowledge_files.object_path` to an active `deliverable_entitlements` row for the qualifying purchase. Record the real file name, type, and size in that entitlement.
4. Use distinct staging identities for a buyer, a customer without purchase, an assigned staff member, an unassigned one, and an administrator. Check published and draft visibility, ticket isolation, upload validation, revocation after refund, expiry of signed links, and notification preferences. Confirm the gateway rejects cross-origin requests and throttles abusive traffic.
5. Monitor rate-window volume, errors in the file function, and Storage quota. Include orphaned objects in routine cleanup, such as after interrupted uploads or account retention work. Existing release and payment approval gates apply.

The repository tests run the migrations and RLS checks in PGlite, exercise file admission validation, and cover responsive public and sign-in routing in Chromium. Hosted Storage, Edge Function gateway settings, and real Firebase delivery require staging verification.

On 2026-11-24, the localhost storefront returned search results and opened a guide against the configured Supabase project. The same project returned `404 NOT_FOUND` for the `resource-files` preflight. The local Edge test verified token handling, denied file access, and a 60-second signed URL with a fixture service.

## Troubleshoot a failed SQL Editor attempt

PostgreSQL error `42804` for `knowledge_files_project_id_fkey` means the SQL used a UUID foreign key against the catalog's text primary key. Use the checked-in migration, where `knowledge_files.project_id` is `text`. Check the target's migration history and existing objects before retrying an earlier manual attempt.
