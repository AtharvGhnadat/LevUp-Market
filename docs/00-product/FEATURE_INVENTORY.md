# Feature Inventory — LevUp Projects

**Document Status:** Updated for `checkpoint/v0.5.0-dev.3`  
**Last Updated:** 2026-11-29

---

## 1. Public Marketplace Storefront & Product Details

| Feature ID    | Feature Name                                        | Status                               | Component / Location                                                             | Evidence / Verification                                      |
| ------------- | --------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `FEAT-MKT-01` | Brand Header & Global Navigation                    | ✅ Implemented & Verified            | `src/components/layout/SiteHeader.tsx`                                           | Responsive sticky bar (`320`–`1920px`, Mineral backdrop)     |
| `FEAT-MKT-02` | Desktop & Mobile Navigation Drawers                 | ✅ Implemented & Verified            | `src/components/layout/MobileMenu.tsx`, `NavDropdown.tsx`                        | Drawer focus trap, category links, Escape restoration        |
| `FEAT-MKT-03` | Storefront Hero & Value Proposition                 | ✅ Implemented & Verified            | `src/sections/home/HeroSection.tsx`                                              | Sketch/workbench hero media, primary CTAs, crisp viewport    |
| `FEAT-MKT-04` | Engineering Domains Category Grid                   | ✅ Implemented & Verified            | `src/sections/home/CategoryGrid.tsx`                                             | 6 category tiles linking directly into filtered catalog      |
| `FEAT-MKT-05` | Featured Projects Showcase                          | ✅ Implemented & Verified            | `src/sections/home/FeaturedProjects.tsx`                                         | DB-backed project showcase cards                             |
| `FEAT-MKT-06` | Custom Build Banner & Process Strip                 | ✅ Implemented & Verified            | `src/sections/home/CustomProjectBanner.tsx`, `HowItWorks.tsx`                    | Shared footer conversion block & workflow process            |
| `FEAT-MKT-07` | Catalog Multi-Dimensional Filtering                 | ✅ Implemented & Verified            | `src/catalog/catalog-state.ts`, `CatalogFilterPanel.tsx`                         | Category, difficulty, delivery, price, query URL sync        |
| `FEAT-MKT-08` | Catalog Sorting & View Toggle                       | ✅ Implemented & Verified            | `src/pages/ProjectsPage.tsx`                                                     | Independently scrolling desktop list, mobile drawer & return |
| `FEAT-MKT-09` | Catalog Search & Modal Dialogue                     | ✅ Implemented & Verified            | `src/components/layout/HeaderSearch.tsx`, `SearchDialog.tsx`                     | Live query modal (`Ctrl+K`), keyboard results                |
| `FEAT-MKT-10` | Project Detail Gallery & Fullscreen Zoom            | ✅ Implemented & Verified            | `src/components/project-detail/ProjectGallery.tsx`                               | Vertical/horizontal rail, hover, arrow/swipe, `1.75x` zoom   |
| `FEAT-MKT-11` | DB-Backed Package Architecture (Pro/Elite/Ultimate) | ✅ Implemented & Verified            | `ProductPurchaseCard.tsx`, `DesktopPurchaseDock.tsx`, migration `20261129000001` | Separate delivery methods, stock states, comparison matrix   |
| `FEAT-MKT-12` | Protected Deliverable File Authorization            | ✅ Implemented & Verified (Local DB) | `supabase/functions/project-files/index.ts`                                      | RLS + Edge Function signed URLs for entitled buyers          |
| `FEAT-MKT-13` | Sticky Section Navigation & Info Flow               | ✅ Implemented & Verified            | `SectionStickyNav.tsx`, `ProjectDetailsSections.tsx`                             | Scroll-spy underline, `#hash` history, progressive specs     |
| `FEAT-MKT-14` | Shopping Cart & Test Catalog Receipt                | ⚠️ Verified Dev / Gated Production   | `src/state/cart.tsx`, `src/pages/CartPage.tsx`                                   | Persists edition + delivery snapshot; local test order mode  |
| `FEAT-MKT-15` | Policy Placeholder & Route Fallbacks                | ⚠️ Explicit Placeholder Notices      | `src/pages/PlannedRoutePage.tsx`                                                 | Legal policy pages await approved Terms, Privacy & Refunds   |
| `FEAT-MKT-16` | Server-Side Selection Price Validation              | ✅ Implemented & Verified            | `src/server/cashfree.ts`, `validate_project_selection` RPC                       | Tamper rejection & idempotency tests in `cashfree.test.ts`   |
| `FEAT-MKT-17` | Cashfree Hosted Checkout Activation                 | 🔒 Gated Disabled Pending Rotation   | `src/server/cashfree.ts`, `src/pages/CheckoutPage.tsx`                           | `CASHFREE_PAYMENTS_ENABLED=false`; credential rotation open  |
| `FEAT-MKT-18` | 4-Step Custom Project Brief & Quote Intake          | ✅ Implemented (Workspace Backed)    | `src/pages/CustomProjectPage.tsx`                                                | Verified DB submission for authenticated buyers + PDF export |

