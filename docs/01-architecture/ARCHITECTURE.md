# LevUp Projects — Architecture Overview

**Status:** Baseline + v0.5.0-dev.3 active architecture documented  
**Revision:** 1.4.0

**Last updated:** 2026-11-29

**ADR reference:** [ADR-0001](adr/ADR-0001-architecture-baseline.md)

---

## Current State (Vite SPA — Active)

```
Browser
  └── Vite 8 + React 19 SPA
        ├── Custom path-switch router (window.location.pathname)
        ├── Tailwind CSS v4 design system (Mineral / Alloy / Volt)
        ├── Database-backed catalog, Product Details & Resources repositories (with dev local fallback)
        ├── localStorage cart preserving package + delivery snapshots (validated server-side at checkout)
        ├── Shared Supabase Auth provider (email/password + Google via Firebase token exchange)
        ├── Protected workspace & support desk → Supabase PostgreSQL RLS policies
        └── Private Supabase Storage buckets (`project-deliverables`, `resource-files`) via Edge Functions
```

The public storefront is a Vite SPA. Supabase Auth owns email and password identity, verification, recovery and session refresh. The workspace combines verified identity with private profile, address, order, entitlement, brief, ticket, reply and read-receipt records. A small repository owns the browser queries and their field projections. The authenticated layout handles guards, navigation and page hierarchy. The existing Cashfree gate controls payment availability.

The current account routes use browser SDK storage and PKCE callbacks. The server-rendered session and admin architecture below remains a target. [Customer authentication architecture](../05-security/AUTHENTICATION.md)

---

## Target Architecture (Next.js — Planned)

```
                    ┌─────────────────────────────────────┐
                    │           Vercel Edge Network        │
                    └────────────────┬────────────────────┘
                                     │
                    ┌────────────────▼────────────────────┐
                    │      Next.js App Router              │
                    │  ┌──────────────┐ ┌──────────────┐  │
                    │  │  React RSC   │ │  API Routes  │  │
                    │  │  (pages)     │ │  (server)    │  │
                    │  └──────┬───────┘ └──────┬───────┘  │
                    └─────────┼────────────────┼──────────┘
                              │                │
           ┌──────────────────┘                │
           │                                   │
  ┌────────▼──────────┐             ┌──────────▼──────────┐
  │   Supabase Auth   │             │  Cashfree Payments  │
  │   Supabase DB     │             │  (server-side only) │
  │   Supabase Storage│             └─────────────────────┘
  └───────────────────┘
```

### Component Responsibilities

| Component               | Responsibility                                                                 |
| ----------------------- | ------------------------------------------------------------------------------ |
| **Next.js App Router**  | Page rendering (RSC + client components), middleware, API routes               |
| **Supabase Auth**       | JWT-based authentication, session management, OAuth providers                  |
| **Supabase PostgreSQL** | Persistent data: orders, products, users, payments, audit log                  |
| **Supabase Storage**    | Secure file upload and delivery of project deliverables                        |
| **Supabase Realtime**   | Order status updates, support ticket notifications (where justified)           |
| **Cashfree**            | Payment order creation, hosted checkout, webhook processing — server-side only |
| **Vercel**              | Hosting, CDN, edge functions, preview deployments                              |
| **GitHub Actions**      | CI: lint, typecheck, test, build, security scan                                |

---

## Security Boundaries

| Boundary                  | Rule                                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| Cashfree Client Secret    | Server-side environment variable only. Never in client bundle.                            |
| Supabase Service Role Key | Server-side only. Never exposed to browser.                                               |
| Webhook endpoints         | Verify signature against raw body before processing.                                      |
| Admin portal              | Server-side identity verification + MFA required. Hidden route is not security.           |
| File delivery             | Signed URLs with expiry. Direct public access is not permitted.                           |
| Row-level security        | Enabled on all Supabase tables. No table is publicly readable without an explicit policy. |

---

## Data Flow: Purchase

The Vite storefront requests a Supabase quote and requires a signed-in buyer before starting an order. The `commerce` Edge Function creates the Cashfree hosted checkout session after Supabase validates and records the quote. The storefront returns to `/checkout/return` and checks the order through the function.

The signed webhook, server status check, and scheduled reconciliation use verified Cashfree payment data to settle the order. Supabase records payments, fulfillment, entitlements, and receipt metadata. The existing Firebase worker can deliver order notifications. [Cashfree integration](../06-payments/CASHFREE_INTEGRATION.md)

---

## Migration Plan (Vite → Next.js)

See ADR-0001 for the rationale. The migration will proceed as:

1. Scaffold a Next.js 15+ App Router project in a `feat/nextjs-migration` branch.
2. Configure Tailwind CSS v4, design tokens, and fonts to match the existing system exactly.
3. Migrate the `src/index.css` token system without alteration.
4. Port `src/components/` one directory at a time, verifying visual parity at each step.
5. Migrate pages in order: Home → Projects catalog → Project detail.
6. Add `src/lib/routes.ts` equivalent using Next.js `Link` and `usePathname`.
7. Replace the client-side cart with a server-validated cart.
8. Merge only after all 3 implemented pages pass visual regression review.

---

## Current Technology Stack

See [TECH_STACK.md](TECH_STACK.md) for the full matrix.
