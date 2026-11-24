// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  assumeCustomer,
  migrateTestDatabase,
  testDatabase,
} from "../../test-support/customer-database";
import { checkedFile, fileLimit } from "../../supabase/functions/resource-files/validation";

const db = testDatabase();
const alice = "a1000000-0000-4000-8000-000000000001";
const bob = "b1000000-0000-4000-8000-000000000002";
const admin = "c1000000-0000-4000-8000-000000000003";
const staff = "d1000000-0000-4000-8000-000000000004";
const ticket = "e1000000-0000-4000-8000-000000000005";
const doc = "f1000000-0000-4000-8000-000000000006";
const attachment = "e1000000-0000-4000-8000-000000000007";
const as = (id: string) => assumeCustomer(db, id);
const reset = () => db.exec("reset role; select set_config('request.jwt.claim.sub','',false)");

beforeAll(async () => {
  await migrateTestDatabase(db);
  await db.query(
    "insert into auth.users(id,email) values ($1,'a@example.invalid'),($2,'b@example.invalid'),($3,'c@example.invalid'),($4,'d@example.invalid')",
    [alice, bob, admin, staff],
  );
  await db.query("insert into admin_users(user_id) values ($1)", [admin]);
  await db.query("insert into support_staff(user_id,label) values ($1,'Fixture operator')", [
    staff,
  ]);
  await db.exec(
    "insert into categories(id,name,slug,image_id) values ('fixture','Fixture','fixture','fixture')",
  );
  await db.exec(
    "insert into projects(id,slug,title,summary,category_id,project_type,delivery_type,difficulty,starting_price_paise,is_published) values ('fixture','fixture','Fixture','Fixture','fixture','ready-made','digital','beginner',100,true)",
  );
  await db.query(
    "insert into orders(id,user_id,status,subtotal_paise,total_paise) values ('owned',$1,'paid',100,100),('other',$2,'draft',100,100)",
    [alice, bob],
  );
  await db.exec(
    "insert into order_items(order_id,project_id,package_name,package_price_paise,item_total_paise) values ('owned','fixture','Fixture',100,100),('other','fixture','Fixture',100,100)",
  );
}, 30000);
afterAll(() => db.close());

it("ranks and paginates published search while limiting drafts to admins", async () => {
  await as(admin);
  await db.exec(`insert into knowledge_entries(slug,kind,discipline,title,summary,body,published)
    select 'pagination-' || g, 'guide', 'software', 'Pagination test ' || g, 'A unique fixture summary.', 'Easily identifiable search text.', true from generate_series(1,13) as g;
    insert into knowledge_entries(slug,kind,title,summary,body) values ('draft-fixture','help','Unpublished fixture','Draft result summary','Private draft content for review.');`);
  await reset();
  await db.exec("set role anon");
  expect(
    (await db.query("select slug from search_knowledge('sensor','guide','hardware',1)")).rows,
  ).toEqual([{ slug: "sensor-integration" }]);
  expect((await db.query("select slug from search_knowledge('unpublished fixture')")).rows).toEqual(
    [],
  );
  expect(
    (await db.query("select slug from knowledge_entries where slug = 'draft-fixture'")).rows,
  ).toEqual([]);
  expect(
    (await db.query("select slug from search_knowledge('pagination','guide','software',1)")).rows,
  ).toHaveLength(13);
  expect(
    (await db.query("select slug from search_knowledge('pagination','guide','software',2)")).rows,
  ).toHaveLength(1);
  await expect(db.query("select * from search_knowledge(repeat('a',121))")).rejects.toMatchObject({
    code: "22023",
  });
  await as(bob);
  expect(
    (
      await db.query(
        "update knowledge_entries set published = false where slug = 'sensor-integration' returning id",
      )
    ).rows,
  ).toEqual([]);
  await as(admin);
  await db.exec("update knowledge_entries set published = true where slug = 'draft-fixture'");
  await reset();
  expect(
    (
      await db.query(
        "select action from audit_logs where resource_type='knowledge_entries' and actor_id=$1 and action='update'",
        [admin],
      )
    ).rows,
  ).toHaveLength(1);
});

