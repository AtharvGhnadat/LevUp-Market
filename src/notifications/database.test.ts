// @vitest-environment node
import { deliverNext } from "../../scripts/notification-delivery.mjs";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  assumeCustomer,
  migrateTestDatabase,
  testDatabase,
} from "../../test-support/customer-database";

const db = testDatabase();
const alice = "aaaaaaaa-0000-4000-8000-000000000001";
const bob = "bbbbbbbb-0000-4000-8000-000000000002";
const token = "isolated-fixture-token-for-integration-tests";
beforeAll(async () => {
  await migrateTestDatabase(db);
  await db.query(
    "insert into auth.users(id,email) values($1,'a@example.invalid'),($2,'b@example.invalid')",
    [alice, bob],
  );
}, 30000);
afterAll(() => db.close());

it("separates inbox ownership, device consent, marketing consent and provider acceptance", async () => {
  await assumeCustomer(db, alice);
  expect((await db.query("select user_id from notifications")).rows).toEqual([{ user_id: alice }]);
  await db.query("select set_push_device($1,true)", [token]);
  await assumeCustomer(db, bob);
  await expect(db.query("select set_push_device($1,true)", [token])).rejects.toThrow();
  await expect(db.query("select token from user_push_tokens")).rejects.toThrow();
  await expect(db.query("delete from notification_events")).rejects.toThrow();
  expect(
    (
      await db.query("update notifications set read_at=now() where user_id=$1 returning id", [
        alice,
      ])
    ).rows,
  ).toEqual([]);
  await db.exec("reset role");
  async function emit(key: string, category: string) {
    await db.query(
      "insert into notification_events(event_key,user_id,category,title,body) values($1,$2,$3,'Update','Fixture') on conflict do nothing",
      [key, alice, category],
    );
  }
  await emit("declined", "promotions");
  await assumeCustomer(db, alice);
  await db.query("select set_notification_preference('promotions',true)");
  await db.query("select set_notification_preference('orders',false)");
  await db.exec("reset role");
  await emit("accepted", "promotions");
  await emit("accepted", "promotions");
  await emit("muted", "orders");
  expect(
    (
      await db.query(
        "select event_key from notifications where event_key in ('accepted','declined','muted') order by event_key",
      )
    ).rows,
  ).toEqual([{ event_key: "accepted" }, { event_key: "muted" }]);
  expect((await db.query("select status from notification_deliveries")).rows).toEqual([
    { status: "queued" },
  ]);
  await assumeCustomer(db, alice);
  await db.query("select set_push_device($1,false)", [token]);
  await db.exec("reset role");
  expect((await db.query("select id from user_push_tokens")).rows).toEqual([]);
});

it("retries transient failures, records provider acceptance and retires expired tokens", async () => {
  await db.exec("reset role");
  await db.query("insert into user_push_tokens(user_id,token) values($1,$2)", [bob, token]);
  const emit = (key: string) =>
    db.query(
      "insert into notification_events(event_key,user_id,category,title,body) values($1,$2,'support','Reply','Fixture')",
      [key, bob],
    );
  async function deliver(send: () => Promise<string>) {
    return db.transaction(async (transaction) => {
      const sql = async (parts: TemplateStringsArray, ...values: unknown[]) => {
        const query = parts.reduce(
          (text, part, index) => text + (index ? "$" + index : "") + part,
          "",
        );
        return (await transaction.query(query, values)).rows;
      };
      return deliverNext(sql, { send });
    });
  }
  await emit("retry");
  await deliver(async () => {
    throw { code: "messaging/internal-error" };
  });
  expect(
    (
      await db.query(
        "select attempts,status,next_attempt_at>now() as deferred from notification_deliveries",
      )
    ).rows,
  ).toEqual([{ attempts: 1, status: "queued", deferred: true }]);
  await db.exec("update notification_deliveries set next_attempt_at=now()");
  await deliver(async () => "accepted-fixture");
  expect(
    (await db.query("select attempts,status,provider_message_id from notification_deliveries"))
      .rows,
  ).toEqual([{ attempts: 2, status: "accepted", provider_message_id: "accepted-fixture" }]);
  await emit("expired");
  await deliver(async () => {
    throw { code: "messaging/registration-token-not-registered" };
  });
  expect(
    (await db.query("select status from notification_deliveries order by id desc limit 1")).rows,
  ).toEqual([{ status: "failed" }]);
  expect(
    (await db.query("select id from user_push_tokens where invalidated_at is null")).rows,
  ).toEqual([]);
});
