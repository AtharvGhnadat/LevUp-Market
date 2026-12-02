import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/auth/auth-context";
import {
  loadEntitledDeliverables,
  loadProjectDetailFromDb,
  type DeliveryMethodCode,
  type EntitledDeliverableFile,
  type ProjectDetailRecord,
} from "@/catalog/project-detail-repository";
import { useCatalogQuery } from "@/catalog/use-catalog-query";
import { MobilePurchaseBar } from "@/components/project-detail/MobilePurchaseBar";
import {
  BuyerAssuranceCard,
  ProductPurchaseCard,
} from "@/components/project-detail/ProductPurchaseCard";
import { ProjectBreadcrumb } from "@/components/project-detail/ProjectBreadcrumb";
import {
  ProjectDetailsSections,
  RelatedProjectsSection,
} from "@/components/project-detail/ProjectDetailsSections";
import { ProjectGallery } from "@/components/project-detail/ProjectGallery";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { to } from "@/lib/routes";
import { useCart } from "@/state/cart";

function defaultSelectedPackageId(project: ProjectDetailRecord): string {
  const available = project.packages.filter((pkg) => pkg.isAvailable);
  const elite = available.find((pkg) => pkg.name === "Elite");
  return elite?.id ?? available[0]?.id ?? project.packages[0]?.id ?? "";
}

function ProductDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading project details" className="space-y-8 py-6">
      <div className="h-4 w-64 animate-pulse rounded bg-mineral-deep motion-reduce:animate-none" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-6">
          <div className="flex flex-col gap-2.5 md:flex-row">
            <div className="hidden flex-col gap-2 md:flex md:w-[4rem]">
              <div className="aspect-square w-full animate-pulse rounded-xl bg-mineral-deep motion-reduce:animate-none" />
              <div className="aspect-square w-full animate-pulse rounded-xl bg-mineral-deep motion-reduce:animate-none" />
              <div className="aspect-square w-full animate-pulse rounded-xl bg-mineral-deep motion-reduce:animate-none" />
            </div>
            <div className="aspect-[4/3] w-full flex-1 animate-pulse rounded-2xl border border-line bg-mineral-deep motion-reduce:animate-none lg:h-[clamp(18rem,44dvh,22.5rem)]" />
          </div>
          <div className="h-18 w-full animate-pulse rounded-xl border border-line bg-mineral-deep motion-reduce:animate-none" />
        </div>
        <div className="space-y-3 rounded-2xl border border-line bg-white p-4 lg:col-span-6">
          <div className="flex gap-2">
            <div className="h-6 w-24 animate-pulse rounded-full bg-mineral-deep motion-reduce:animate-none" />
            <div className="h-6 w-28 animate-pulse rounded-full bg-mineral-deep motion-reduce:animate-none" />
          </div>
          <div className="h-8 w-3/4 animate-pulse rounded bg-mineral-deep motion-reduce:animate-none" />
          <div className="h-14 w-full animate-pulse rounded bg-mineral-deep motion-reduce:animate-none" />
          <div className="grid grid-cols-3 gap-2">
            <div className="h-14 animate-pulse rounded-lg bg-mineral-deep motion-reduce:animate-none" />
            <div className="h-14 animate-pulse rounded-lg bg-mineral-deep motion-reduce:animate-none" />
            <div className="h-14 animate-pulse rounded-lg bg-mineral-deep motion-reduce:animate-none" />
          </div>
          <div className="h-12 w-full animate-pulse rounded-lg bg-mineral-deep motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}

