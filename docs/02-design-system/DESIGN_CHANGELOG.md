# Design Changelog — LevUp Projects

**Purpose:** Track all approved changes to the visual design system.  
**Rule:** No design element (color, typography, component, layout, brand asset) may be changed without an entry here.

---

## History

### [2026-12-02] Cart, checkout, and receipt redesign

Cart and checkout share a four-step progress indicator and a compact, server-priced summary. Checkout keeps the signed-in customer's draft in memory during in-app cart navigation. The return page separates verified payments from pending and unsuccessful attempts. Digital access actions require an active file entitlement. Hardware orders put the order and delivery details first.

Newly generated A4 order receipts pair the LevUp masthead and a Cashfree verification strip with aligned billing and order details. The numbered item table repeats on continuation pages. A Volt total band and delivery instructions follow the final item. Sandbox receipts identify test payments on every page, and verified real payments use the standard receipt format. Stored PDFs retain their original layout.

### [2026-12-02] Storefront, product details, and About

The header uses direct links with a matching mobile menu. The catalog adjusts card, filter, and page spacing. Product details use a compact gallery and package selector alongside purchase assurance, with responsive sticky section navigation and purchase actions. About adds original hardware illustrations and responsive sections covering the team?s purpose and project disciplines.

### [2026-12-02] Resources

Project Guides, Documentation, and Help Center use dedicated browsing and article layouts. The support entry uses a shorter contact flow and surfaces the signed-in ticket route.

### [2026-12-02] Checkout

Cart, checkout, and payment return use LevUp branding and order summaries. Checkout shows delivery fields for hardware, and the return screen reflects the server?s payment status. Customers can open paid orders and download branded receipts from the workspace.

### [2026-11-29] Product Details storefront & sticky conversion choreography

Redesigned the Product Details page (`/projects/:slug`) into a compact, commercial engineering layout under `checkpoint/v0.5.0-dev.3`:

- **Gallery & sizing:** Vertical left thumbnail rail (`md+`) and mobile horizontal rail paired with a constrained `4:3` `object-contain` stage (`max-w-[34.5rem]` balanced `6 / 6` desktop hero split), hover preview, keyboard arrow switching, touch swipe, fullscreen `1.75x` zoom modal, and adaptive single-photo handling.
- **Native two-stage sticky flow:** Replaced inner card scrolling with native sticky Hero left gallery paired alongside a taller right `ProductPurchaseCard` + `BuyerAssuranceCard` stack, transitioning cleanly to an animated left `DesktopPurchaseDock` (`280ms cubic-bezier(0.22, 1, 0.36, 1)`) once the Hero Add-to-Cart CTA scrolls past `.market-header`.
- **Navigation & Unslop pass:** Added a subtle Mineral backdrop on `.market-header` to eliminate top-edge text bleed, fixed deterministic scroll-spy active tab tracking in `SectionStickyNav`, applied one-shot `RevealSection` entrances, consolidated repeated sections into **Deliverables & requirements**, and enforced the `4px` spacing grid and `1.5px` stroke Lucide icons across Mineral `#F1F2EC`, Alloy `#203735`, and Volt `#E56B3F`.

### [2026-11-24] About page purchase guidance

The page opens with a catalog action and a labeled rover illustration. The ready-made and custom paths share one comparison section, and a compact package checklist explains files, hardware, delivery, and support. Phone layouts stack each section in reading order. The shared navigation, custom project banner, and footer remain part of the route.

### [2026-11-23] Custom Development brief

One heading and a short explanation of the quote process lead to the four-step brief. On desktop, the form’s scroll area keeps progress and actions visible. Mobile layouts bring the discipline picker and first question higher on the page and use document scrolling.

The brief has distinct current and completed steps, direct editing of completed steps, required-field indicators, local draft-save feedback, and clearer file and review controls. Short reactions on focus, selection, and step changes follow the reduced-motion preference.

Progress and actions now fit in single-row bars. The progress row uses short visual labels on phones with full accessible names, and PDF download sits in the review or receipt content.

### [2026-11-23] Project catalog and purchase discovery

The desktop catalog uses independently scrolling filter and result panes with fixed search, sorting, and pagination controls. The mobile layout uses page scrolling, a sticky filter and sort row, and a filter drawer. Category and delivery show matching counts, and selected filters can be cleared from the results toolbar.

