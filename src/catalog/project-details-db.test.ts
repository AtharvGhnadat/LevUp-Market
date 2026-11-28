// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import {
  assumeCustomer,
  migrateTestDatabase,
  testDatabase,
} from "../../test-support/customer-database";

const ALICE = "d1000000-0000-4000-8000-000000000001";
const BOB = "d1000000-0000-4000-8000-000000000002";

const db = testDatabase();

describe("Product details database migration, package architecture & RLS", () => {
  beforeAll(async () => {
    await migrateTestDatabase(db);
  }, 30_000);

  it("seeds DB-backed projects, packages, media, FAQs, and delivery methods cleanly", async () => {
    const projects = await db.query<{ slug: string; is_published: boolean }>(
      "SELECT slug, is_published FROM public.projects WHERE id LIKE 'PRJ-%' ORDER BY recommended_rank",
    );
    expect(projects.rows.map((row) => row.slug)).toEqual([
      "esp32-smart-irrigation-controller",
      "esp32-weather-monitoring-station",
      "smart-greenhouse-monitoring-system",
      "iot-water-level-monitoring-system",
      "autonomous-line-follower-robot",
    ]);

    const greenhousePackages = await db.query<{ name: string; price_paise: number }>(
      "SELECT name, price_paise FROM public.project_packages WHERE project_id = 'PRJ-GRN-03' ORDER BY edition_rank",
    );
    expect(greenhousePackages.rows.map((r) => r.name)).toEqual(["Pro", "Elite"]);

    const waterLevelUnavailable = await db.query<{
      name: string;
      is_available: boolean;
      stock_status: string;
    }>(
      "SELECT name, is_available, stock_status FROM public.project_packages WHERE project_id = 'PRJ-WTR-04' AND name = 'Elite'",
    );
    expect(waterLevelUnavailable.rows[0]).toEqual({
      name: "Elite",
      is_available: false,
      stock_status: "out_of_stock",
    });

    const deliveryMethods = await db.query<{ code: string }>(
      "SELECT code FROM public.delivery_methods ORDER BY sort_order",
    );
    expect(deliveryMethods.rows.map((r) => r.code)).toEqual(["digital", "physical_kit", "hybrid"]);
  });

  it("enforces entitlement checks and protects object_path from unentitled or anonymous callers", async () => {
    await db.exec("reset role");
    await db.query(
      "INSERT INTO auth.users(id, email) VALUES ($1, 'alice@example.invalid'), ($2, 'bob@example.invalid')",
      [ALICE, BOB],
    );

    await db.exec("set role anon");
    await expect(db.query("SELECT id FROM public.project_deliverable_files")).rejects.toThrow(
      /permission denied/i,
    );
    await expect(
      db.query(
        "SELECT public.authorize_project_deliverable('df100001-0000-4000-8000-000000000001')",
      ),
    ).rejects.toThrow(/permission denied/i);

    await db.exec("reset role");
    // Pending order grants NO access
    await db.query(
      "INSERT INTO public.orders(id, user_id, status, subtotal_paise, total_paise) VALUES ('LU-PEND-1', $1, 'pending_payment', 449900, 449900)",
      [ALICE],
    );
    await db.exec(
      "INSERT INTO public.order_items(order_id, project_id, package_name, package_price_paise, item_total_paise) VALUES ('LU-PEND-1', 'PRJ-IRR-01', 'Elite', 449900, 449900)",
    );

    await assumeCustomer(db, ALICE);
    const pendingFiles = await db.query(
      "SELECT id, file_label FROM public.project_deliverable_files",
    );
    expect(pendingFiles.rows).toHaveLength(0);
    await expect(
      db.query(
        "SELECT public.authorize_project_deliverable('df100001-0000-4000-8000-000000000001')",
      ),
    ).rejects.toThrow(/File unavailable/);

    await db.exec("reset role");
    // Paid Elite order unlocks Pro + Elite deliverables for buyer Alice only (never Ultimate, never Bob)
    await db.query(
      "INSERT INTO public.orders(id, user_id, status, subtotal_paise, total_paise) VALUES ('LU-PAID-1', $1, 'paid', 449900, 449900)",
      [ALICE],
    );
    await db.exec(
      "INSERT INTO public.order_items(order_id, project_id, package_id, package_name, package_price_paise, item_total_paise) VALUES ('LU-PAID-1', 'PRJ-IRR-01', '11000001-0000-4000-8000-000000000002', 'Elite', 449900, 449900)",
    );

    await assumeCustomer(db, ALICE);
    const aliceFiles = await db.query<{ edition_name: string }>(
      "SELECT id, edition_name, file_label FROM public.project_deliverable_files WHERE project_id = 'PRJ-IRR-01' ORDER BY edition_name",
    );
    expect(aliceFiles.rows.map((r) => r.edition_name).sort()).toEqual(["Elite", "Pro"]);

    const authz = await db.query<{ path: string }>(
      "SELECT public.authorize_project_deliverable('df100001-0000-4000-8000-000000000002') AS path",
    );
    expect(authz.rows[0].path).toBe(
      "projects/esp32-smart-irrigation-controller/elite-bom-calibration.pdf",
    );

    await expect(
      db.query(
        "SELECT public.authorize_project_deliverable('df100001-0000-4000-8000-000000000003')",
      ),
    ).rejects.toThrow(/File unavailable/);

    await expect(db.query("SELECT * FROM private.project_deliverable_objects")).rejects.toThrow();

    await assumeCustomer(db, BOB);
    const bobFiles = await db.query("SELECT id FROM public.project_deliverable_files");
    expect(bobFiles.rows).toHaveLength(0);
    await expect(
      db.query(
        "SELECT public.authorize_project_deliverable('df100001-0000-4000-8000-000000000001')",
      ),
    ).rejects.toThrow(/File unavailable/);

    await db.exec("reset role");
  });

  it("validates checkout selection authoritatively including edition availability, delivery fees, and snapshots", async () => {
    await assumeCustomer(db, ALICE);
    const valid = await db.query<{
      result: {
        subtotalPaise: number;
        items: Array<{
          packageName: string;
          deliveryMethod: string;
          unitPricePaise: number;
          deliveryFeePaise: number;
          lineTotalPaise: number;
          packageSnapshot: { editionName: string; supportDays: number };
        }>;
      };
    }>("SELECT public.validate_project_selection($1::jsonb) AS result", [
      JSON.stringify([
        {
          projectSlug: "esp32-smart-irrigation-controller",
          packageId: "11000001-0000-4000-8000-000000000002",
          deliveryMethod: "hybrid",
        },
      ]),
    ]);

    expect(valid.rows[0].result.subtotalPaise).toBe(449900 + 240000);
    expect(valid.rows[0].result.items[0].packageSnapshot.editionName).toBe("Elite");
    expect(valid.rows[0].result.items[0].packageSnapshot.supportDays).toBe(30);

    await expect(
      db.query("SELECT public.validate_project_selection($1::jsonb)", [
        JSON.stringify([
          {
            projectSlug: "iot-water-level-monitoring-system",
            packageId: "14000004-0000-4000-8000-000000000002",
            deliveryMethod: "digital",
          },
        ]),
      ]),
    ).rejects.toThrow(/currently unavailable/);

    await expect(
      db.query("SELECT public.validate_project_selection($1::jsonb)", [
        JSON.stringify([
          {
            projectSlug: "esp32-smart-irrigation-controller",
            packageId: "11000001-0000-4000-8000-000000000001",
            deliveryMethod: "physical_kit",
          },
        ]),
      ]),
    ).rejects.toThrow(/delivery method is unavailable/);

    await expect(
      db.query("SELECT public.validate_project_selection($1::jsonb)", [
        JSON.stringify([
          {
            projectSlug: "esp32-smart-irrigation-controller",
            packageId: "12000002-0000-4000-8000-000000000001",
            deliveryMethod: "digital",
          },
        ]),
      ]),
    ).rejects.toThrow(/does not belong to this project/);

    await db.exec("reset role");
  });
});
