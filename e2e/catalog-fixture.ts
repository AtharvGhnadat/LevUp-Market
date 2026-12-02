import type { Page } from "@playwright/test";

export const catalogFixture = Array.from({ length: 9 }, (_, index) => ({
  id: `test-${index + 1}`,
  slug: `test-project-${index + 1}`,
  title:
    [
      "ESP32 sensor",
      "Distributed sensor network for monitoring greenhouse equipment and processing offline telemetry",
    ][index] ?? `Controller ${index + 1}`,
  summary:
    index === 0
      ? "A compact sensor."
      : "A detailed project description that should take more than two lines in the narrowest card when space is limited.",
  project_type: index === 8 ? "built-on-order" : "ready-made",
  delivery_type: index < 4 ? "digital" : "hybrid",
  difficulty: "intermediate",
  technologies: index === 0 ? [] : ["ESP32", "C++", "Telemetry systems", "Serial"],
  deliverables: ["source-code"],
  customizable: index === 0,
  starting_price_paise: index === 1 ? 0 : 30000 - index * 1800,
  project_packages:
    index === 0
      ? [
          {
            id: "test-package",
            name: "Basic",
            price_paise: 12345,
            short_description: "Includes source code and setup notes.",
            deliverables: ["source-code"],
            support_days: 14,
            free_revisions: 1,
            revision_window_days: 7,
          },
        ]
      : [],
  created_at: `2026-11-${String(index + 10).padStart(2, "0")}`,
  categories:
    index < 4
      ? {
          slug: "iot-systems",
          name: "IoT Systems",
          image_id: index === 1 ? "photo-test-unavailable" : "cat-iot",
          display_order: 1,
        }
      : {
          slug: "robotics",
          name: "Robotics",
          image_id: "cat-robotics",
          display_order: 2,
        },
}));

