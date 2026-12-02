// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  assumeCustomer,
  migrateTestDatabase,
  testDatabase,
} from "../../test-support/customer-database";
import type { Quote, Selection } from "../../supabase/functions/_shared/commerce-types";

const database = testDatabase();
const owner = "ed010000-0000-4000-8000-000000000001";
const stranger = "ed010000-0000-4000-8000-000000000002";
const shipping = {
  recipient: "Sample Student",
  phone: "9876500000",
  pin: "411001",
  line1: "Example Road",
  city: "Pune",
  region: "Maharashtra",
  country: "IN",
};
let digital: Selection;
let hybrid: Selection;
let lowerFile: string;
let higherFile: string;

async function quote(items: Selection[], pin: string | null = null) {
  const { rows } = await database.query<{ value: Quote }>(
    "select public.commerce_quote($1,$2) value",
    [JSON.stringify(items), pin],
  );
  return rows[0].value;
}
async function create(items: Selection[], price: Quote, address: typeof shipping | null = null) {
  const { rows } = await database.query<{ value: { orderId: string; existing: boolean } }>(
    "select public.commerce_create_order($1,'sandbox',$2,$3,$4,$5,$6,$6) value",
    [
      owner,
      JSON.stringify(items),
      address?.pin ?? null,
      JSON.stringify(price),
      JSON.stringify({
        name: "Sample Student",
        email: "sample@example.invalid",
        phone: "9876500000",
      }),
      address ? JSON.stringify(address) : null,
    ],
  );
  return rows[0].value;
}
async function currentAttempt(orderId: string) {
  const { rows } = await database.query<{ id: string }>(
    "select id from public.checkout_attempts where order_id=$1 order by created_at desc limit 1",
    [orderId],
  );
  return rows[0].id;
}
async function apply(
  attempt: string,
  event: string,
  state: string,
  total: number,
  paymentId: string | null = null,
) {
  return database.query("select public.commerce_apply_payment($1,$2,$3,$4,$5,'INR','{}')", [
    attempt,
    event,
    state,
    paymentId,
    total,
  ]);
}

beforeAll(async () => {
  await migrateTestDatabase(database);
  await database.query(
    "insert into auth.users(id,email) values($1,'sample@example.invalid'),($2,'other@example.invalid')",
    [owner, stranger],
  );
  const rows = (
    await database.query<{ slug: string; id: string; project_id: string }>(`
    select p.slug,pp.id,p.id project_id from public.project_packages pp join public.projects p on p.id=pp.project_id
    where p.is_published and pp.is_available and pp.stock_status<>'out_of_stock' and pp.name='Elite'
      and 'digital'=any(pp.allowed_delivery_methods) and 'hybrid'=any(pp.allowed_delivery_methods)
      and pp.delivery_fees_paise ? 'hybrid'
    order by p.slug limit 2`)
  ).rows;
  expect(rows.length).toBe(2);
  digital = { projectSlug: rows[0].slug, packageId: rows[0].id, deliveryMethod: "digital" };
  hybrid = { projectSlug: rows[1].slug, packageId: rows[1].id, deliveryMethod: "hybrid" };
  const files = (
    await database.query<{ id: string; edition_name: string }>(
      "select id,edition_name from public.project_deliverable_files where project_id=$1 and is_active order by file_label",
      [rows[1].project_id],
    )
  ).rows;
  lowerFile = files.find((file) => file.edition_name === "Pro")!.id;
  higherFile = files.find((file) => file.edition_name === "Ultimate")!.id;
  await database.query(
    `insert into private.project_deliverable_objects (deliverable_id,object_path)
    select id,'fixture/'||id::text||'.zip' from public.project_deliverable_files
    where project_id in ($1,$2) and is_active on conflict (deliverable_id) do nothing`,
    [rows[0].project_id, rows[1].project_id],
  );
}, 30_000);
afterAll(async () => database.close());