export function ProjectDetailPage({ slug }: { slug: string }) {
  const pageRef = useRef<HTMLDivElement>(null);
  const heroActionRef = useRef<HTMLDivElement>(null);
  const { add, items } = useCart();
  const { state: authState } = useAuth();
  const isSignedInCustomer = authState.status === "signed-in" && !authState.user.is_anonymous;

  const loadProject = useCallback(
    (signal: AbortSignal) => loadProjectDetailFromDb(slug, signal),
    [slug],
  );
  const { state, retry } = useCatalogQuery(loadProject);
  const project = state.status === "ready" ? state.data : null;

  const [selectedSlug, setSelectedSlug] = useState(slug);
  const cartEdit =
    new URLSearchParams(window.location.search).get("edit") === "cart"
      ? items.find((item) => item.slug === slug)?.configuration
      : undefined;
  const [selectedPackageId, setSelectedPackageId] = useState(cartEdit?.packageId ?? "");
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState<DeliveryMethodCode>(
    cartEdit?.deliveryMethod ?? "digital",
  );
  const [isHeroPassed, setIsHeroPassed] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [addFeedback, setAddFeedback] = useState(false);
  const addTimerRef = useRef<number | undefined>(undefined);
  const [entitledState, setEntitledState] = useState<{
    projectId: string;
    files: EntitledDeliverableFile[];
  } | null>(null);

  if (selectedSlug !== slug) {
    setSelectedSlug(slug);
    setSelectedPackageId("");
    setSelectedDeliveryMethod("digital");
    setIsHeroPassed(false);
    setAddFeedback(false);
  }

  useEffect(() => {
    return () => {
      if (addTimerRef.current) window.clearTimeout(addTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    const header = document.querySelector(".market-header");
    const root = pageRef.current;
    if (!header || !root) return;
    const measure = () => {
      root.style.setProperty(
        "--detail-header-height",
        `${header.getBoundingClientRect().height}px`,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  const effectivePackageId = useMemo(() => {
    if (!project) return "";
    if (selectedPackageId && project.packages.some((pkg) => pkg.id === selectedPackageId)) {
      return selectedPackageId;
    }
    return defaultSelectedPackageId(project);
  }, [project, selectedPackageId]);

  const activePackage = useMemo(
    () => project?.packages.find((pkg) => pkg.id === effectivePackageId) ?? project?.packages[0],
    [project, effectivePackageId],
  );

  const effectiveDeliveryMethod = useMemo<DeliveryMethodCode>(() => {
    if (!activePackage) return "digital";
    if (activePackage.allowedDeliveryMethods.includes(selectedDeliveryMethod)) {
      return selectedDeliveryMethod;
    }
    return activePackage.allowedDeliveryMethods[0] ?? "digital";
  }, [activePackage, selectedDeliveryMethod]);

  function handleSelectPackage(packageId: string) {
    setSelectedPackageId(packageId);
    const pkg = project?.packages.find((candidate) => candidate.id === packageId);
    if (pkg && !pkg.allowedDeliveryMethods.includes(selectedDeliveryMethod)) {
      setSelectedDeliveryMethod(pkg.allowedDeliveryMethods[0] ?? "digital");
    }
  }

  useEffect(() => {
    if (!project) return;
    const prevTitle = document.title;
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = metaDesc?.content;

    document.title = `${project.title} | LevUp Projects`;
    if (metaDesc) metaDesc.content = project.summary;

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc !== undefined) metaDesc.content = prevDesc;
    };
  }, [project]);

  useEffect(() => {
    const activeProjectId = project?.id;
    if (!activeProjectId || !isSignedInCustomer) return;

    const controller = new AbortController();
    void loadEntitledDeliverables(activeProjectId, controller.signal).then(
      (files) => {
        if (!controller.signal.aborted) {
          setEntitledState({ projectId: activeProjectId, files });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setEntitledState({ projectId: activeProjectId, files: [] });
        }
      },
    );
    return () => controller.abort();
  }, [isSignedInCustomer, project?.id]);

  const entitledFiles =
    isSignedInCustomer && project?.id && entitledState?.projectId === project.id
      ? entitledState.files
      : [];

  const deliveryOption =
    project?.deliveryMethods.find((opt) => opt.code === effectiveDeliveryMethod) ??
    project?.deliveryMethods[0];
  const deliveryFeePaise = activePackage?.deliveryFeesPaise[effectiveDeliveryMethod] ?? 0;
  const currentTotalPaise = (activePackage?.pricePaise ?? 0) + deliveryFeePaise;

  const isAlreadyInCart = Boolean(
    project &&
    items.some(
      (item) =>
        item.slug === project.slug &&
        item.configuration?.packageId === activePackage?.id &&
        (item.configuration?.deliveryMethod ?? "digital") === effectiveDeliveryMethod,
    ),
  );

  // Track when Hero Add-to-Cart action scrolls out above the fixed site header
  useEffect(() => {
    if (!project) return;

    const evaluateHeroPassed = () => {
      const actionEl = heroActionRef.current;
      if (!actionEl) {
        setIsHeroPassed(false);
        return;
      }
      const rect = actionEl.getBoundingClientRect();
      if (rect.height === 0 && rect.bottom === 0) {
        setIsHeroPassed(false);
        return;
      }
      const headerHeight =
        document.querySelector(".market-header")?.getBoundingClientRect().height ?? 72;
      setIsHeroPassed((prev) =>
        prev ? rect.bottom <= headerHeight + 64 : rect.bottom <= headerHeight + 4,
      );
    };

    evaluateHeroPassed();

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined" && heroActionRef.current) {
      observer = new IntersectionObserver(evaluateHeroPassed, {
        threshold: [0, 1],
      });
      observer.observe(heroActionRef.current);
    }

    window.addEventListener("scroll", evaluateHeroPassed, { passive: true });
    window.addEventListener("resize", evaluateHeroPassed, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", evaluateHeroPassed);
      window.removeEventListener("resize", evaluateHeroPassed);
    };
  }, [project]);

  function handleAddToCart() {
    if (!project || !activePackage || !activePackage.isAvailable || isAdding) return;
    setIsAdding(true);
    add(project.slug, project.title, {
      projectId: project.id,
      imageUrl: project.primaryImageUrl,
      categoryLabel: project.categoryLabel,
      packageId: activePackage.id,
      packageName: activePackage.name,
      deliveryMethod: effectiveDeliveryMethod,
      deliveryMethodLabel: deliveryOption?.shortLabel ?? "Digital deliverables",
      deliveryEstimate: activePackage.deliveryEstimate,
      requiresShippingAddress: deliveryOption?.requiresShippingAddress ?? false,
      packagePrice: activePackage.pricePaise,
      deliveryFeePaise,
      configurationTotal: currentTotalPaise,
    });
    setAddFeedback(true);
    if (addTimerRef.current) window.clearTimeout(addTimerRef.current);
    addTimerRef.current = window.setTimeout(() => {
      setIsAdding(false);
    }, 350);
  }

  return (
    <div ref={pageRef} data-detail-root="" className="bg-mineral pb-8">
      <Container>
        {state.status === "loading" && <ProductDetailSkeleton />}

        {state.status === "error" && (
          <div
            role="alert"
            className="my-10 rounded-xl border border-line bg-white p-8 text-center shadow-card"
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-volt-tint text-volt-text">
              <AlertCircle aria-hidden="true" className="h-5 w-5" />
            </div>
            <h1 className="mt-3 font-display text-xl font-bold text-alloy">
              Could not load project details
            </h1>
            <p className="mx-auto mt-1.5 max-w-md font-sans text-sm text-muted">
              A temporary network or catalog error prevented loading this project. Please retry or
              return to the project catalog.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button variant="primary" size="md" onClick={retry}>
                <RefreshCw aria-hidden="true" className="h-4 w-4" />
                Retry
              </Button>
              <ButtonLink href={to("/projects")} variant="outline" size="md">
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Browse projects
              </ButtonLink>
            </div>
          </div>
        )}

        {state.status === "ready" && project === null && (
          <div className="my-10 rounded-xl border border-line bg-white p-8 text-center shadow-card">
            <h1 className="font-display text-xl font-bold text-alloy">Project unavailable</h1>
            <p className="mx-auto mt-2 max-w-md font-sans text-sm text-muted">
              This project does not exist, has an invalid identifier, or is currently unpublished.
            </p>
            <div className="mt-5">
              <ButtonLink href={to("/projects")} variant="primary" size="md">
                Explore published projects
              </ButtonLink>
            </div>
          </div>
        )}

        {state.status === "ready" && project !== null && (
          <>
            <ProjectBreadcrumb
              slug={project.slug}
              categorySlug={project.categorySlug}
              categoryLabel={project.categoryLabel}
              projectTitle={project.title}
            />

            {/* Hero Showcase: Viewport-adaptive split keeping gallery, trust strip, price, and CTAs cleanly above the fold */}
            <section
              aria-label="Project media and package configuration"
              className="grid grid-cols-1 items-start gap-4 pb-4 lg:grid-cols-12 lg:gap-6"
            >
              <div
                data-testid="hero-gallery-column"
                className="hero-card-enter min-w-0 space-y-2.5 [overflow-anchor:none] lg:col-span-6 [@media(min-width:64rem)_and_(min-height:40rem)]:sticky [@media(min-width:64rem)_and_(min-height:40rem)]:top-[calc(var(--detail-header-height,4.5rem)+0.5rem)]"
              >
                <ProjectGallery
                  key={project.id}
                  title={project.title}
                  technologies={project.technologies}
                  media={project.media}
                  fallbackImageId={project.imageId}
                />
                <BuyerAssuranceCard selectedPackage={activePackage} />
              </div>

              <div
                data-testid="hero-purchase-column"
                style={{ animationDelay: "60ms" }}
                className="hero-card-enter w-full min-w-0 lg:col-span-6"
              >
                <ProductPurchaseCard
                  project={project}
                  selectedPackageId={effectivePackageId}
                  onSelectPackage={handleSelectPackage}
                  selectedDeliveryMethod={effectiveDeliveryMethod}
                  onSelectDeliveryMethod={setSelectedDeliveryMethod}
                  primaryActionContainerRef={heroActionRef}
                  onAddCurrentSelection={handleAddToCart}
                  isAddingExternal={isAdding}
                  addFeedbackExternal={addFeedback}
                />
              </div>
            </section>

            {/* Full-width Sticky Section Nav & Balanced Editorial Information Grid */}
            <ProjectDetailsSections
              project={project}
              selectedPackageId={effectivePackageId}
              selectedEditionName={activePackage?.name}
              totalPaise={currentTotalPaise}
              canPurchase={Boolean(activePackage && activePackage.isAvailable)}
              entitledFiles={entitledFiles}
              isHeroPassed={isHeroPassed}
              isAdding={isAdding}
              isAlreadyInCart={isAlreadyInCart}
              onAddToCart={handleAddToCart}
            />

            <RelatedProjectsSection project={project} />

            <MobilePurchaseBar
              editionName={activePackage?.name ?? "Pro"}
              totalPaise={currentTotalPaise}
              canPurchase={Boolean(activePackage && activePackage.isAvailable)}
              heroActionRef={heroActionRef}
              onAddToCart={handleAddToCart}
            />
          </>
        )}
      </Container>
    </div>
  );
}
