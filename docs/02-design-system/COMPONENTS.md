# UI Component Catalog — LevUp Projects Design System

**Document Status:** Active (`checkpoint/v0.5.0-dev.3`)  
**Last Updated:** 2026-11-29

---

## 1. Core Primitives (`src/components/ui/`)

### 1.1 Button (`Button.tsx`)

Polymorphic component supporting standard `<button>` or anchor `<a>` (`ButtonLink`).

| Variant   | Background                   | Text / Border                         | Usage                                      |
| --------- | ---------------------------- | ------------------------------------- | ------------------------------------------ |
| `primary` | `bg-volt-action` (`#B95B21`) | White                                 | Primary conversion CTA (WCAG AA compliant) |
| `alloy`   | `bg-alloy` (`#203735`)       | White                                 | Secondary high-contrast action             |
| `outline` | Transparent                  | `border-line` with hover `bg-mineral` | Tertiary actions, customization links      |
| `ghost`   | Transparent                  | `text-alloy` with hover `bg-mineral`  | Minimal inline actions                     |

### 1.2 Container (`Container.tsx`)

Enforces maximum layout width and horizontal padding across breakpoints:

- Max width: `max-w-[1348px]`
- Padding: `px-5 sm:px-8`

### 1.3 Eyebrow (`Eyebrow.tsx`)

Category or section tag (`text-eyebrow` 11px, `font-semibold`, `tracking-[0.04em]` / sentence case for metadata).

---

## 2. Storefront & Product Details Components (`src/components/project-detail/`)

### 2.1 `ProjectGallery.tsx`

- Responsive hardware gallery with vertical left thumbnail rail (`md:w-16 lg:w-[4.25rem]`) on desktop and horizontal strip beneath the stage on mobile (`w-16`).
- `4:3` `object-contain` main stage, loading shimmer fallback, error fallback, desktop hover-to-preview, keyboard `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`, mobile swipe navigation, fullscreen `1.75x` zoom modal, and automatic adaptation for single-image projects.

### 2.2 `ProductPurchaseCard.tsx` & `BuyerAssuranceCard`

- Renders `Pro`, `Elite`, and `Ultimate` package radios (`isAvailable` & `stockStatus` support), included deliverables checklist, separated delivery method selector (`digital`, `physical_kit`, `hybrid`), live total pricing (`tabular-nums`), `Add to Cart`, and `Request customization`.
- Paired with `BuyerAssuranceCard` (`[data-testid="buyer-assurance"]`) beneath the CTAs displaying real edition support days, revision counts, delivery estimates, and signed archive security so the left hero gallery stays sticky beside the hero purchase column.

### 2.3 `DesktopPurchaseDock.tsx`

- Left-hand desktop sticky rail (`lg:col-span-4`, `[data-testid="details-sticky-rail"]`) inside the details section. Displays a non-CTA summary snapshot while Hero CTAs are visible, then animates cleanly via `dock-mode-enter` (`cubic-bezier(0.22, 1, 0.36, 1)`) into interactive quick edition switching, pricing, buyer assurance, and `Add to Cart` controls once Hero scrolls off top.

### 2.4 `SectionStickyNav.tsx`

- Full-width hairline section navigation sticky directly beneath `.market-header`, featuring an animated Volt underline indicator, scroll-position + `IntersectionObserver` active tracking, keyboard arrow/`Home`/`End` navigation, `#hash` deep-link + browser Back/Forward history synchronization, and mobile horizontal overflow fade mask.

### 2.5 `ProjectDetailsSections.tsx` & `MobilePurchaseBar.tsx`

- Progressive `RevealSection` scroll entrance for Overview + dark Alloy capability grid, Technical specifications (`Show all N specifications` toggle > 5 rows), Compare editions comparison matrix, Consolidated Deliverables & requirements band (signed-download authorization list for entitled buyers alongside unified Requirements / Compatibility / Exclusions), FAQ accordions, and full-width `RelatedProjectsSection`.
- `MobilePurchaseBar` displays a clean bottom sticky bar strictly on `< 1024px` viewports while hero CTAs are off-screen and hides before the shared footer.
