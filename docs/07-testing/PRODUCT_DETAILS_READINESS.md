# Product Details & Storefront Readiness (`v0.5.0-dev.3`)

**Review date:** 2026-11-29  
**Checkpoint tag:** `checkpoint/v0.5.0-dev.3` (`package.json` `0.5.0-dev.3`)  
**Status:** Implemented and verified locally across TypeScript, ESLint, Prettier, PGlite PostgreSQL tests, Vitest, Vite build, and 98 Playwright Chromium tests. Hosted staging deployment, legal policies, and Cashfree credential rotation remain open before `main` promotion.

---

## 1. Delivered Scope

- **Database Schema & Seeding (`20261129000001_product_details_architecture.sql`):**
  - Added `public.delivery_methods` (`digital`, `physical_kit`, `hybrid`), `public.project_media`, `public.project_faqs`, `public.project_deliverable_files`, and `private.project_deliverable_objects`.
  - Upgraded `public.project_packages` to `Pro`, `Elite`, and `Ultimate` editions with availability flags (`is_available`, `stock_status`), separate allowed delivery methods, delivery fees JSON, and feature matrix comparison data.
  - Added PostgreSQL helper RPCs `validate_project_selection` and `authorize_project_deliverable`, plus RLS policies protecting private storage object paths from unauthenticated or unentitled callers.
  - Seeded real DB catalog listings (`esp32-smart-irrigation-controller`, `esp32-weather-monitoring-station`, `smart-greenhouse-monitoring-system`, `iot-water-level-monitoring-system`, `autonomous-line-follower-robot`) with multiple project images, FAQs, specs, and package configurations.
- **Private Storage Edge Function (`supabase/functions/project-files/index.ts`):**
  - Enforces verified customer or admin authorization through `authorize_project_deliverable` before minting short-lived signed download URLs from private bucket `project-deliverables`.
- **Storefront UI & Unslop Interaction Choreography:**
  - `ProjectGallery`: responsive vertical left thumbnail rail (`md+`), mobile horizontal rail, `4:3` `object-contain` stage, hover preview, keyboard arrow switching, touch swipe, fullscreen `1.75x` zoom modal, and single-photo adaptive layout.
  - `ProductPurchaseCard` + `BuyerAssuranceCard`: `Pro/Elite/Ultimate` radio group, separate delivery selector, live tabular INR pricing, real edition support/revision assurances, zero inner scrollbars, and sticky left hero gallery glide until the hero purchase column finishes.
  - `DesktopPurchaseDock` + `SectionStickyNav` + `ProjectDetailsSections`: deterministic section scroll-spy, translucent `.market-header` Mineral backdrop, animated left purchase dock transition after scrolling past hero CTA, progressive spec toggle (> 5 rows), unified deliverables/requirements band, FAQ accordions, and full-width related projects.

---

## 2. Responsive Layout & Viewport Evidence

Measured viewport matrices from local verification runs (`.tmp-workspace-metrics.json` baseline matrix extended with full responsive Product Details checks):

| Viewport / Mode                                             | Document Width   | Horizontal Overflow | Notes                                                         |
| ----------------------------------------------------------- | ---------------- | ------------------- | ------------------------------------------------------------- |
| `320 × 700`                                                 | `320px`          | `0px`               | Single-column stack, 3-col edition row fits without clipping  |
| `360 × 800` / `375 × 800`                                   | `360` / `375`    | `0px`               | Horizontal gallery thumbnails below stage; mobile CTA bar     |
| `390 × 844` / `430 × 932`                                   | `390` / `430`    | `0px`               | Header, drawer, search modal, and forms clean without overlap |
| `768 × 1024` (Tablet)                                       | `768px`          | `0px`               | Balanced vertical stack with desktop header disclosure        |
| `1024 × 768` / `1024 × 800`                                 | `1024px`         | `0px`               | Sticky hero gallery + stacked hero CTAs; sticky left dock     |
| `1280 × 800` / `1280 × 720`                                 | `1280px`         | `0px`               | Full gallery and purchase card visible cleanly above the fold |
| `1440 × 900` / `1920 × 1080`                                | `1440` / `1920`  | `0px`               | Balanced `6/6` hero, `4/8` sticky details dock, 3-col related |
| `200%` Desktop Zoom (`707px` / `640px` / `720px` / `853px`) | Matches viewport | `0px`               | Zero clipping across header, package card, tables, and footer |
| Short Landscape (`844 × 390` / `320 × 390`)                 | `844` / `320`    | `0px`               | Reachable interactive elements and footer without overlap     |

---

## 3. Build & Automated Verification Results (`2026-11-29`)

| Gate / Command                                                                                                                                                                | Measured Result                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx prettier --check .`                                                                                                                                                      | **Passed** across all files (0 style warnings).                                                                                                    |
| `npx tsc --noEmit`                                                                                                                                                            | **Passed** (0 errors).                                                                                                                             |
| `npx eslint src/ e2e/`                                                                                                                                                        | **Passed** with `0` errors (`27` pre-existing warnings in unmodified legacy docs/pages outside Product Details).                                   |
| `npm run build`                                                                                                                                                               | **Passed** (`11.04s`): entry `299.13 kB` (`87.91 kB` gzip), `ProjectDetailPage` chunk `65.78 kB` (`16.10 kB` gzip).                                |
| `npx vitest run` (full 25 files, 149 tests)                                                                                                                                   | `24/25` files passed (`148/149` tests). Remaining `1` pre-existing failure is `custom-project-state.test.ts:167` (expired `2026-11-18` TTL).       |
| Focused Product Details & Core Vitest (`11` files)                                                                                                                            | **Passed** (`76/76` tests, including PGlite RLS & migration suite `project-details-db.test.ts`, `ProjectDetailPage.test.tsx`, `cashfree`, `cart`). |
| `npx playwright test e2e/project-detail.spec.ts e2e/catalog.spec.ts e2e/checkout.spec.ts`                                                                                     | **Passed** (`17/17` Chromium tests).                                                                                                               |
| `npx playwright test e2e/navigation.spec.ts --workers=1`                                                                                                                      | **Passed** (`12/12` Chromium tests).                                                                                                               |
| `npx playwright test e2e/auth.spec.ts --workers=1`                                                                                                                            | **Passed** (`13/13` Chromium tests).                                                                                                               |
| `LEVUP_LOCAL_CATALOG=true npx playwright test e2e/local-catalog-checkout.spec.ts`                                                                                             | **Passed** (`1/1` Chromium test).                                                                                                                  |
| `npx playwright test e2e/auth-lifecycle.spec.ts e2e/custom-project.spec.ts e2e/order-support.spec.ts e2e/resources.spec.ts e2e/workspace.spec.ts --workers=1 --timeout=60000` | **Passed** (`55/55` Chromium tests; combined E2E total `98/98` passing across all 11 spec files).                                                  |

---

## 4. Open Release Gates Before `main` Promotion

1. **Cashfree Credential Rotation & Live Activation:** `CASHFREE_PAYMENTS_ENABLED` stays `false` until rotated sandbox/production credentials are verified.
2. **Legal Policy Pages:** Publish approved Terms of Service, Privacy Policy, Shipping Policy, and Refund Policy copy before public checkout launch.
3. **Hosted Staging Parity:** Apply `20261124123749` through `20261129000001` migrations and deploy `project-files` + `resource-files` Edge Functions against staging Supabase before full release sign-off.
4. **Pre-existing Custom Project Draft Fixture:** Replace fixed `2026-11-18` saved timestamp in `src/custom-project/custom-project-state.test.ts` with a relative clock fixture in its owning cleanup change.