The card image and title open the project, while the primary action leads to packages, a quote request, or project details as appropriate. Cards show a key deliverable and delivery format. The return link restores the catalog position after browsing a project. Card hover, filtering transitions, and sitewide scrolling respect reduced-motion preferences.

Project-specific images can be supplied as slug-named files in `src/assets/catalog/`. Category images and local preview illustrations remain labeled. The local catalog uses sample prices and a test-order receipt with separate checkout.

### Shared storefront and workspace footer

The Alloy footer opens with the approved brand mark and a drawing-scale rule. Six illustrated catalog links lead directly to filtered engineering disciplines. Explore and Support share the directory, with policy links on the copyright line. The catalog stacks above both link groups on phones.

### About page engineering drawing

The About page pairs a custom exploded sensor-node drawing with two routes into the marketplace: catalog projects and custom briefs. The diagram, its labels and the two route symbols are drawn in SVG and scale with the page.

### [2026-11-19] Sign In and Create Account reference update

The welcome panel now pairs a Manrope heading and curved Volt underline with three reasons to use the customer workspace. A warm white form card sits on the right at desktop widths and comes first on mobile. Both forms keep visible labels, password visibility controls and inline validation. Sign-in can remember an email address on this device. The primary action, icon fields and secondary account link are consistent across both pages.

The previous workbench composition is recorded below. The current layouts and browser captures are documented in the [workspace verification record](../07-testing/CUSTOMER_WORKSPACE_REBUILD.md). Implementation commit `e7086f7`.

### [2026-11-19] Adaptive storefront and customer workspace

The supplied before-and-after reference informed the white inset header, outlined Sign In, Volt Create Account and compact account disclosure. Search and Cart keep their positions through session restoration. The approved LevUp brand component provides the mark and wordmark in both states. About folds into Resources at intermediate desktop widths. On small screens, one drawer holds workspace, account and storefront navigation.

An electronics bench introduces registration and a robotics photograph accompanies sign-in. Both have locally served images, Manrope headings and IBM Plex Sans controls. Recovery keeps its single reading column. A narrow navigation column organizes the six desktop workspace destinations. On phones, a parent breadcrumb and the site drawer leave room for the form. The marked active page, 44px controls and visible save feedback carry across these layouts. [Browser comparisons and page captures](../07-testing/CUSTOMER_WORKSPACE_REBUILD.md)

### [2026-11-19] Customer authentication

The approved engineering service desk direction puts the form first. Manrope headings and IBM Plex Sans controls sit on Mineral, with short, route-specific guidance on Alloy. Volt marks confirmation and recovery notices.

- **Desktop** — Sign In is a text link and Create Account is the primary account action. After session verification, one compact Account disclosure contains Account settings and Sign Out. The expanded row now starts at 75rem.
- **Compact** — Search, Cart and Menu stay in the header. Account actions appear at the top of the existing drawer.
- **Forms** — Shared labels, password visibility, inline validation, keyboard focus and live feedback cover sign-in, signup, verification and recovery. The layouts stack in reading order on narrow screens.