describe("Supabase checkout and fulfillment", () => {
  it("requires configured commercial terms and prices a digital and mixed cart in paise", async () => {
    await expect(quote([digital])).rejects.toMatchObject({ code: "PT503" });
    await database.exec(`insert into private.commerce_settings(tax_mode,tax_bps,shipping_paise,shipping_pin_prefixes,seller_name)
      values('added',1800,12345,array['411'],'Fixture seller')`);
    await database.exec("set role service_role");
    const only = await quote([digital]);
    expect(only).toMatchObject({ requiresShipping: false, serviceable: true, shippingPaise: 0 });
    expect(only.totalPaise).toBe(only.editionPaise + only.taxPaise);
    const mixed = await quote([digital, hybrid], shipping.pin);
    expect(mixed).toMatchObject({
      requiresShipping: true,
      serviceable: true,
      shippingPaise: 12345,
    });
    expect(mixed.totalPaise).toBe(
      mixed.editionPaise + mixed.hardwarePaise + mixed.shippingPaise + mixed.taxPaise,
    );
    expect(
      mixed.items.reduce((sum, item) => sum + item.lineTotalPaise, 0) +
        mixed.shippingPaise +
        mixed.shippingTaxPaise,
    ).toBe(mixed.totalPaise);
    expect((await quote([hybrid], "500001")).serviceable).toBe(false);
    await expect(quote([{ ...digital, projectSlug: "missing-project" }])).rejects.toMatchObject({
      code: "42501",
    });
    await expect(quote([digital, digital])).rejects.toMatchObject({ code: "22023" });
  });

  it("rejects stale amount and shipping details, reuses an order, and verifies fulfillment once", async () => {
    const selections = [digital, hybrid];
    const pricing = await quote(selections, shipping.pin);
    await expect(create(selections, { ...pricing, totalPaise: 1 }, shipping)).rejects.toMatchObject(
      { code: "PT409" },
    );
    await expect(create(selections, await quote(selections))).rejects.toMatchObject({
      code: "22023",
    });
    const original = await create(selections, pricing, shipping);
    expect(original.existing).toBe(false);
    expect(await create(selections, pricing, shipping)).toEqual({
      orderId: original.orderId,
      existing: true,
    });
    const attempt = await currentAttempt(original.orderId);
    await expect(
      apply(attempt, "fixture-tampered", "paid", pricing.totalPaise + 1, "0000"),
    ).rejects.toMatchObject({ code: "22023" });
    await apply(attempt, "fixture-pending", "pending", pricing.totalPaise);
    await apply(attempt, "fixture-paid", "paid", pricing.totalPaise, "8765432");
    await apply(attempt, "fixture-paid", "paid", pricing.totalPaise, "8765432");
    await apply(attempt, "fixture-late-failure", "failed", pricing.totalPaise);
    expect(
      (await database.query("select status from public.orders where id=$1", [original.orderId]))
        .rows,
    ).toEqual([{ status: "paid" }]);
    expect(
      (
        await database.query(
          "select event_type from public.payment_events where order_id=$1 order by created_at",
          [original.orderId],
        )
      ).rows,
    ).toEqual([{ event_type: "pending" }, { event_type: "paid" }]);
    expect(
      (
        await database.query(
          "select status,tracking_reference from public.order_fulfillments where order_id=$1",
          [original.orderId],
        )
      ).rows,
    ).toEqual([{ status: "awaiting_dispatch", tracking_reference: null }]);
    const receipt = (
      await database.query<{ snapshot: { pricing: Quote } }>(
        "select snapshot from public.order_documents where order_id=$1",
        [original.orderId],
      )
    ).rows;
    expect(receipt).toHaveLength(1);
    expect(receipt[0].snapshot.pricing.totalPaise).toBe(pricing.totalPaise);
    await database.query("select public.commerce_update_shipment($1,'dispatched','FIXTURE-TEST')", [
      original.orderId,
    ]);
    expect(
      (await database.query("select status from public.orders where id=$1", [original.orderId]))
        .rows,
    ).toEqual([{ status: "shipped" }]);

    await assumeCustomer(database, stranger);
    for (const table of ["orders", "order_documents", "order_fulfillments"]) {
      const key = table === "orders" ? "id" : "order_id";
      expect(
        (
          await database.query(
            "select " + key + " from public." + table + " where " + key + "=$1",
            [original.orderId],
          )
        ).rows,
      ).toHaveLength(0);
    }
    await expect(
      database.query("select public.commerce_apply_payment($1,'x','paid','fake',1,'INR','{}')", [
        attempt,
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      database.query("select public.authorize_project_deliverable($1)", [lowerFile]),
    ).rejects.toMatchObject({ code: "42501" });
    await assumeCustomer(database, owner);
    expect(
      (await database.query("select public.authorize_project_deliverable($1)", [lowerFile])).rows,
    ).toHaveLength(1);
    await expect(
      database.query("select public.authorize_project_deliverable($1)", [higherFile]),
    ).rejects.toMatchObject({ code: "42501" });
    expect(
      (
        await database.query("select order_id from public.order_documents where order_id=$1", [
          original.orderId,
        ])
      ).rows,
    ).toHaveLength(1);
    await database.exec("reset role; set role service_role");
  });

  it("reopens an expired payment on the same order and keeps a digital order free of shipments", async () => {
    const pricing = await quote([digital]);
    const original = await create([digital], pricing);
    const previous = await currentAttempt(original.orderId);
    await apply(previous, "fixture-expired", "expired", pricing.totalPaise);
    await database.query("select public.commerce_retry_expired($1,$2,$3)", [
      owner,
      original.orderId,
      previous,
    ]);
    await database.query("select public.commerce_retry_expired($1,$2,$3)", [
      owner,
      original.orderId,
      previous,
    ]);
    const replacement = await currentAttempt(original.orderId);
    expect(replacement).not.toBe(previous);
    const attempts = await database.query(
      "select id from public.checkout_attempts where order_id=$1",
      [original.orderId],
    );
    expect(attempts.rows).toHaveLength(2);
    await apply(replacement, "fixture-paid-digital", "paid", pricing.totalPaise, "8765433");
    expect(
      (
        await database.query("select order_id from public.order_fulfillments where order_id=$1", [
          original.orderId,
        ])
      ).rows,
    ).toHaveLength(0);
  });
});
