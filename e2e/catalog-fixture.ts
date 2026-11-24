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

export async function mockCatalog(page: Page, rows = catalogFixture) {
  await page.route("**/rest/v1/projects?*", async (route) => {
    const { searchParams } = new URL(route.request().url());
    if (searchParams.get("is_published") !== "eq.true") {
      await route.fulfill({
        status: 400,
        json: { message: "Expected explicit published filtering" },
      });
      return;
    }

    const slug = searchParams.get("slug");
    if (slug) {
      const project = rows.find((row) => slug === `eq.${row.slug}`);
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