export const richDetailProjects = [
  {
    id: "PRJ-IRR-01",
    slug: "esp32-smart-irrigation-controller",
    title: "ESP32 Smart Irrigation Controller",
    summary:
      "A Wi-Fi enabled irrigation controller built with ESP32 that monitors soil moisture and automates watering based on real-time readings. Ideal for small farms, home gardens and academic/industry prototyping.",
    project_type: "built-on-order",
    delivery_type: "hybrid",
    difficulty: "intermediate",
    technologies: ["ESP32", "Soil moisture monitoring", "Wi-Fi", "C++"],
    deliverables: ["Source files", "Setup documentation", "Implementation guidance"],
    customizable: true,
    starting_price_paise: 249900,
    primary_image_url: "/projects/embedded-weather-station.jpg",
    overview_paragraphs: [
      "The ESP32 Smart Irrigation Controller is an IoT-based project that monitors soil moisture and controls irrigation automatically. It uses an ESP32 controller with a soil moisture sensor to make watering decisions and can be accessed over Wi-Fi for real-time status and control.",
      "This project is a practical, modifiable solution for smart farming, garden automation and academic IoT applications, with well-structured files and documentation to help you set it up and adapt it to your needs.",
    ],
    what_it_does: [
      {
        title: "Monitors soil moisture",
        description: "Reads calibrated moisture probe levels at configurable intervals.",
        icon: "droplets",
      },
      {
        title: "Automates irrigation",
        description: "Controls a water pump or solenoid valve based on target moisture thresholds.",
        icon: "cog",
      },
      {
        title: "Wi-Fi connectivity",
        description: "Access live telemetry, pump state, and manual override over a local network.",
        icon: "wifi",
      },
      {
        title: "Suitable for real use cases",
        description:
          "Engineered for home gardens, small farms, and deployable academic prototypes.",
        icon: "sprout",
      },
    ],
    technical_specs: [
      { label: "Controller", value: "ESP32 (Wi-Fi enabled dual-core microcontroller)" },
      { label: "Connectivity", value: "Wi-Fi (2.4 GHz 802.11 b/g/n) with local web dashboard" },
      { label: "Software environment", value: "Arduino IDE / PlatformIO compatible firmware" },
      {
        label: "Required components",
        value:
          "ESP32 DevKit, capacitive soil moisture sensor, 5V relay module, 5V/12V water pump or solenoid valve",
      },
      {
        label: "Application",
        value: "Smart agriculture, greenhouse garden automation, telemetry evaluation",
      },
      {
        label: "Requirements",
        value: "Basic familiarity with Arduino IDE and low-voltage breadboard/relay wiring",
      },
    ],
    comparison_features: [
      { label: "Project source files (complete)", featureKey: "sourceFiles" },
      { label: "Setup documentation", featureKey: "setupDocs" },
      { label: "Implementation guidance", featureKey: "implementationGuidance" },
      { label: "Component selection guide", featureKey: "componentGuide" },
      { label: "Application customization notes", featureKey: "customizationNotes" },
      { label: "Optional hardware (if selected)", featureKey: "optionalHardware" },
    ],
    delivery_summary: [
      {
        title: "Digital files",
        description:
          "Project source files, configuration templates, and supporting assets based on your selected edition.",
        icon: "folder",
      },
      {
        title: "Documentation",
        description:
          "Step-by-step wiring guide, pin mapping tables, calibration checklist, and usage instructions.",
        icon: "book",
      },
      {
        title: "Project assistance",
        description:
          "Dedicated technical walkthroughs and practical support for initial bring-up and threshold tuning.",
        icon: "headphones",
      },
    ],
    security_notice:
      "Detailed source code and build files available only with an eligible purchase.",
    requirements: [
      "Basic understanding of microcontrollers (ESP32 / Arduino ecosystem).",
      "Arduino IDE or VS Code with PlatformIO installed on your computer.",
      "5V/12V bench supply or USB power adapter for pump actuation stages.",
    ],
    compatibility: [
      "Works with standard ESP32 DevKit V1 and ESP32-WROOM development boards.",
      "Compatible with capacitive soil moisture sensors and optocoupler relay boards.",
      "Tooling tested on Windows 11, macOS, and Ubuntu Linux.",
    ],
    exclusions: [
      "Not a consumer plug-and-play appliance; user assembly required unless hardware kit selected.",
      "Field plumbing, PVC piping, and outdoor weatherproof trench installation are not included.",
      "Hosted cloud subscription and mobile app store publishing require custom development scope.",
    ],
    customization_summary:
      "Need changes to this project (features, hardware, or integration)? We can customize it for your application.",
    created_at: "2026-11-20",
    categories: {
      slug: "iot-systems",
      name: "IoT Systems",
      image_id: "cat-iot",
      display_order: 1,
    },
    project_packages: [
      {
        id: "11000001-0000-4000-8000-000000000001",
        name: "Pro",
        edition_rank: 1,
        price_paise: 249900,
        short_description: "Pro edition source and docs",
        deliverables: ["Source files", "Setup documentation", "Implementation guidance"],
        free_revisions: 1,
        revision_window_days: 14,
        support_days: 14,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Instant digital access",
        support_summary: "Support: 14 days. Included revisions: 1 within 14 days.",
        allowed_delivery_methods: ["digital"],
        delivery_fees_paise: { digital: 0 },
        feature_matrix: {
          sourceFiles: true,
          setupDocs: true,
          implementationGuidance: true,
          componentGuide: false,
          customizationNotes: false,
          optionalHardware: false,
        },
        footnote: null,
      },
      {
        id: "11000001-0000-4000-8000-000000000002",
        name: "Elite",
        edition_rank: 2,
        price_paise: 449900,
        short_description: "Complete engineering files + component guide",
        deliverables: [
          "Source files",
          "Setup documentation",
          "Implementation guidance",
          "Component selection guide",
          "Application customization notes",
        ],
        free_revisions: 2,
        revision_window_days: 21,
        support_days: 30,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Digital: instant · Hardware kit: 3–5 business days",
        support_summary: "Support: 30 days. Included revisions: 2 within 21 days.",
        allowed_delivery_methods: ["digital", "hybrid"],
        delivery_fees_paise: { digital: 0, hybrid: 240000 },
        feature_matrix: {
          sourceFiles: true,
          setupDocs: true,
          implementationGuidance: true,
          componentGuide: true,
          customizationNotes: true,
          optionalHardware: "Optional",
        },
        footnote:
          "*Hardware is provided for a standard configuration. Final components may vary based on availability.",
      },
      {
        id: "11000001-0000-4000-8000-000000000003",
        name: "Ultimate",
        edition_rank: 3,
        price_paise: 799900,
        short_description: "Full bundle + hardware kit",
        deliverables: [
          "Source files",
          "Setup documentation",
          "Implementation guidance",
          "Component selection guide",
          "Pre-tested ESP32 & sensor hardware kit*",
        ],
        free_revisions: 3,
        revision_window_days: 30,
        support_days: 45,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Hardware dispatch within 48 hours",
        support_summary: "Support: 45 days. Included revisions: 3 within 30 days.",
        allowed_delivery_methods: ["hybrid", "physical_kit"],
        delivery_fees_paise: { hybrid: 0, physical_kit: 0 },
        feature_matrix: {
          sourceFiles: true,
          setupDocs: true,
          implementationGuidance: true,
          componentGuide: true,
          customizationNotes: true,
          optionalHardware: "Included*",
        },
        footnote:
          "*Hardware is provided for a standard configuration. Final components may vary based on availability.",
      },
    ],
    project_media: [
      {
        id: "21000001-0000-4000-8000-000000000001",
        image_url: "/projects/embedded-weather-station.jpg",
        alt_text: "ESP32 smart irrigation hardware controller connected to soil moisture probe",
        caption: "Controller and moisture probe bench assembly",
        sort_order: 1,
        is_primary: true,
      },
      {
        id: "21000001-0000-4000-8000-000000000002",
        image_url: "/workbench/engineering-workbench.jpg",
        alt_text: "Relay driver and ESP32 development module close-up",
        caption: "Relay stage close-up",
        sort_order: 2,
        is_primary: false,
      },
      {
        id: "21000001-0000-4000-8000-000000000003",
        image_url: "/projects/iot-smart-energy-monitor.jpg",
        alt_text: "Telemetry wiring and power instrumentation test setup",
        caption: "Sensor instrumentation bench",
        sort_order: 3,
        is_primary: false,
      },
      {
        id: "21000001-0000-4000-8000-000000000004",
        image_url: "/workbench/engineering-hardware.png",
        alt_text: "Included hardware kit components and layout",
        caption: "Hardware kit component overview",
        sort_order: 4,
        is_primary: false,
      },
    ],
    project_faqs: [
      {
        id: "31000001-0000-4000-8000-000000000001",
        question: "What is the difference between Pro, Elite and Ultimate editions?",
        answer:
          "Pro includes firmware source files and setup docs; Elite adds BOM and customization notes; Ultimate bundles pre-tested hardware.",
        sort_order: 1,
      },
      {
        id: "31000001-0000-4000-8000-000000000002",
        question: "Do I get the source code with the project?",
        answer:
          "Yes, every edition provides complete commented firmware source inside your workspace after purchase.",
        sort_order: 2,
      },
      {
        id: "31000001-0000-4000-8000-000000000003",
        question: "Can I get the hardware along with the project?",
        answer: "Yes, select Elite with Digital deliverables + Hardware kit, or choose Ultimate.",
        sort_order: 3,
      },
      {
        id: "31000001-0000-4000-8000-000000000004",
        question: "Can I customize this project for my specific use case?",
        answer: "Yes, submit a customization inquiry anytime via the Request customization link.",
        sort_order: 4,
      },
      {
        id: "31000001-0000-4000-8000-000000000005",
        question: "What kind of support is provided after purchase?",
        answer: "Includes 14 to 45 days of setup guidance depending on selected edition.",
        sort_order: 5,
      },
    ],
  },
  {
    id: "PRJ-WTH-02",
    slug: "esp32-weather-monitoring-station",
    title: "ESP32 Weather Monitoring Station",
    summary: "Monitor temperature, humidity and environmental data with an ESP32-based IoT setup.",
    project_type: "ready-made",
    delivery_type: "hybrid",
    difficulty: "beginner",
    technologies: ["ESP32", "BME280", "MQTT"],
    deliverables: ["Firmware bundle", "Wiring schematic"],
    customizable: true,
    starting_price_paise: 219900,
    primary_image_url: "/projects/embedded-weather-station.jpg",
    overview_paragraphs: ["Synchronized environmental telemetry node using BME280 sensors."],
    what_it_does: [],
    technical_specs: [],
    comparison_features: [],
    delivery_summary: [],
    security_notice:
      "Detailed source code and build files available only with an eligible purchase.",
    requirements: [],
    compatibility: [],
    exclusions: [],
    customization_summary:
      "Need changes to this project? We can customize it for your application.",
    created_at: "2026-11-21",
    categories: { slug: "iot-systems", name: "IoT Systems", image_id: "cat-iot", display_order: 1 },
    project_packages: [
      {
        id: "12000002-0000-4000-8000-000000000001",
        name: "Pro",
        edition_rank: 1,
        price_paise: 219900,
        short_description: "Pro edition",
        deliverables: ["Source files", "Setup documentation"],
        free_revisions: 1,
        revision_window_days: 14,
        support_days: 14,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Instant digital access",
        support_summary: "Support: 14 days. Included revisions: 1 within 14 days.",
        allowed_delivery_methods: ["digital"],
        delivery_fees_paise: { digital: 0 },
        feature_matrix: { sourceFiles: true, setupDocs: true },
        footnote: null,
      },
    ],
    project_media: [
      {
        id: "22000002-0000-4000-8000-000000000001",
        image_url: "/projects/embedded-weather-station.jpg",
        alt_text: "Weather station outdoor node",
        caption: "Outdoor sensor node",
        sort_order: 1,
        is_primary: true,
      },
      {
        id: "22000002-0000-4000-8000-000000000002",
        image_url: "/workbench/engineering-workbench.jpg",
        alt_text: "BME280 wiring close-up",
        caption: "Sensor wiring harness",
        sort_order: 2,
        is_primary: false,
      },
      {
        id: "22000002-0000-4000-8000-000000000003",
        image_url: "/projects/iot-smart-energy-monitor.jpg",
        alt_text: "Telemetry instrumentation rig",
        caption: "Telemetry benchmark",
        sort_order: 3,
        is_primary: false,
      },
      {
        id: "22000002-0000-4000-8000-000000000004",
        image_url: "/workbench/engineering-hardware.png",
        alt_text: "Packaged ESP32 kit components",
        caption: "Packaged kit",
        sort_order: 4,
        is_primary: false,
      },
    ],
    project_faqs: [],
  },
  {
    id: "PRJ-GRN-03",
    slug: "smart-greenhouse-monitoring-system",
    title: "Smart Greenhouse Monitoring System",
    summary:
      "A sensor-based monitoring project for temperature, humidity and plant environment insights.",
    project_type: "customizable",
    delivery_type: "digital",
    difficulty: "intermediate",
    technologies: ["ESP32", "WebSockets", "I2C"],
    deliverables: ["Source files", "Calibration guide"],
    customizable: true,
    starting_price_paise: 279900,
    primary_image_url: "/projects/iot-smart-energy-monitor.jpg",
    overview_paragraphs: ["Closed-loop microclimate controller for greenhouse bays."],
    what_it_does: [],
    technical_specs: [],
    comparison_features: [{ label: "Project source files (complete)", featureKey: "sourceFiles" }],
    delivery_summary: [],
    security_notice:
      "Detailed source code and build files available only with an eligible purchase.",
    requirements: [],
    compatibility: [],
    exclusions: [],
    customization_summary: "Need changes to this project? Request custom greenhouse scaling.",
    created_at: "2026-11-22",
    categories: { slug: "iot-systems", name: "IoT Systems", image_id: "cat-iot", display_order: 1 },
    project_packages: [
      {
        id: "13000003-0000-4000-8000-000000000001",
        name: "Pro",
        edition_rank: 1,
        price_paise: 279900,
        short_description: "Pro edition",
        deliverables: ["Source files", "Setup documentation"],
        free_revisions: 1,
        revision_window_days: 14,
        support_days: 14,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Instant digital access",
        support_summary: "Support: 14 days.",
        allowed_delivery_methods: ["digital"],
        delivery_fees_paise: { digital: 0 },
        feature_matrix: { sourceFiles: true },
        footnote: null,
      },
      {
        id: "13000003-0000-4000-8000-000000000002",
        name: "Elite",
        edition_rank: 2,
        price_paise: 489900,
        short_description: "Elite edition",
        deliverables: ["Source files", "Setup documentation", "VPD calibration guide"],
        free_revisions: 2,
        revision_window_days: 30,
        support_days: 30,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Instant digital access",
        support_summary: "Support: 30 days.",
        allowed_delivery_methods: ["digital"],
        delivery_fees_paise: { digital: 0 },
        feature_matrix: { sourceFiles: true },
        footnote: null,
      },
    ],
    project_media: [
      {
        id: "23000003-0000-4000-8000-000000000001",
        image_url: "/projects/iot-smart-energy-monitor.jpg",
        alt_text: "Greenhouse controller",
        caption: "Greenhouse controller",
        sort_order: 1,
        is_primary: true,
      },
    ],
    project_faqs: [],
  },
  {
    id: "PRJ-WTR-04",
    slug: "iot-water-level-monitoring-system",
    title: "IoT Water Level Monitoring System",
    summary: "Monitor water tank levels remotely using ESP32 with real-time updates over Wi-Fi.",
    project_type: "ready-made",
    delivery_type: "hybrid",
    difficulty: "beginner",
    technologies: ["ESP32", "JSN-SR04T", "Wi-Fi"],
    deliverables: ["Firmware bundle", "Wiring schematic"],
    customizable: false,
    starting_price_paise: 199900,
    primary_image_url: "/projects/iot-smart-energy-monitor.jpg",
    overview_paragraphs: ["Non-contact ultrasonic tank telemetry and dry-run pump interlock."],
    what_it_does: [],
    technical_specs: [],
    comparison_features: [],
    delivery_summary: [],
    security_notice:
      "Detailed source code and build files available only with an eligible purchase.",
    requirements: [],
    compatibility: [],
    exclusions: [],
    customization_summary: "Customizations can be scoped via request.",
    created_at: "2026-11-23",
    categories: { slug: "iot-systems", name: "IoT Systems", image_id: "cat-iot", display_order: 1 },
    project_packages: [
      {
        id: "14000004-0000-4000-8000-000000000001",
        name: "Pro",
        edition_rank: 1,
        price_paise: 199900,
        short_description: "Pro edition",
        deliverables: ["Source files"],
        free_revisions: 1,
        revision_window_days: 14,
        support_days: 14,
        is_available: true,
        stock_status: "in_stock",
        delivery_estimate: "Instant digital access",
        support_summary: "Support: 14 days.",
        allowed_delivery_methods: ["digital"],
        delivery_fees_paise: { digital: 0 },
        feature_matrix: {},
        footnote: null,
      },
      {
        id: "14000004-0000-4000-8000-000000000002",
        name: "Elite",
        edition_rank: 2,
        price_paise: 349900,
        short_description: "Out of stock temporarily",
        deliverables: ["Source files"],
        free_revisions: 2,
        revision_window_days: 21,
        support_days: 30,
        is_available: false,
        stock_status: "out_of_stock",
        delivery_estimate: "Temporarily unavailable",
        support_summary: "Support: 30 days.",
        allowed_delivery_methods: ["digital"],
        delivery_fees_paise: { digital: 0 },
        feature_matrix: {},
        footnote: null,
      },
      {
        id: "14000004-0000-4000-8000-000000000003",
        name: "Ultimate",
        edition_rank: 3,
        price_paise: 649900,
        short_description: "Includes ultrasonic hardware kit",
        deliverables: ["Source files", "Waterproof kit"],
        free_revisions: 2,
        revision_window_days: 30,
        support_days: 45,
        is_available: true,
        stock_status: "limited",
        delivery_estimate: "3 business days",
        support_summary: "Support: 45 days.",
        allowed_delivery_methods: ["hybrid"],
        delivery_fees_paise: { hybrid: 0 },
        feature_matrix: {},
        footnote: null,
      },
    ],
    project_media: [],
    project_faqs: [],
  },
];