it("separates customer and staff writes, enforces order ownership and queues only staff replies", async () => {
  await as(alice);
  const insert =
    "insert into customer_tickets(id,topic,subject,body,order_id) values($1,'Order or project','Fixture ticket','An order support question.',$2)";
  await expect(db.query(insert, [ticket, "other"])).rejects.toMatchObject({ code: "42501" });
  await db.query(insert, [ticket, "owned"]);
  const message = "insert into customer_support_replies(ticket_id,body) values($1,$2)";
  await db.query(message, [ticket, "Customer follow-up"]);
  await as(bob);
  expect((await db.query("select id from customer_tickets where id=$1", [ticket])).rows).toEqual(
    [],
  );
  await expect(db.query(message, [ticket, "Can't add this"])).rejects.toMatchObject({
    code: "42501",
  });
  await as(staff);
  expect((await db.query("select id from customer_tickets where id=$1", [ticket])).rows).toEqual(
    [],
  );
  await as(admin);
  await db.query("update customer_tickets set assigned_to=$1 where id=$2", [staff, ticket]);
  await as(staff);
  await expect(
    db.query("update customer_tickets set assigned_to=null where id=$1", [ticket]),
  ).rejects.toMatchObject({ code: "42501" });
  await db.query(message, [ticket, "Staff response"]);
  await db.query("update customer_tickets set status='closed' where id=$1", [ticket]);
  await as(alice);
  expect(
    (
      await db.query(
        "select author_role from customer_support_replies where ticket_id=$1 order by created_at",
        [ticket],
      )
    ).rows,
  ).toEqual([{ author_role: "customer" }, { author_role: "support" }]);
  await expect(db.query(message, [ticket, "Closed discussion"])).rejects.toMatchObject({
    code: "42501",
  });
  expect(
    (await db.query("select title from notifications where category='support' order by id")).rows,
  ).toEqual([{ title: "Support replied" }, { title: "Support ticket updated" }]);
  await as(admin);
  await db.query("update customer_tickets set status='received' where id=$1", [ticket]);
});

it("checks active entitlements, ticket file ownership, and server-only storage", async () => {
  await reset();
  await db.query(
    "insert into knowledge_files(id,entry_id,project_id,file_name,object_path) select $1, id, 'fixture','fixture.pdf','fixture/safe-object' from knowledge_entries where slug='hardware-setup-checklist'",
    [doc],
  );
  await db.query(
    "insert into deliverable_entitlements(order_id,user_id,storage_path,file_name,file_type,file_size_bytes) values ('owned',$1,'fixture/safe-object','fixture.pdf','application/pdf',100),('other',$2,'fixture/safe-object','fixture.pdf','application/pdf',100)",
    [alice, bob],
  );
  await db.query(
    "insert into support_attachments(id,ticket_id,file_name,object_path) values ($1,$2,'photo.png','fixture/support-object')",
    [attachment, ticket],
  );
  await db.exec(
    "insert into storage.objects(bucket_id,name) values ('knowledge-files','fixture/safe-object'),('support-attachments','fixture/support-object')",
  );
  await as(alice);
  expect(
    (await db.query("select authorize_resource_file('download-doc',$1) as path", [doc])).rows,
  ).toEqual([{ path: "fixture/safe-object" }]);
  expect(
    (await db.query("select authorize_resource_file('download-support',$1) as path", [attachment]))
      .rows,
  ).toEqual([{ path: "fixture/support-object" }]);
  expect(
    (
      await db.query(
        "select name from storage.objects where bucket_id in ('support-attachments','knowledge-files')",
      )
    ).rows,
  ).toEqual([]);
  await expect(
    db.exec(
      "insert into storage.objects(bucket_id,name) values ('support-attachments','unauthorized')",
    ),
  ).rejects.toMatchObject({ code: "42501" });
  await as(bob);
  await expect(
    db.query("select authorize_resource_file('download-doc',$1)", [doc]),
  ).rejects.toMatchObject({ code: "42501" });
  await expect(
    db.query("select authorize_resource_file('download-support',$1)", [attachment]),
  ).rejects.toMatchObject({ code: "42501" });
  await expect(
    db.query("select authorize_resource_file('upload-support',$1)", [ticket]),
  ).rejects.toMatchObject({ code: "42501" });
  await reset();
  await db.query("update deliverable_entitlements set is_active=false where user_id=$1", [alice]);
  await as(alice);
  await expect(
    db.query("select authorize_resource_file('download-doc',$1)", [doc]),
  ).rejects.toMatchObject({ code: "42501" });
});

it("enforces a persistent per-user ticket limit", async () => {
  await as(bob);
  const create =
    "insert into customer_tickets(topic,subject,body) values ('Other','Limited test','Fixture for the rate window')";
  for (let count = 0; count < 5; count++) await db.exec(create);
  await expect(db.exec(create)).rejects.toMatchObject({ code: "PT429" });
});

it("validates uploaded media header, extension, media type and length", async () => {
  const pdf = new File(["%PDF-1.7\n"], "brief.pdf", { type: "application/pdf" });
  const png = new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], "view.png", {
    type: "image/png",
  });
  await expect(checkedFile(pdf, true)).resolves.toBe("application/pdf");
  await expect(checkedFile(png, false)).resolves.toBe("image/png");
  await expect(checkedFile(png, true)).resolves.toBeNull();
  await expect(
    checkedFile(new File(["fake"], "brief.pdf", { type: "application/pdf" }), false),
  ).resolves.toBeNull();
  await expect(
    checkedFile(
      new File(["%PDF-", new Uint8Array(fileLimit)], "brief.pdf", { type: "application/pdf" }),
      false,
    ),
  ).resolves.toBeNull();
});
