import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/auth/AuthProvider";
import * as detailRepo from "@/catalog/project-detail-repository";
import { CartProvider, useCart } from "@/state/cart";
import { ProjectDetailPage } from "./ProjectDetailPage";

const mockAuthUser = vi.hoisted(() => ({
  status: "signed-out" as "signed-out" | "signed-in",
  id: "user-123",
  isAnonymous: false,
}));

vi.mock("@/auth/auth-context", async () => {
  const actual = await vi.importActual<typeof import("@/auth/auth-context")>("@/auth/auth-context");
  return {
    ...actual,
    useAuth: () =>
      mockAuthUser.status === "signed-in"
        ? {
            state: {
              status: "signed-in" as const,
              user: { id: mockAuthUser.id, is_anonymous: mockAuthUser.isAnonymous } as never,
              session: {} as never,
              profile: null,
            },
            signOut: vi.fn(),
            refreshProfile: vi.fn(),
          }
        : {
            state: { status: "signed-out" as const },
            signOut: vi.fn(),
            refreshProfile: vi.fn(),
          },
  };
});

function buildFixtureProject(
  overrides: Partial<detailRepo.ProjectDetailRecord> = {},
): detailRepo.ProjectDetailRecord {
  return {
    id: "PRJ-IRR-01",
    slug: "esp32-smart-irrigation-controller",
    title: "ESP32 Smart Irrigation Controller",
    summary: "A Wi-Fi enabled irrigation controller built with ESP32.",
    categorySlug: "iot-systems",
    categoryLabel: "IoT Systems",
    difficulty: "intermediate",
    difficultyLabel: "Intermediate",
    projectType: "built-on-order",
    deliveryType: "hybrid",
    technologies: ["ESP32", "Soil moisture monitoring", "Wi-Fi"],
    deliverablesSummaryList: ["Source files", "Setup documentation"],
    customizable: true,
    startingPricePaise: 249900,
    overviewParagraphs: ["Overview paragraph one.", "Overview paragraph two."],
    capabilities: [
      { title: "Monitors soil moisture", description: "Reads moisture levels", icon: "droplets" },
      { title: "Automates irrigation", description: "Controls a water pump", icon: "cog" },
    ],
    technicalSpecs: [{ label: "Controller", value: "ESP32" }],
    comparisonFeatures: [
      { label: "Project source files (complete)", featureKey: "sourceFiles" },
      { label: "Optional hardware (if selected)", featureKey: "optionalHardware" },
    ],
    deliverySummary: [
      {
        title: "Digital files",
        description: "Source files and supporting assets",
        icon: "folder",
      },
    ],
    securityNotice:
      "Detailed source code and build files available only with an eligible purchase.",
    requirements: ["Arduino IDE installed on your computer."],
    compatibility: ["Works with ESP32 development boards."],
    exclusions: ["Not a plug-and-play consumer product."],
    customizationSummary: "Need changes to this project?",
    packages: [
      {
        id: "11000001-0000-4000-8000-000000000001",
        name: "Pro",
        editionRank: 1,
        pricePaise: 249900,
        shortDescription: "Pro edition",
        deliverables: ["Source files", "Setup documentation"],
        freeRevisions: 1,
        revisionWindowDays: 14,
        supportDays: 14,
        supportSummary: "Support: 14 days. Included revisions: 1 within 14 days.",
        deliveryEstimate: "Instant digital access",
        isAvailable: true,
        stockStatus: "in_stock",
        allowedDeliveryMethods: ["digital"],
        deliveryFeesPaise: { digital: 0 },
        featureMatrix: { sourceFiles: true, optionalHardware: false },
      },
      {
        id: "11000001-0000-4000-8000-000000000002",
        name: "Elite",
        editionRank: 2,
        pricePaise: 449900,
        shortDescription: "Elite edition",
        deliverables: ["Source files", "Setup documentation", "Component selection guide"],
        freeRevisions: 2,
        revisionWindowDays: 21,
        supportDays: 30,
        supportSummary: "Support: 30 days. Included revisions: 2 within 21 days.",
        deliveryEstimate: "Digital: instant · Hardware kit: 3–5 business days",
        isAvailable: true,
        stockStatus: "in_stock",
        allowedDeliveryMethods: ["digital", "hybrid"],
        deliveryFeesPaise: { digital: 0, hybrid: 240000 },
        featureMatrix: { sourceFiles: true, optionalHardware: "Optional" },
      },
      {
        id: "11000001-0000-4000-8000-000000000003",
        name: "Ultimate",
        editionRank: 3,
        pricePaise: 799900,
        shortDescription: "Ultimate edition",
        deliverables: ["Source files", "Hardware kit included*"],
        freeRevisions: 3,
        revisionWindowDays: 30,
        supportDays: 45,
        supportSummary: "Support: 45 days. Included revisions: 3 within 30 days.",
        deliveryEstimate: "Hardware dispatch within 48 hours",
        isAvailable: true,
        stockStatus: "in_stock",
        allowedDeliveryMethods: ["hybrid"],
        deliveryFeesPaise: { hybrid: 0 },
        featureMatrix: { sourceFiles: true, optionalHardware: "Included*" },
      },
    ],
    media: [
      {
        id: "m1",
        imageUrl: "/projects/embedded-weather-station.jpg",
        altText: "ESP32 board photo",
        caption: "Controller board",
        focusPosition: "50% 50%",
        sortOrder: 1,
        isPrimary: true,
      },
      {
        id: "m2",
        imageUrl: "/workbench/engineering-workbench.jpg",
        altText: "Relay stage close-up",
        caption: "Relay setup",
        focusPosition: "50% 50%",
        sortOrder: 2,
        isPrimary: false,
      },
    ],
    faqs: [
      {
        id: "faq-1",
        question: "What is the difference between Pro, Elite and Ultimate editions?",
        answer: "Pro includes source files; Elite adds BOM & guidance; Ultimate includes hardware.",
        sortOrder: 1,
      },
    ],
    deliveryMethods: [
      {
        code: "digital",
        label: "Digital deliverables (recommended)",
        shortLabel: "Digital deliverables",
        description: "Instant digital downloads.",
        requiresShippingAddress: false,
        sortOrder: 1,
      },
      {
        code: "physical_kit",
        label: "Tested hardware kit (courier dispatch)",
        shortLabel: "Hardware kit",
        description: "Hardware dispatched via courier.",
        requiresShippingAddress: true,
        sortOrder: 2,
      },
      {
        code: "hybrid",
        label: "Digital deliverables + Hardware kit",
        shortLabel: "Digital + Hardware kit",
        description: "Digital downloads plus tested hardware kit.",
        requiresShippingAddress: true,
        sortOrder: 3,
      },
    ],
    relatedProjects: [
      {
        id: "PRJ-WTH-02",
        slug: "esp32-weather-monitoring-station",
        title: "ESP32 Weather Monitoring Station",
        summary: "Weather telemetry node",
        categorySlug: "iot-systems",
        categoryLabel: "IoT Systems",
        startingPricePaise: 219900,
        imageUrl: "/projects/embedded-weather-station.jpg",
      },
    ],
    ...overrides,
  };
}