export async function mockCatalog(page: Page, rows = catalogFixture) {
  await page.route("**/rest/v1/delivery_methods*", async (route) => {
    await route.fulfill({
      json: [
        {
          code: "digital",
          label: "Digital deliverables (recommended)",
          short_label: "Digital deliverables",
          description:
            "Instant signed access to licensed edition files, documentation, and setup guidance after order confirmation.",
          requires_shipping_address: false,
          sort_order: 1,
        },
        {
          code: "physical_kit",
          label: "Tested hardware kit (courier dispatch)",
          short_label: "Hardware kit",
          description:
            "Pre-verified hardware components packed and dispatched with tracked courier delivery.",
          requires_shipping_address: true,
          sort_order: 2,
        },
        {
          code: "hybrid",
          label: "Digital deliverables + Hardware kit",
          short_label: "Digital + Hardware kit",
          description:
            "Immediate digital downloads plus tested hardware components dispatched together.",
          requires_shipping_address: true,
          sort_order: 3,
        },
      ],
    });
  });

  await page.route("**/rest/v1/projects?*", async (route) => {
    const { searchParams } = new URL(route.request().url());
    if (searchParams.get("is_published") !== "eq.true") {
      await route.fulfill({
        status: 400,
        json: { message: "Expected explicit published filtering" },
      });
      return;
    }

    const idFilter = searchParams.get("id");
    if (idFilter?.startsWith("neq.")) {
      const currentId = idFilter.slice(4);
      const relatedPool = richDetailProjects.filter((item) => item.id !== currentId);
      await route.fulfill({
        json:
          relatedPool.length > 0
            ? relatedPool
            : rows.filter((item) => item.id !== currentId).slice(0, 3),
      });
      return;
    }

    const slug = searchParams.get("slug");
    if (slug) {
      const project =
        rows.find((row) => slug === `eq.${row.slug}`) ??
        richDetailProjects.find((row) => slug === `eq.${row.slug}`);
      await route.fulfill({
        json: project ? [project] : [],
      });
      return;
    }

    const offset = Number(searchParams.get("offset") ?? 0);
    const limit = Number(searchParams.get("limit") ?? 200);
    const batch = rows.slice(offset, offset + limit);
    await route.fulfill({
      json: batch,
      headers: {
        "content-range": batch.length
          ? `${offset}-${offset + batch.length - 1}/${rows.length}`
          : `*/${rows.length}`,
      },
    });
  });
}
