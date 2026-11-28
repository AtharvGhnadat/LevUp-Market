# Version History & Post-Remediation Milestone Mapping — LevUp Projects

**Document Status:** Pre-release

**Last Updated:** 2026-11-29

> [!IMPORTANT]
> Local checkpoint tags document development progress. Historical and public release tags below remain proposals.

---

## Unreleased customer workspace

The feature branch `feat/customer-workspace-rebuild` starts at the customer authentication commit `0a1f6fc`. It stacks above the catalog-first navigation commit `335a451`. The workspace migration, responsive header, authentication pages, student settings and QA evidence belong to the same unreleased change. This entry records branch ancestry. Release and tag decisions remain pending. [Workspace implementation record](../07-testing/CUSTOMER_WORKSPACE_REBUILD.md)

## Storefront and workspace checkpoint

`checkpoint/v0.5.0-dev.1` records the 2026-11-24 snapshot of `feat/customer-workspace-rebuild` immediately before the Resources & Support implementation. Its parent is `3477896`. The tag covers the catalog, account access and navigation, custom briefs and PDF receipts, notifications, About page, and Resources prototype. `git rev-parse checkpoint/v0.5.0-dev.1^{commit}` resolves the exact snapshot. [Checkpoint changes](../../CHANGELOG.md#050-dev1---2026-11-24)

## Resources and Support checkpoint

`checkpoint/v0.5.0-dev.2` records the 2026-11-24 Resources and Support implementation on `feat/customer-workspace-rebuild`. It follows `dcf755c`, the pre-hub checkpoint. It includes the responsive hub, publication and search, buyer and staff tickets, and migration `20261124123749_resources_support.sql` with private file access through the Edge Function. Hosted rollout and acceptance are tracked in the operations guide. [Checkpoint changes](../../CHANGELOG.md#050-dev2---2026-11-24) · [Operations guide](../08-operations/RESOURCES_SUPPORT.md)

## Product Details, Resources Phase 8, and Auth Polish checkpoint

`checkpoint/v0.5.0-dev.3` (`package.json` `0.5.0-dev.3`) records the 2026-11-29 snapshot on `feat/customer-workspace-rebuild` stacked on `13822a6` (`checkpoint/v0.5.0-dev.2`). It delivers DB-backed Product Details (`20261129000001_product_details_architecture.sql`, `Pro/Elite/Ultimate` packages, separated delivery selection, `project-files` Edge Function signed deliverable delivery, vertical left gallery rail, sticky hero gallery paired with Buyer Assurance, and animated left sticky details dock), Resources Phase 8 (`RESOURCES_PRODUCT_READINESS.md`), and Google/PKCE auth lifecycle verification. Local checks verified `prettier --check .`, `tsc --noEmit`, `eslint` (`0` errors), Vite production build, `98/98` Chromium Playwright tests across 11 specs, and `148/149` Vitest tests (`1` pre-existing expired `2026-11-18` TTL draft fixture in `src/custom-project/custom-project-state.test.ts`). Hosted staging acceptance, Cashfree credential rotation, and legal policy publishing remain pending before `main` merge tagging. [Checkpoint changes](../../CHANGELOG.md#050-dev3---2026-11-29) · [Product Details readiness](../07-testing/PRODUCT_DETAILS_READINESS.md)

## 1. Verified Commit History (Post-Remediation)

| Branch                                    | Commit SHA | Milestone Description                                                                                                                         | Remote Status                                                    |
| :---------------------------------------- | :--------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------- |
| `main`                                    | `90020e2`  | Initial empty repository scaffold                                                                                                             | Pushed (`origin/main`)                                           |
| `main`                                    | `78b2142`  | Baseline Figma Make React/Vite frontend import                                                                                                | Pushed (`origin/main`)                                           |
| `chore/production-engineering-foundation` | `ecef44c`  | Engineering governance pack, structured logging, Vitest, ESLint/Prettier, Playwright E2E                                                      | Pushed (`origin/chore/production-engineering-foundation`, PR #1) |
| `design/unslop-foundation`                | `544f62e`  | Unslop visual audit (`UNSLOP_AUDIT.md`) and design direction (`DESIGN_DIRECTION.md`)                                                          | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `304aa46`  | Stage 1 global Alloy & Volt design tokens, typography, navigation, WCAG contrast                                                              | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `778f6ed`  | Stage 2 initial homepage Unslop refactoring                                                                                                   | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `d48a990`  | Cashfree PG SDK checkout flow & return handler (remediated replacement for `2895c12`; fail-closed env validation, zero hardcoded credentials) | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `e440f50`  | Supabase agent-skills and Postgres best practices installed (replayed from `8019c11`)                                                         | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `4f73589`  | Supabase client, admin service, and initial RLS schema migration (replayed from `c7594ba`)                                                    | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `e801d01`  | Stage 2 homepage alignment with approved visual reference (replayed from `cc37556`)                                                           | Cleaned ancestor                                                 |
| `design/unslop-foundation`                | `cc020b2`  | Stage 3 brand-led Unslop transformation across storefront (replayed from `5670423`)                                                           | Pushed (`origin/design/unslop-foundation`)                       |
| `feat/stage-e-custom-project`             | `7ddb92a`  | Stage E `/custom-project` engineering requisition prototype with 6-stage Assembly Spine (replayed from `ad7a4ad`)                             | Cleaned ancestor                                                 |
| `feat/stage-e-custom-project`             | `740a168`  | Stage E governance tip: Cashfree remediation incident docs and version history update                                                         | Pushed (`origin/feat/stage-e-custom-project`)                    |
| `fix/codex-remediation-ci-stabilization`  | `HEAD`     | Codex review remediation: Supabase clean-env fix, Cashfree disable gate & pricing check, CRLF normalize, CI stabilize                         | Current remediation branch                                       |

---

## 2. Local History Remediation Mapping (2026-11-18)

| Original Unpublished SHA | Replacement Cleaned SHA | Commit Subject                                                                          | Patch Equivalence & Tree Differences                                                                                                   |
| :----------------------- | :---------------------- | :-------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| `2895c12`                | `d48a990`               | `feat(payments): implement cashfree pg sdk checkout order flow and return handler`      | Removed hardcoded Cashfree fallbacks in `src/server/cashfree.ts`; added fail-closed & synthetic tests in `src/server/cashfree.test.ts` |
| `8019c11`                | `e440f50`               | `chore(skills): install supabase agent-skills and postgres best practices`              | Identical per-commit patch; full tree inherits cleaned `d48a990`                                                                       |
| `c7594ba`                | `4f73589`               | `feat(supabase): configure client, admin service, and initial schema migration`         | Identical per-commit patch; full tree inherits cleaned `d48a990`                                                                       |
| `cc37556`                | `e801d01`               | `feat(design): align stage 2 homepage with approved visual reference and design tokens` | Identical per-commit patch; full tree inherits cleaned `d48a990`                                                                       |
| `5670423`                | `cc020b2`               | `feat(design): complete stage 3 brand-led unslop transformation across storefront`      | Identical per-commit patch; full tree differs only in the two inherited Cashfree service/test files                                    |
| `ad7a4ad`                | `7ddb92a`               | `feat(custom-project): implement stage E engineering requisition workflow`              | Identical per-commit patch; full tree differs only in the two inherited Cashfree service/test files                                    |

---

## 3. Proposed SemVer Tag Mapping (For Review — Do Not Tag Until Merged to `main`)

Per [VERSIONING.md](../../VERSIONING.md), tags are applied only on `main` after PR merge, CI pass, and security clearance:

| Proposed Tag                     | Target Milestone (After Merge to `main`)                                                                     | Prerequisites Before Tagging                                                                                                      |
| :------------------------------- | :----------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `v0.1.0`                         | Engineering governance foundation (`ecef44c`)                                                                | Merge PR #1 to `main` and pass CI                                                                                                 |
| `v0.2.0-rc.1`                    | Storefront Unslop design system Stages 1–3 + Supabase schema + Cashfree sandbox integration (Vite milestone) | Merge `design/unslop-foundation`, confirm Cashfree sandbox credential rotation, verify sandbox payment flow with rotated env vars |
| `v0.3.0-alpha`                   | Stage E custom requisition experience (`740a168` + remediation)                                              | Merge Stage E and remediation to `main` after design milestone lands                                                              |
| `v0.2.1` _(or `v0.3.0-alpha.1`)_ | Stage E Custom Project Requisition prototype (`7ddb92a`)                                                     | Merge `feat/stage-e-custom-project` (or defer minor bump until backend intake API + storage are wired)                            |