---

## 2. Resources & Support Knowledge Hub

| Feature ID    | Feature Name                          | Status                    | Location / Target                              | Description                                           |
| ------------- | ------------------------------------- | ------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| `FEAT-RES-01` | Resources Hub, Guides, Docs & FAQs    | ✅ Implemented & Verified | `src/pages/resources/ResourceHub.tsx`          | 3 initial published reads, live debounced suggestions |
| `FEAT-RES-02` | Customer Order-Linked Support Tickets | ✅ Implemented & Verified | `ContactSupport.tsx`, `TicketConversation.tsx` | RLS ticket ownership, attachments, staff replies      |

---

## 3. Customer Authentication & Workspace

| Feature ID    | Feature Name                                       | Status                               | Location / Target                                       | Description                                              |
| ------------- | -------------------------------------------------- | ------------------------------------ | ------------------------------------------------------- | -------------------------------------------------------- |
| `FEAT-DSH-01` | Customer Auth (Email, Google & Recovery)           | ✅ Implemented & Verified (Fixture)  | `src/pages/AuthCredentialsPage.tsx`, `AuthProvider.tsx` | Email signup, PKCE recovery, Google token exchange       |
| `FEAT-DSH-02` | Customer Overview & Order History                  | ✅ Implemented & Verified            | `src/pages/CustomerWork.tsx`                            | Protected routes for purchases, deliverables, briefs     |
| `FEAT-DSH-03` | Authenticated Project File Downloads               | ✅ Implemented & Verified (Local DB) | `project-files` & `resource-files`                      | Signed short-lived storage downloads after entitlement   |
| `FEAT-DSH-04` | Profile, Academic, Address & Notification Settings | ✅ Implemented & Verified            | `src/pages/AccountPage.tsx`                             | RLS-scoped profile, Indian addresses & push preferences  |
| `FEAT-DSH-05` | Live Shipment Tracking (AWB)                       | ❌ Planned                           | Target: future courier integration                      | Delivery estimates active; live carrier webhooks unbuilt |

---

## 4. Admin Portal (Planned `v0.6.0` Milestone)

| Feature ID    | Feature Name                         | Status           | Location / Target         | Description                                       |
| ------------- | ------------------------------------ | ---------------- | ------------------------- | ------------------------------------------------- |
| `FEAT-ADM-01` | Staff Allowlist & MFA Login          | ❌ Unimplemented | Target: `/admin-login`    | Database `is_admin()` active; web portal deferred |
| `FEAT-ADM-02` | Catalog & Package Pricing Management | ❌ Unimplemented | Target: `/admin/catalog`  | Planned `v0.6.0` admin dashboard                  |
| `FEAT-ADM-03` | Custom Request & Quote Builder       | ❌ Unimplemented | Target: `/admin/quotes`   | Planned `v0.6.0` admin dashboard                  |
| `FEAT-ADM-04` | Order Production & QA Sign-off       | ❌ Unimplemented | Target: `/admin/orders`   | Planned `v0.6.0` admin dashboard                  |
| `FEAT-ADM-05` | Cashfree Payment & Refund Reconciler | ❌ Unimplemented | Target: `/admin/payments` | Planned `v0.6.0` admin dashboard                  |