function CartObserver() {
  const { items } = useCart();
  return <pre data-testid="cart-state">{JSON.stringify(items)}</pre>;
}

function renderDetailPage(slug = "esp32-smart-irrigation-controller") {
  return render(
    <AuthProvider>
      <CartProvider>
        <ProjectDetailPage slug={slug} />
        <CartObserver />
      </CartProvider>
    </AuthProvider>,
  );
}

describe("ProjectDetailPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockAuthUser.status = "signed-out";
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders unavailable state for invalid or missing project slug", async () => {
    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(null);
    renderDetailPage("non-existent-slug");

    expect(await screen.findByRole("heading", { name: "Project unavailable" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Explore published projects" })).toBeTruthy();
  });

  it("supports retry after repository failure", async () => {
    const spy = vi
      .spyOn(detailRepo, "loadProjectDetailFromDb")
      .mockRejectedValueOnce(new Error("Network timeout"))
      .mockResolvedValueOnce(buildFixtureProject());

    renderDetailPage();
    expect(
      await screen.findByRole("heading", { name: "Could not load project details" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(
      await screen.findByRole("heading", { name: "ESP32 Smart Irrigation Controller" }),
    ).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("updates package pricing, deliverables, delivery method fees, and cart snapshot cleanly", async () => {
    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(buildFixtureProject());
    renderDetailPage();

    expect(
      await screen.findByRole("heading", { name: "ESP32 Smart Irrigation Controller" }),
    ).toBeTruthy();

    // Defaults to available Elite edition
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹4,499");

    // Select optional hardware kit checkbox on Elite -> adds ₹2,400 kit fee -> ₹6,899 and syncs select
    const kitCheckbox = screen.getByRole("checkbox", { name: /Add optional hardware kit/i });
    fireEvent.click(kitCheckbox);
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹6,899");
    const select = screen.getByLabelText(/Delivery method/i) as HTMLSelectElement;
    expect(select.value).toBe("hybrid");
    fireEvent.change(select, { target: { value: "digital" } });
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹4,499");
    fireEvent.change(select, { target: { value: "hybrid" } });
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹6,899");

    // Switch package to Pro -> switches back to permitted digital delivery & ₹2,499 price
    fireEvent.click(screen.getByRole("radio", { name: /Pro/ }));
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹2,499");

    // Switch to Ultimate -> ₹7,999
    fireEvent.click(screen.getByRole("radio", { name: /Ultimate/ }));
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹7,999");

    // Rapid duplicate clicks only add one configuration cleanly without double-processing
    const addBtn = screen.getByRole("button", { name: /Add to Cart/i });
    fireEvent.click(addBtn);
    fireEvent.click(addBtn);

    const parsedCart = JSON.parse(screen.getByTestId("cart-state").textContent || "[]");
    expect(parsedCart).toHaveLength(1);
    expect(parsedCart[0].configuration).toMatchObject({
      packageId: "11000001-0000-4000-8000-000000000003",
      packageName: "Ultimate",
      deliveryMethod: "hybrid",
      packagePrice: 799900,
      deliveryFeePaise: 0,
      configurationTotal: 799900,
    });
  });

  it("handles subset packages and unavailable out-of-stock editions accurately", async () => {
    const project = buildFixtureProject({
      slug: "iot-water-level-monitoring-system",
      title: "IoT Water Level Monitoring System",
      packages: [
        {
          id: "pkg-pro",
          name: "Pro",
          editionRank: 1,
          pricePaise: 199900,
          shortDescription: "Digital firmware",
          deliverables: ["Source files"],
          freeRevisions: 1,
          revisionWindowDays: 14,
          supportDays: 14,
          supportSummary: "Support: 14 days.",
          deliveryEstimate: "Instant",
          isAvailable: true,
          stockStatus: "in_stock",
          allowedDeliveryMethods: ["digital"],
          deliveryFeesPaise: { digital: 0 },
          featureMatrix: {},
        },
        {
          id: "pkg-elite",
          name: "Elite",
          editionRank: 2,
          pricePaise: 349900,
          shortDescription: "Restocking",
          deliverables: ["Source files"],
          freeRevisions: 2,
          revisionWindowDays: 21,
          supportDays: 30,
          supportSummary: "Support: 30 days.",
          deliveryEstimate: "Unavailable",
          isAvailable: false,
          stockStatus: "out_of_stock",
          allowedDeliveryMethods: ["digital"],
          deliveryFeesPaise: { digital: 0 },
          featureMatrix: {},
        },
      ],
    });

    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(project);
    renderDetailPage("iot-water-level-monitoring-system");

    expect(
      await screen.findByRole("heading", { name: "IoT Water Level Monitoring System" }),
    ).toBeTruthy();

    // Only 2 radios exist (does not assume Ultimate)
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    const eliteRadio = screen.getByRole("radio", { name: /Elite/ }) as HTMLInputElement;
    expect(eliteRadio.disabled).toBe(true);
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹1,999");
  });

  it("renders broken or missing media fallback and XSS-safe URL sanitation", async () => {
    expect(detailRepo.safeMediaUrl("javascript:alert(1)")).toBeUndefined();
    expect(detailRepo.safeMediaUrl("data:text/html,<script>")).toBeUndefined();
    expect(detailRepo.safeMediaUrl("/projects/embedded-weather-station.jpg")).toBe(
      "/projects/embedded-weather-station.jpg",
    );

    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(
      buildFixtureProject({ media: [], imageId: undefined }),
    );
    renderDetailPage();

    expect(await screen.findByTestId("gallery-fallback")).toBeTruthy();
  });

  it("toggles FAQ accordions accessibly and keeps protected deliverables gated unless entitled", async () => {
    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(buildFixtureProject());
    renderDetailPage();

    expect(
      await screen.findByRole("heading", { name: "ESP32 Smart Irrigation Controller" }),
    ).toBeTruthy();

    // Security lock notice visible; zero download buttons for unauthenticated visitors
    expect(
      screen.getByText(
        "Detailed source code and build files available only with an eligible purchase.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Download/i })).toBeNull();

    // FAQ accordion accessibility
    const faqButton = screen.getByRole("button", {
      name: /What is the difference between Pro, Elite and Ultimate editions\?/i,
    });
    expect(faqButton.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(faqButton);
    expect(faqButton.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByRole("region", {
        name: /What is the difference between Pro, Elite and Ultimate editions\?/i,
      }),
    ).toBeTruthy();
  });

  it("allows entitled purchasers to trigger signed deliverable download without exposing paths", async () => {
    mockAuthUser.status = "signed-in";
    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(buildFixtureProject());
    vi.spyOn(detailRepo, "loadEntitledDeliverables").mockResolvedValueOnce([
      {
        id: "df100001-0000-4000-8000-000000000002",
        editionName: "Elite",
        fileLabel: "Component Selection BOM & Calibration Workbook (PDF)",
        fileKind: "bom",
        fileSizeBytes: 1048576,
      },
    ]);
    const dlSpy = vi.spyOn(detailRepo, "downloadProjectDeliverable").mockResolvedValueOnce();

    renderDetailPage();
    expect(
      await screen.findByText("Component Selection BOM & Calibration Workbook (PDF)"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    await waitFor(() => {
      expect(dlSpy).toHaveBeenCalledWith("df100001-0000-4000-8000-000000000002");
    });
  });

  it("supports keyboard/swipe/zoom gallery, progressive specs, state preservation, and single-image adaptation", async () => {
    // 1. Multi-image project with >5 specs
    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(
      buildFixtureProject({
        technicalSpecs: [
          { label: "Controller", value: "ESP32" },
          { label: "Connectivity", value: "Wi-Fi" },
          { label: "Software", value: "Arduino IDE" },
          { label: "Sensors", value: "Capacitive moisture probe" },
          { label: "Power", value: "5V USB / 12V pump" },
          { label: "Enclosure", value: "IP54 project box" },
        ],
      }),
    );
    const { unmount } = renderDetailPage();

    expect(
      await screen.findByRole("heading", { level: 1, name: "ESP32 Smart Irrigation Controller" }),
    ).toBeTruthy();

    // Removed marketing filler strips & consolidated deliverables + requirements
    expect(screen.queryByTestId("project-quick-spec")).toBeNull();
    expect(screen.queryByText("Bench-tested prototype")).toBeNull();
    expect(screen.getByTestId("buyer-assurance")).toBeTruthy();
    expect(screen.getByText("30-day implementation guidance")).toBeTruthy();
    expect(screen.getByRole("link", { name: "See edition comparison" }).getAttribute("href")).toBe(
      "#compare-editions",
    );
    expect(screen.getByRole("heading", { level: 3, name: "What you get (Elite)" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "Deliverables & requirements" }),
    ).toBeTruthy();
    const notesBtn = screen.getByRole("button", { name: "Compatibility & exclusions" });
    fireEvent.click(notesBtn);
    expect(screen.getByText("Works with ESP32 development boards.")).toBeTruthy();

    // Progressive disclosure when specs > 5
    const specToggle = screen.getByRole("button", { name: "Show all 6 specifications" });
    expect(screen.queryByText("Enclosure")).toBeNull();
    fireEvent.click(specToggle);
    expect(screen.getByText("Enclosure")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show fewer specifications" })).toBeTruthy();

    // Gallery: object-contain, keyboard arrows, touch swipe, fullscreen zoom
    const mainStage = screen.getByTestId("gallery-main-stage");
    const mainImg = mainStage.querySelector("img") as HTMLImageElement;
    expect(mainImg.className).toContain("object-contain");
    expect(screen.getByText("1 / 2")).toBeTruthy();

    fireEvent.keyDown(mainStage, { key: "ArrowRight" });
    expect(screen.getByText("2 / 2")).toBeTruthy();

    fireEvent.touchStart(mainStage, { touches: [{ clientX: 260, clientY: 120 }] });
    fireEvent.touchEnd(mainStage, { changedTouches: [{ clientX: 120, clientY: 125 }] });
    expect(screen.getByText("1 / 2")).toBeTruthy();

    // Select Ultimate edition then inspect fullscreen zoom and ensure edition state stays intact
    fireEvent.click(screen.getByRole("radio", { name: /Ultimate/ }));
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹7,999");

    fireEvent.click(screen.getByRole("button", { name: /Inspect .* fullscreen/i }));
    const zoomBtn = screen.getByRole("button", { name: /Zoom in on project image/i });
    fireEvent.click(zoomBtn);
    expect(screen.getByRole("button", { name: /Reset image zoom/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close image preview" }));
    expect(screen.getByTestId("selected-package-price").textContent).toBe("₹7,999");

    // Sticky nav arrow-key accessibility across streamlined sections
    const nav = screen.getByTestId("section-sticky-nav");
    const overviewLink = nav.querySelector('a[href="#overview"]') as HTMLAnchorElement;
    const specLink = nav.querySelector('a[href="#specifications"]') as HTMLAnchorElement;
    overviewLink.focus();
    fireEvent.keyDown(overviewLink, { key: "ArrowRight" });
    expect(document.activeElement).toBe(specLink);

    unmount();

    // 2. Single-image project with empty specs adapts without duplicate thumbnails or prev/next arrows
    vi.spyOn(detailRepo, "loadProjectDetailFromDb").mockResolvedValueOnce(
      buildFixtureProject({
        slug: "smart-greenhouse-monitoring-system",
        deliveryType: "digital",
        technicalSpecs: [],
        media: [
          {
            id: "single-m1",
            imageUrl: "/projects/iot-smart-energy-monitor.jpg",
            altText: "Single unit photo",
            caption: "Single unit",
            focusPosition: "50% 50%",
            sortOrder: 1,
            isPrimary: true,
          },
        ],
      }),
    );
    renderDetailPage("smart-greenhouse-monitoring-system");

    expect(
      await screen.findByRole("heading", { level: 1, name: "ESP32 Smart Irrigation Controller" }),
    ).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Project gallery thumbnails" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Next project image" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Previous project image" })).toBeNull();
  });
});
