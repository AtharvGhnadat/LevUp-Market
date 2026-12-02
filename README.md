# LevUp Projects

> **Engineering Projects & Development** — Buy documented software, AI, IoT, embedded, robotics and simulation project kits, or request a custom build with a fixed quote, payment plan and tracked delivery.

---

## Project Status

**Platform version:** `0.5.0-dev.3` (`checkpoint/v0.5.0-dev.3`)  
**Current state:** Vite + React SPA with DB-backed Product Details, Resources & Support Knowledge Hub, Customer Auth & Workspace, custom-project workflow, and private deliverable Edge Functions backed by Supabase PostgreSQL migrations.  
**Active branch:** `feat/customer-workspace-rebuild`  
**Hosted release readiness:** Verified locally (typecheck, ESLint, Prettier, 24/25 Vitest suites / 148/149 tests, 98/98 Playwright E2E, Vite build); Cashfree live activation, legal policy content, and hosted staging smoke checks remain gated prior to `main` release.

---

## Quick Start (Local Development)

### Prerequisites

- **Node.js** 22+ (see `.mise.toml`)
- **pnpm** 10.34.3+ (`npm install -g pnpm` or use [mise](https://mise.jdx.dev/))

### Setup

```powershell
# Clone
git clone https://github.com/AtharvGhnadat/LevUp-Market.git
cd LevUp-Market

# Install dependencies
pnpm install

# Start development server (port 8443)
pnpm dev
```

Then open [http://localhost:8443](http://localhost:8443).

### Available Scripts

| Script              | Description                                                 |
| ------------------- | ----------------------------------------------------------- |
| `pnpm dev`          | Start Vite development server on port 8443                  |
| `pnpm build`        | Production build to `dist/` with bundle env checks          |
| `pnpm preview`      | Preview production build                                    |
| `pnpm lint`         | Run ESLint across repository                                |
| `pnpm typecheck`    | Run TypeScript compiler checks (`tsc --noEmit`)             |
| `pnpm format:check` | Verify Prettier formatting across repository                |
| `pnpm test`         | Run Vitest unit and PGlite database integration test suites |
| `pnpm test:e2e`     | Run Chromium end-to-end tests via Playwright                |

---

## Architecture Overview

```
src/
├── App.tsx                  # Root; history router and route guards
├── index.css                # Mineral/Alloy/Volt tokens + Tailwind CSS v4
├── auth/                    # Supabase Auth provider, Google exchange, PKCE links
├── catalog/                 # Catalog & DB-backed Product Details repositories
├── components/              # Reusable UI, layout, workspace & project-detail panels
├── custom-project/          # Engineering brief form state, validation & PDF export
├── lib/                     # Utilities (cn, format, image, routes, logger, cashfree)
├── notifications/           # In-app notification & preference checks
├── pages/                   # Public storefront, workspace, auth & Resources pages
├── resources/               # Guides, FAQs, search suggestions & support repository
├── server/                  # Fail-closed server-side Cashfree & Supabase helpers
├── state/cart.tsx           # Persistent cart snapshot (server-validated at checkout)
└── workspace/               # Customer dashboard & order records
supabase/
├── functions/               # project-files & resource-files Edge Functions
└── migrations/              # 12 sequential PostgreSQL + RLS migrations
```

**Target production stack:** Next.js App Router + Supabase + Cashfree + Vercel  
See [docs/01-architecture/ARCHITECTURE.md](docs/01-architecture/ARCHITECTURE.md) and [ARCHITECTURE_VERSION.md](ARCHITECTURE_VERSION.md) for current revision `1.4.0`.

---

## Brand

| Token               | Value               |
| ------------------- | ------------------- |
| Primary background  | `#F1F2EC` (Mineral) |
| Primary text / dark | `#203735` (Alloy)   |
| Brand accent        | `#E56B3F` (Volt)    |
| Display font        | Manrope Variable    |
| Body font           | IBM Plex Sans       |

See [docs/02-design-system/COLOR_TOKENS.md](docs/02-design-system/COLOR_TOKENS.md) for the full token set.

---

## Documentation

| Directory                                       | Contents                                           |
| ----------------------------------------------- | -------------------------------------------------- |
| [docs/00-product](docs/00-product/)             | Product requirements, scope, feature inventory     |
| [docs/01-architecture](docs/01-architecture/)   | Architecture decisions, tech stack, system context |
| [docs/02-design-system](docs/02-design-system/) | Brand, tokens, typography, components              |
| [docs/03-database](docs/03-database/)           | Schema, data dictionary, RLS policies              |
| [docs/04-api](docs/04-api/)                     | OpenAPI spec, conventions, error handling          |
| [docs/05-security](docs/05-security/)           | Threat model, auth, secret management              |
| [docs/06-payments](docs/06-payments/)           | Cashfree integration, payment lifecycle            |
| [docs/07-testing](docs/07-testing/)             | Test strategy, coverage policy                     |
| [docs/08-operations](docs/08-operations/)       | Logging, observability, deployment runbook         |
| [docs/09-development](docs/09-development/)     | Developer setup, coding standards, branching       |
| [docs/10-releases](docs/10-releases/)           | Release checklist, rollback, deployment history    |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the branching strategy, commit conventions, and pull request process.

---

## Security

See [SECURITY.md](SECURITY.md) to report security vulnerabilities.

---

## License

Proprietary. All rights reserved by LevUp Projects / Atharv Ghanadat. No open-source license is granted.