See the [customer authentication audit and verification record](../07-testing/CUSTOMER_AUTH_EXPERIENCE.md). Method adapted from [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

### [2026-11-19] Catalog-first navigation

The approved direction gives catalog search the most space on desktop and makes Custom development a plain navigation link. The Projects disclosure uses the six catalog categories and indicates the selected category with type weight and a Volt edge line.

- **Header and drawer** — The expanded row begins at 70rem. Compact widths keep the approved logo and 44px Search, Cart and Menu controls. The bounded drawer scrolls internally, closes on navigation or resize to desktop, and restores a usable focus position.
- **Search** — One dialog replaces the two viewport-specific implementations. It uses existing catalog suggestions and query parameters, with named Clear and Close controls and a keyboard shortcut on the header trigger.
- **Working destinations** — How it works links to the homepage section. Account and resource destinations are omitted from the public header while their routes are placeholders.

The [navigation design and verification record](NAVIGATION.md) includes the before-and-after evidence and coverage. Method adapted from [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

### [2026-11-18] Stage E — Custom Project Development Requisition Interface

**Changed by:** Principal Product Designer, Design Systems Architect, Senior Frontend Engineer  
**Approved by:** Atharv Ghanadat (Stage 3 Finalization & Stage E Authorization)  
**Methodology Credit:** Unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0  
**Affects:** `src/pages/CustomProjectPage.tsx`, `src/custom-project/custom-project-state.ts`, `src/App.tsx`, `e2e/custom-project.spec.ts`, `scripts/capture-stage-e.mjs`

#### What changed

1. **6-Stage Assembly Spine Workflow (`CustomProjectPage.tsx`):**
   - Implemented the full custom-development progression rail (`01 Submit Requirements` → `02 Feasibility Review` → `03 Quotation` → `04 Acceptance` → `05 Development` → `06 Delivery`) using The LevUp Assembly Spine motif.
2. **Engineering Requisition Form & Classification Awareness:**
   - Structured 4 numbered specification panels (`01 Scope & Project Classification`, `02 Requirements & Technical Specification`, `03 Deliverables, Budget Range & Target Date`, `04 Reference Files & Contact Information`) alongside a sticky Requisition Summary rail.
   - Dynamically shows hardware specification fields, circuit schematics, and Bill of Materials (BOM) options only for `hardware` and `hybrid` classifications so software-only projects never require hardware artifacts.
   - Supports catalog modification prefill via `/custom-project?project=<slug>&type=change-quote`.
   - Includes client-side validation with accessible error summaries (`role="alert"`, `aria-invalid`, `aria-describedby`), attachment validation (type, 10 MB size limit, max 5 files), and automatic localStorage draft preservation.
3. **Honest Prototype Boundary:**
   - Explicitly labels the interactive experience as a frontend prototype with no live backend connected; never fabricates quotations, prices, timelines, or server ticket IDs.
   - Includes a read-only **Review Specification** step and a confirmation screen offering local JSON specification export.

---

### [2026-11-18] Stage 3 — Full-Application Brand-Led Unslop Transformation (Stages A–D, F)

**Changed by:** Principal Product Designer, Design Systems Architect, Senior Frontend Engineer  
**Approved by:** Atharv Ghanadat (Master Design Directive — Unslop Transformation)  
**Methodology Credit:** Unslop by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0  
**Affects:** Global UI Primitives (`Button`, `Eyebrow`), Navigation & Footer (`SiteHeader`, `NavDropdown`, `HeaderSearch`, `SiteFooter`), Homepage (`HeroSection`, `BenefitStrip`, `HowItWorks`, `CategoryGrid`, `FeaturedProjects`, `FeaturedProjectCard`, `CustomProjectBanner`), Catalog (`ProjectsPage`, `CatalogProjectCard`), Project Detail (`ProjectDetailPage`, `ProjectMetadata`, `PackageSelector`, `OrderPriceSummary`, `AddOnConfigurator`, `ProjectInformationTabs`, `EngineeringBlockDiagram`, `RelatedProjects`), Cart & Checkout (`CartPage`, `CheckoutPage`, `CheckoutReturnPage`, `PlannedRoutePage`)

#### What changed

1. **Global Primitives & Type Discipline (Stage A):**
   - Enforced Unslop weight ceiling (400–600): replaced `font-extrabold` / `font-bold` across headings, buttons, and pricing with `font-semibold` and `font-medium`.
   - Removed negative letter spacing on sub-16px controls (`Button.tsx`, `NavDropdown.tsx`) and converted uppercase tracked section eyebrows (`Eyebrow.tsx`) and footer headers (`SiteFooter.tsx`) to sentence case.
   - Standardized control radius to 8px (`rounded-lg`), cards to 12px (`rounded-xl`), and nested badge radii to 6–8px.
   - Standardized Lucide icon strokes to `1.75` (and `1.5` for 28px category icons) and replaced `transition-all` + `hover:scale` card animations with targeted 150ms transitions using `cubic-bezier(0.22, 1, 0.36, 1)`.
2. **Navigation Chrome & Assembly Spine Homepage Polish (Stage B):**
   - `SiteHeader.tsx`: Quieted header chrome by styling `Sign In` as a clean text link next to the single `Get Started` button; shortened inline search placeholder to `"Search projects"`.
   - `HowItWorks.tsx`: Implemented **The LevUp Assembly Spine** — twin structured progression tracks for Ready-Made Projects and Custom Development with continuous hairline spine rails connecting numbered `Step 01`–`Step 04` caliper nodes.
   - `HeroSection.tsx`: Switched `"Supported."` accent from raw Volt (`2.87:1`) to accessible `VoltText` (`#A44E1A`, `5.06:1` WCAG AA) and aligned floating domain callouts to nested 8px radii.
   - `SiteFooter.tsx`: Removed `italic` styling and boosted muted contrast on Alloy to `#A2B5B3`.
3. **Catalog & Project Details Refinement (Stages C & D):**
   - Removed decorative `Sparkles` icon and uppercase badges on `ProjectsPage.tsx` and `CatalogProjectCard.tsx`.
   - Fixed WCAG AA price contrast on `CatalogProjectCard`, `ProjectMetadata`, and `OrderPriceSummary` by migrating from raw `text-copper` (`#E56B3F`) to accessible `text-volt-text` (`#A44E1A`) with `tabular-nums`.
   - Fixed `ProjectDetailPage` desktop container padding, repaired the `ProjectMetadata` share icon button clipping, and refactored `EngineeringBlockDiagram` so all four system blocks render without horizontal clipping on desktop.
4. **Cart & Checkout Accuracy & Polish (Stage F):**
   - Removed `Sparkles` icon, exclamation marks (`"Order Confirmed"`), mixed currency formatting (`₹0` via `formatPrice(0)`), and hardware-only assumptions in `CartPage` and `CheckoutPage` so deliverables accurately reflect package tier and project type.
5. **Verification:**
   - Verified 0px horizontal overflow across all 4 core routes (`/`, `/projects`, `/projects/:slug`, `/checkout`) × 4 viewports (1440px, 1280px, 768px, 390px) via `scripts/capture-unslop-polish.mjs`.

---

### [2026-11-18] Stage 2 — Homepage Visual Layout & Reference Refinement

**Changed by:** Principal Product Designer, Senior Frontend Engineer  
**Approved by:** Atharv Ghanadat (User Request — Stage 2 Implementation Approval & Reference Alignment)  
**Affects:** Homepage Layout, SiteHeader, SiteFooter, BenefitStrip, HowItWorks, HeroSection, e2e/catalog.spec.ts

#### What changed

1. **Header Navigation Refinement (`SiteHeader.tsx`):**
   - Updated header actions to feature subtle `Sign In` button and primary Volt `Get Started` button directly matching the approved mockup layout.
   - Guarded horizontal overflow at 1280px by switching inline search to search modal trigger below 1536px, achieving 0px horizontal scroll across all target viewports.
2. **Benefit Strip Restrained Presentation (`BenefitStrip.tsx`):**
   - Applied approved accurate labels: `Source Code & Documentation`, `Digital & Hardware Delivery`, `Technical Support & Revisions`, `Student Friendly`.
   - Updated supporting copy to accurately reflect package-dependent deliverables and revisions without overclaiming.
3. **Dual Customer Journey Process Flow (`HowItWorks.tsx`):**
   - Structured two distinct customer journeys per architectural specification:
     - Ready-Made Projects: `1. Explore Projects` → `2. Choose Package` → `3. Secure Checkout` → `4. Receive Delivery`.
     - Custom Development: `1. Submit Requirements` → `2. Review Quotation` → `3. Track Development` → `4. Receive Project`.
   - Connected steps with directional transitions and restrained Volt icon badges.
4. **Site Footer Layout (`SiteFooter.tsx`):**
   - Rebuilt footer columns matching reference structure: Explore, Services, Resources, and Company.
   - Added brand social icons (YouTube, GitHub, LinkedIn, Instagram) as accessible SVG links.
   - Added platform tagline: _"Made for Engineers, by Engineers."_
5. **E2E & Responsive Verification:**
   - Captured full-page screenshots at 1440px, 1280px, 768px, and 390px with zero horizontal overflow.
   - Verified mobile navigation drawer at 390px.
   - Programmatically verified WCAG 2.1 AA/AAA contrast across all color tokens.
   - All unit tests (35/35) and Playwright E2E tests (5/5) passing 100%.

---

### [2026-11-17] Stage 2 — Homepage Design Refactoring

**Changed by:** Principal Product Designer, Senior Frontend Engineer  
**Approved by:** Atharv Ghanadat (User Request — Stage 2 Scope & Approved Mockup Reference)  
**Affects:** Homepage Layout, HeroSection, BenefitStrip, HowItWorks, CategoryGrid, FeaturedProjects, FeaturedProjectCard, CustomProjectBanner

#### What changed

1. **Hero Redesign (`HeroSection.tsx`):**
   - Removed diagonal `clip-path` wedge polygon, copper slash gradient, and hand-drawn SVG scribble underline.
   - Refactored headline: _"Academic Projects Built, Delivered and Supported."_ with Volt accent on `Supported.`.
   - Added kicker: `— ENGINEERING PROJECTS MARKETPLACE`.
   - Streamlined 3 key value bullets: Source Code & Documentation, Working Implementation, Revisions & Support.
   - Restored authentic engineering showcase: framed workshop photograph with 3 floating pill badges (Hardware Projects, Software Projects, Hybrid Solutions).
   - Standardized CTAs: `Explore Projects` (Volt primary) and `Request Custom Project` (Alloy outline).
2. **Marketplace Assurance & Scale Strip (`BenefitStrip.tsx`):**
   - Transformed into a clean, 4-pillar assurance strip directly below Hero: `500+ Projects & Solutions`, `Engineering Focus (ECE, CSE, EEE, ME & more)`, `End-to-End Support (Build · Modify · Deliver)`, `Student Friendly (Academic & Competition Ready)`.
   - Elevated onto light mineral canvas with subtle borders and circular Volt icon badges.
3. **Transparent Delivery Flow (`HowItWorks.tsx`):**
   - Positioned cleanly under the assurance strip.
   - Implemented 4-step sequence: `1. Choose or Request`, `2. Get a Plan & Quote`, `3. Development`, `4. Deliver & Support`.
   - Added centered Volt-accented header and directional arrows connecting steps on desktop.
4. **Scannable Domain Exploration (`CategoryGrid.tsx`):**
   - Replaced oversized photo cards with a compact, 7-tile horizontal responsive grid matching approved mockup: IoT Systems, Software Projects, Embedded Systems, Robotics, AI / ML Projects, Electronics Projects, and Hybrid Solutions.
   - Added header with `View All Categories` action.
5. **Featured Projects Commercial Grid (`FeaturedProjects.tsx`, `FeaturedProjectCard.tsx`):**
   - Replaced 2-column sidebar layout with a clean 4-column commerce grid.
   - Linked to real catalog projects: Autonomous Obstacle Avoidance Robot (₹2,499), Student Project Management System (₹4,999), Smart Home Automation (₹3,999), and Quadcopter Flight Controller (₹6,999).
   - Standardized cards: category pill badge top-left on image, tabular prices, circular detail action buttons, and keyboard accessibility.
6. **Custom Project Call-to-Action (`CustomProjectBanner.tsx`):**
   - Removed diagonal polygon cutouts.
   - Refactored into a solid Alloy card with Volt highlights, 3 core capabilities (Project Design & Development, Milestone-Based Progress, Full Documentation & Support), and primary CTA.
7. **Redundancy Elimination (`HomePage.tsx`):**
   - Removed duplicate `TrustSection` invocation as its guarantees are now cleanly incorporated into `BenefitStrip` and `HowItWorks`.

#### Why

Aligns homepage composition directly with the user-approved reference mockup and Unslop principles, transforming the storefront into an authentic, accessible engineering marketplace.

#### Files changed

- `src/sections/home/HeroSection.tsx`
- `src/sections/home/BenefitStrip.tsx`
- `src/sections/home/HowItWorks.tsx`
- `src/sections/home/CategoryGrid.tsx`
- `src/sections/home/FeaturedProjects.tsx`
- `src/components/project/FeaturedProjectCard.tsx`
- `src/sections/home/CustomProjectBanner.tsx`
- `src/pages/HomePage.tsx`
- `src/data/demo-projects.ts`
- `e2e/catalog.spec.ts`
- `scripts/capture-stage2-baseline.mjs`
- `scripts/capture-stage2-after.mjs`
- `docs/02-design-system/screenshots/stage2/*`

---

### [2026-11-17] Stage 1 — Global Design Tokens, Typography, Navigation & Accessibility Refinement

**Changed by:** Principal Product Designer, Design Systems Architect  
**Approved by:** Atharv Ghanadat (User Request — Stage 1 Scope Approval)  
**Affects:** Tokens, Typography, Navigation, Footer, Buttons, Accessibility

#### What changed

1. **Design Tokens & Color Mapping (`src/index.css`):**
   - Implemented the approved **Alloy & Volt** palette:
     - `--color-mineral`: `#F1F2EC` (60% calm engineering canvas)
     - `--color-alloy`: `#203735` (30% structural chrome and deep slate text)
     - `--color-volt`: `#E56B3F` (10% catalytic action accent)
   - Created WCAG 2.1 AA compliant text and action variants:
     - `--color-volt-action`: `#B95B21` (4.58:1 contrast with white text for solid buttons)
     - `--color-volt-text`: `#A44E1A` (5.06:1 contrast against Mineral canvas for body-sized text)
     - `--color-muted`: `#556765` (5.31:1 contrast against Mineral canvas for secondary text)
   - Maintained backward-compatible CSS aliases (`--color-paper`, `--color-ink`, `--color-copper`) to prevent breaking existing components.
2. **Typography Configuration:**
   - Installed `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono`.
   - Configured `--font-sans` with IBM Plex Sans for interface and body.
   - Configured `--font-mono` with IBM Plex Mono for technical metadata.
   - Preserved `Manrope Variable` for display headings.
3. **Navigation & Footer Refinement:**
   - Refined `SiteHeader.tsx`: Normalized button heights (`h-9` for Login), cart badge (`h-4 min-w-4 text-[0.625rem] font-mono`), and preserved responsive height (`h-16 sm:h-[72px] lg:h-[72px]`).
   - Refined `NavDropdown.tsx`: Updated active link indicators with `--color-volt-action` hairline and accessible focus rings.
   - Refined `HeaderSearch.tsx`: Styled search input with accessible focus ring and keycap shortcut token.
   - Refined `SiteFooter.tsx`: Applied solid Alloy background, standardized 5-column grid layout, removed arbitrary decorative orange corner SVG blob, and updated typography hierarchy.
4. **Button & Input Foundations (`src/components/ui/Button.tsx`):**
   - Standardized button corner radius to 8px (`rounded-md`).
   - Standardized sizing: `sm` (32px), `md` (40px), `lg` (44px standard touch target).
   - Added `active:scale-[0.98]` micro-interaction and high-contrast `:focus-visible` outlines.
5. **Accessibility Enhancements:**
   - Upgraded `#main` skip link in `src/App.tsx` with high-contrast visible focus ring.
   - Verified 0 horizontal overflow across all breakpoints (1440px, 1280px, 768px, 390px).

#### Why

Fulfills Stage 1 of the LevUp Projects professional unslop transformation, establishing an authentic, accessible engineering design system without breaking existing functionality.

#### Files changed

- `src/index.css`
- `src/components/ui/Button.tsx`
- `src/components/layout/SiteHeader.tsx`
- `src/components/layout/SiteFooter.tsx`
- `src/components/layout/NavDropdown.tsx`
- `src/components/layout/HeaderSearch.tsx`
- `src/App.tsx`
- `scripts/verify-contrast.mjs`
- `scripts/capture-stage1-screenshots.mjs`
- `docs/02-design-system/screenshots/stage1/*`

---

### [2026-11-17] Initial design system documentation

**Changed by:** Engineering governance pass  
**Approved by:** Atharv Ghanadat (implicit — existing Figma Make output)  
**Affects:** Tokens, Typography, Brand

#### What changed

Documented the existing design token system, typography, and logo as implemented by Figma Make. No visual changes were made.

#### Why

Establishing the authoritative design baseline for future change tracking.

#### Files documented

- `src/index.css` — `@theme {}` token block
- `src/components/brand/Logo.tsx` — Logo geometry
- `docs/02-design-system/COLOR_TOKENS.md` — Token reference
- `docs/02-design-system/TYPOGRAPHY.md` — Type scale reference
