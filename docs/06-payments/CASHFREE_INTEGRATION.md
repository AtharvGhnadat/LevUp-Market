# Cashfree Payment Gateway Integration ? LevUp Projects

## Architecture

- The storefront uses the Cashfree hosted Web Checkout SDK. Raw card, UPI or banking credentials stay on Cashfree.
- Supabase Auth identifies the customer before order creation. Firebase keeps its existing notification and sign-in responsibilities.
- Cart and checkout request a server quote. The database reuses published edition pricing, allowed delivery selections and kit costs. It adds approved commerce settings and produces the authoritative paise totals. Order creation checks the reviewed quote before storing the immutable pricing and seller details.
- The commerce Edge Function serves `quote`, `start`, `status`, `resume`, `receipt`, `webhook` and `reconcile` below its function URL. Authenticated actions verify the bearer token with Supabase Auth and then check order ownership server-side.
- Each Cashfree attempt has a durable order reference and UUID idempotency key. A second checkout for the same pending cart opens the existing order. A new Cashfree reference is allowed only after a verified terminal provider state and a fresh price and availability check.
- Payment status uses Cashfree server APIs. The webhook checks the raw-body timestamp and HMAC before reading metadata. Payment settlement, purchase status, receipt metadata, hardware fulfillment and digital access are updated in one transaction. The result page and the reconciliation job can verify the same event without issuing duplicate records.
- For an owner-verified order, the status response includes the recorded payment date and whether the paid order has an active entitlement linked to an active catalog file. Confirmation uses that entitlement flag to offer project access. The existing project-file action authorizes each download independently.
- Existing order and entitlement triggers feed the Supabase notification pipeline. Browser notifications never decide if an order is paid.
- The authenticated receipt action produces an A4 PDF from the issuance snapshot and stores the original bytes in a private bucket. Receipt numbers use a database sequence. The snapshot's Cashfree mode controls the test-payment labels. Long orders repeat the item headings on each continuation page, with payment totals on the final page. Existing stored PDF bytes are served on subsequent downloads. The document is a payment receipt.

[Cashfree Hosted Web Checkout](https://www.cashfree.com/docs/payments/online/web/redirect) · [Cashfree Create Order](https://www.cashfree.com/docs/api-reference/payments/latest/orders/create-order) · [Cashfree Webhook Signatures](https://www.cashfree.com/docs/payments/online/webhooks/signature-verification) · [Supabase Edge Function configuration](https://supabase.com/docs/guides/functions/function-configuration)

## Sandbox setup

The deployment target is a verified, isolated Supabase project named `levup-projects-staging` and an HTTPS staging storefront under `levupprojects.in`. Verify both resources and the return and webhook URLs before provisioning credentials. The Vite storefront reads the gateway mode from the server when opening a session.

1. Use an isolated Supabase project and a designated HTTPS storefront. Keep push delivery disabled during automated tests.
2. Run `git lfs pull` to retrieve the receipt fonts. Apply `20261201145436_commerce_checkout.sql` to the staging project after the earlier migrations. From the repository root, deploy the function with `supabase functions deploy commerce --project-ref <staging-project-ref>`. Its entry point is `supabase/functions/commerce/index.ts`. The CLI includes the relative modules and fonts declared in `supabase/config.toml`. Its gateway JWT verification is disabled so Cashfree can call the signed webhook. Customer endpoints verify their tokens inside the function.
3. Ensure the digital test packages have active edition-specific file metadata, a private object mapping and an actual uploaded test object. A missing mapped digital file blocks order creation.
4. Have the operator populate the single row in `private.commerce_settings`. Identify the approved seller, its address or tax ID if supplied, support email, tax mode and rate, hardware shipping fee and serviceable Indian PIN prefixes. The migration seeds no commercial terms.
5. Provision the rotated sandbox App ID and Client Secret in the Edge secret manager. The CSV must be verified as belonging to the Cashfree sandbox account before provisioning. Keep secrets out of `VITE_*`, source code, test output and browser storage.
6. Set `CASHFREE_ENV=sandbox`, `CASHFREE_SANDBOX_ROTATION_CONFIRMED=true` and `CASHFREE_PAYMENTS_ENABLED=true` in the sandbox after the rotation check. Leave `CASHFREE_LIVE_APPROVED=false`.
7. Set `COMMERCE_RETURN_URL` to the designated storefront’s HTTPS `/checkout/return`. Set `COMMERCE_WEBHOOK_URL` to `https://<staging-project>.supabase.co/functions/v1/commerce/webhook`. Add the storefront origin to `SITE_ALLOWED_ORIGINS` and whitelist the domain with Cashfree. Register success, failed and user-dropped events on the webhook.
8. Schedule an authorized worker to POST to `/functions/v1/commerce/reconcile` every minute with `Authorization: Bearer <COMMERCE_RECONCILE_SECRET>`. Store the token in the worker’s secret manager. Alert on HTTP errors, repeated partial failures, or stale pending orders. The job checks up to 12 attempts per invocation and can be run more often if staging demonstrates a backlog.
9. Set the storefront’s existing `VITE_SUPABASE_URL` and public publishable key to the designated Supabase project. Use Cashfree-provided test payment details only.

### Configured commerce values

| Field                                                             | Purpose                                                                                                                                                            |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tax_mode` and `tax_bps`                                          | Explicit added, included, or not-charged tax treatment. One rate covers all lines and shipping in V1. Confirm the applicability of the rate before enabling sales. |
| `shipping_paise`                                                  | Approved order-level courier fee, separate from package hardware supplements.                                                                                      |
| `shipping_pin_prefixes`                                           | Authorized numeric serviceability prefixes. Use complete PINs where coverage is granular.                                                                          |
| `seller_name`, `seller_address`, `seller_tax_id`, `support_email` | Approved seller and contact data captured in the order document.                                                                                                   |
| `project_packages.delivery_fees_paise`                            | Approved hardware supplement for an eligible selection. Physical checkout requires this amount to be configured explicitly.                                        |

For support handling, staff can use the existing order reference and approved provider records. Authorized backend operations may call `commerce_update_shipment` with the internal order ID, `dispatched` or `delivered`, and an optional real tracking reference. Orders capture one shipping snapshot and one fulfillment record. Split shipments, purchase discounts, per-item tax rules, refund processing, and legally issued tax invoices require additional business decisions and implementation.

## Verification and go-live gates

- Rehearse digital, mixed, unavailable and changed-price carts. Confirm the page never opens Cashfree when shipping or pricing is unresolved.
- In Cashfree sandbox, verify paid, pending, failed, user-dropped and expired outcomes. Close the browser after payment, then verify that the signed webhook or reconciliation job unlocks the existing order. Retries must not create a second paid order.
- Confirm fixtures cover webhook request-body changes, duplicate callbacks, cross-account order and receipt denial, edition-scoped file access, and shipment transitions. Check the Sandbox receipt amount against the original paid snapshot.
- Review dedicated Cashfree production credentials, domain allowlists, webhook version and callback origin, migrations, receipt and file storage backups, and worker alerting. Verify buyer contact, delivery address, PIN coverage and shipping rates against the supported commercial market.
- Obtain approved policy content and operational rules for refunds, disputes and charge reversals. There is currently no automated refund mutation or Cashfree refund initiation. A paid order flagged for exceptional reconciliation requires staff review.
- Confirm merchant legal identity, tax registration, tax mode and numbering rules with the business before introducing tax invoices. The current receipt intentionally preserves the payment snapshot even after a later refund.
- Perform hosted sandbox smoke tests and obtain separate live approval before setting production mode, configuring live credentials or enabling live charges.
