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
    insert into knowledge_entries(slug,kind,discipline,title,summary,body)
    values ('hardware-draft-fixture','guide','hardware','Unpublished hardware guide','Draft result summary','Unpublished content for review.');
    insert into knowledge_entries(slug,kind,title,summary,body) values ('draft-fixture','help','Unpublished fixture','Draft result summary','Private draft content for review.');`);
  await reset();
  await db.exec("set role anon");
  for (const discipline of ["hardware", "software", "hybrid"]) {
    const filtered = await db.query<{ slug: string; discipline: string }>(
      "select slug, discipline from search_knowledge('','guide',$1,1)",
      [discipline],
    );
    expect(filtered.rows.length).toBeGreaterThan(0);
    expect(filtered.rows.every((row) => row.discipline === discipline)).toBe(true);
    expect(filtered.rows.some((row) => row.slug === "hardware-draft-fixture")).toBe(false);
  }
  await expect(
    db.query("select * from search_knowledge('','guide','robotics',1)"),
  ).rejects.toMatchObject({ code: "22023" });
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
  expect(
    (
      await db.query(
        "select slug from search_knowledge('unpublished hardware','guide','hardware',1)",
      )
    ).rows,
  ).toEqual([]);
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

it("suggests indexed prefixes and limits output to published, filtered public metadata", async () => {
  await as(admin);
  await db.exec(`insert into knowledge_entries(slug,kind,discipline,title,summary,body)
    values ('private-suggest-fixture','doc','hardware','Sealed fixture','Draft result summary','This is draft material for review.');
    insert into knowledge_entries(slug,kind,discipline,title,summary,body,published)
    select 'calibration-fixture-' || n, 'doc', 'software', 'Calibration fixture ' || n, 'Fixture summary for search.', 'Published material for verification.', true
    from generate_series(1, 8) as n;`);
  const draft = await db.query(
    "select slug from knowledge_entries where slug = 'private-suggest-fixture'",
  );
  expect(draft.rows).toHaveLength(1);
  expect((await db.query("select slug from suggest_knowledge('sealed')")).rows).toEqual([]);
  await reset();
  await db.exec("set role anon");
  const sensor = await db.query("select * from suggest_knowledge('se','guide','hardware')");
  expect(sensor.rows).toContainEqual({
    slug: "sensor-integration",
    kind: "guide",
    discipline: "hardware",
    title: "Sensor integration and setup guide",
    summary:
      "Check pin assignments, voltage levels, and signal behavior before integrating a sensor.",
  });
  expect((await db.query("select slug from suggest_knowledge('s')")).rows).toEqual([]);
  expect(
    (
      await db.query(
        "select slug from suggest_knowledge('se','guide','software') where slug = 'sensor-integration'",
      )
    ).rows,
  ).toEqual([]);
  expect(
    (await db.query("select slug from suggest_knowledge('file','help',null,'files')")).rows,
  ).toEqual([{ slug: "accessing-project-files" }, { slug: "troubleshoot-a-download" }]);
  const bounded = await db.query("select slug from suggest_knowledge('calib','doc','software')");
  expect(bounded.rows).toHaveLength(6);
  await expect(db.query("select * from suggest_knowledge(repeat('x',121))")).rejects.toMatchObject({
    code: "22023",
  });
  await reset();
});

it("returns only published editorial guides for visitors and staff", async () => {
  const list = `select slug, discipline from knowledge_entries
    where kind='guide' and published and discipline in ('hardware','software','hybrid')
      and slug in ('sensor-integration','development-environment','integrate-a-hybrid-build')
    order by slug limit 3`;
  await reset();
  await db.exec("set role anon");
  expect((await db.query(list)).rows).toEqual([
    { slug: "development-environment", discipline: "software" },
    { slug: "integrate-a-hybrid-build", discipline: "hybrid" },
    { slug: "sensor-integration", discipline: "hardware" },
  ]);
  await as(admin);
  await db.exec(
    "update knowledge_entries set published=false where slug='sensor-integration' and kind='guide'",
  );
  try {
    expect((await db.query(list)).rows).toHaveLength(2);
    await reset();
    await db.exec("set role anon");
    expect((await db.query(list)).rows).toHaveLength(2);
    expect(
      (await db.query("select slug from knowledge_entries where slug='sensor-integration'")).rows,
    ).toEqual([]);
  } finally {
    await as(admin);
    await db.exec(
      "update knowledge_entries set published=true where slug='sensor-integration' and kind='guide'",
    );
    await reset();
  }
});

it("serves published FAQ categories and indexes new technical answers without exposing drafts", async () => {
  await as(admin);
  await db.exec(`insert into knowledge_entries (slug,kind,help_topic,title,summary,body)
    values ('unpublished-technical-faq','help','technical','Draft technical support','Private answer awaiting publication.','Technical support content for editorial review.');`);
  const browse =
    "select slug from knowledge_entries where published and kind='help' and help_topic='technical' order by updated_at desc,id asc limit 12";
  expect((await db.query(browse)).rows).toEqual([{ slug: "contact-technical-support" }]);
  await reset();
  await db.exec("set role anon");
  expect((await db.query(browse)).rows).toEqual([{ slug: "contact-technical-support" }]);
  expect(
    (await db.query("select slug from knowledge_entries where slug='unpublished-technical-faq'"))
      .rows,
  ).toEqual([]);
  const categories = await db.query(
    "select distinct help_topic from knowledge_entries where kind='help' and published and help_topic is not null order by help_topic",
  );
  expect(categories.rows).toEqual(
    ["account", "changes", "delivery", "files", "purchases", "technical"].map((help_topic) => ({
      help_topic,
    })),
  );
  expect(
    (
      await db.query(
        "select slug from search_knowledge('technical support','help',null,1,'technical')",
      )
    ).rows,
  ).toEqual([{ slug: "contact-technical-support" }]);
  expect(
    (await db.query("select slug from suggest_knowledge('tech','help',null,'technical')")).rows,
  ).toEqual([{ slug: "contact-technical-support" }]);
  await reset();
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
  ).toEqual([
    { title: "Support ticket created" },
    { title: "Support replied" },
    { title: "Support ticket resolved" },
  ]);
  await as(admin);
  await db.query("update customer_tickets set status='received' where id=$1", [ticket]);
  await reset();
  const audit = await db.query(
    "select metadata from audit_logs where resource_type='customer_tickets' and resource_id=$1 and action='update'",
    [ticket],
  );
  expect(audit.rows).toHaveLength(3);
  expect(audit.rows).toEqual(
    expect.arrayContaining([
      { metadata: { status: "received", assignment_changed: true } },
      { metadata: { status: "closed", assignment_changed: false } },
      { metadata: { status: "received", assignment_changed: false } },
    ]),
  );
});

it("submits once, validates purchase links and records support events", async () => {
  const owner = "a9000000-0000-4000-8000-000000000001";
  const request = "a9000000-0000-4000-8000-000000000002";
  const submission = "select submit_support_ticket($1,$2,$3,$4,$5,$6) as id";
  const input = [
    request,
    "Technical assistance",
    "  Power problem  ",
    "  Please help check the power supply.  ",
    "phase4-paid",
    "fixture",
  ];
  const withValue = (index: number, value: string) =>
    input.map((field, position) => (position === index ? value : field));
  await reset();
  await db.query("insert into auth.users(id,email) values($1,'phase4@example.invalid')", [owner]);
  await db.query(
    `insert into orders(id,user_id,status,subtotal_paise,total_paise)
    values ('phase4-paid',$1,'paid',100,100),('phase4-unpaid',$1,'draft',100,100)`,
    [owner],
  );
  await db.exec(`insert into order_items(order_id,project_id,package_name,package_price_paise,item_total_paise)
    values ('phase4-paid','fixture','Fixture',100,100),('phase4-unpaid','fixture','Fixture',100,100)`);
  await db.exec("set role anon");
  await expect(db.query(submission, input)).rejects.toMatchObject({ code: "42501" });
  await as(owner);
  await db.query("select set_push_device($1,true)", ["phase4-synthetic-device-token-for-test"]);
  await expect(db.query(submission, withValue(4, "other"))).rejects.toMatchObject({
    code: "42501",
  });
  await expect(db.query(submission, withValue(4, "missing"))).rejects.toMatchObject({
    code: "42501",
  });
  await expect(db.query(submission, withValue(4, "phase4-unpaid"))).rejects.toMatchObject({
    code: "42501",
  });
  await expect(db.query(submission, withValue(5, "missing-project"))).rejects.toMatchObject({
    code: "42501",
  });
  await expect(db.query(submission, withValue(1, "invalid"))).rejects.toMatchObject({
    code: "22023",
  });
  await expect(db.query(submission, withValue(3, " \t\n "))).rejects.toMatchObject({
    code: "22023",
  });
  expect((await db.query(submission, input)).rows).toEqual([{ id: request }]);
  expect(
    (
      await db.query(
        "select user_id,subject,body,order_id,project_id,status from customer_tickets where id=$1",
        [request],
      )
    ).rows,
  ).toEqual([
    {
      user_id: owner,
      subject: "Power problem",
      body: "Please help check the power supply.",
      order_id: "phase4-paid",
      project_id: "fixture",
      status: "received",
    },
  ]);
  for (let count = 0; count < 4; count++) {
    await db.query(
      "select submit_support_ticket($1,'Other','General inquiry','This request has no order or project.')",
      [crypto.randomUUID()],
    );
  }
  await expect(
    db.query(
      "select submit_support_ticket($1,'Other','Excess inquiry','The hourly limit blocks this request.')",
      [crypto.randomUUID()],
    ),
  ).rejects.toMatchObject({ code: "PT429" });
  expect((await db.query(submission, input)).rows).toEqual([{ id: request }]);
  expect(
    (
      await db.query("update customer_tickets set status='closed' where id=$1 returning id", [
        request,
      ])
    ).rows,
  ).toEqual([]);
  await as(bob);
  expect((await db.query("select id from customer_tickets where id=$1", [request])).rows).toEqual(
    [],
  );
  await expect(db.query(submission, [...input.slice(0, 4), null, null])).rejects.toMatchObject({
    code: "23505",
  });
  await as(admin);
  await db.query("update customer_tickets set status='in_review' where id=$1", [request]);
  await db.query("update customer_tickets set status='closed' where id=$1", [request]);
  await db.query("update customer_tickets set status='closed' where id=$1", [request]);
  await reset();
  expect(
    (
      await db.query(
        "select count(*)::int as count from notification_events where event_key = $1",
        ["support-created:" + request],
      )
    ).rows,
  ).toEqual([{ count: 1 }]);
  expect(
    (
      await db.query(
        "select count(*)::int as count from audit_logs where resource_type='customer_tickets' and resource_id=$1 and action='insert'",
        [request],
      )
    ).rows,
  ).toEqual([{ count: 1 }]);
  expect(
    (
      await db.query(
        `select title from notifications where user_id=$1 and category='support'
    and title in ('Support ticket updated','Support ticket resolved') order by id`,
        [owner],
      )
    ).rows,
  ).toEqual([{ title: "Support ticket updated" }, { title: "Support ticket resolved" }]);
  expect(
    (
      await db.query(
        `select d.status from notification_deliveries d join notifications n on n.id=d.notification_id
    where n.event_key=$1`,
        ["support-created:" + request],
      )
    ).rows,
  ).toEqual([{ status: "queued" }]);
});

it("lists only published popular resources in deterministic order under existing RLS", async () => {
  await reset();
  await db.exec(`
    insert into knowledge_entries(id,slug,kind,title,summary,body,published,updated_at) values
      ('11000000-0000-4000-8000-000000000001','popular-fixture-tie-first','guide','First fixture','A public fixture summary.','Published content for verification.',true,'2026-11-20'),
      ('11000000-0000-4000-8000-000000000002','popular-fixture-tie-second','doc','Second fixture','A public fixture summary.','Published content for verification.',true,'2026-11-20'),
      ('11000000-0000-4000-8000-000000000003','popular-fixture-recent','help','Recent fixture','A public fixture summary.','Published content for verification.',true,'2026-11-21'),
      ('11000000-0000-4000-8000-000000000004','popular-fixture-older','help','Earlier fixture','A public fixture summary.','Published content for verification.',true,'2026-11-19'),
      ('11000000-0000-4000-8000-000000000005','popular-fixture-draft','doc','Private fixture','An unpublished fixture summary.','Unpublished content for verification.',false,'2026-11-22');
  `);
  const query = `select id,kind,slug,title,summary,body,published from knowledge_entries
    where published and slug like 'popular-fixture-%' order by updated_at desc,id asc limit 3`;
  await db.exec("set role anon");
  const { rows } = await db.query<{ slug: string }>(query);
  expect(rows.map(({ slug }) => slug)).toEqual([
    "popular-fixture-recent",
    "popular-fixture-tie-first",
    "popular-fixture-tie-second",
  ]);
  await expect(db.query("select id from knowledge_files limit 1")).rejects.toMatchObject({
    code: "42501",
  });
  await as(bob);
  expect((await db.query(query)).rows).toEqual(rows);
  await as(admin);
  expect(
    (await db.query("select slug from knowledge_entries where slug = 'popular-fixture-draft'"))
      .rows,
  ).toHaveLength(1);
  expect((await db.query(query)).rows).toEqual(rows);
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
  const authorizeUpload = "select authorize_resource_file('upload-support',$1) as target";
  for (let count = 0; count < 10; count++)
    expect((await db.query(authorizeUpload, [ticket])).rows).toEqual([{ target: ticket }]);
  await expect(db.query(authorizeUpload, [ticket])).rejects.toMatchObject({ code: "PT429" });
  await reset();
  expect(
    (
      await db.query(
        "select public,file_size_limit::int from storage.buckets where id='support-attachments'",
      )
    ).rows,
  ).toEqual([{ public: false, file_size_limit: fileLimit }]);
  await db.query(
    "insert into support_attachments(ticket_id,file_name,object_path) select $1,'photo.png','fixture/attachment-' || n from generate_series(1,9) as n",
    [ticket],
  );
  await expect(
    db.query(
      "insert into support_attachments(ticket_id,file_name,object_path) values($1,'extra.png','fixture/extra-attachment')",
      [ticket],
    ),
  ).rejects.toMatchObject({ code: "22023" });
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

it("organizes published guides across all five guide topics and filters them securely", async () => {
  await reset();
  await db.exec("set role anon");
  const topicCounts = await db.query<{ guide_topic: string; total: string }>(
    "select guide_topic, count(*)::text as total from knowledge_entries where kind='guide' and published and guide_topic is not null group by guide_topic order by guide_topic",
  );
  expect(topicCounts.rows.map((row) => row.guide_topic)).toEqual([
    "buying",
    "choosing",
    "files",
    "getting-started",
    "troubleshooting",
  ]);
  const filtered = await db.query<{ slug: string }>(
    "select slug from search_knowledge('', 'guide', null, 1, null, 'choosing') order by slug",
  );
  expect(filtered.rows.map((r) => r.slug)).toEqual([
    "check-requirements-before-buying",
    "choose-an-engineering-project",
    "understanding-pro-elite-ultimate-editions",
  ]);
  await expect(
    db.query("select * from search_knowledge('', 'guide', null, 1, null, 'invalid-topic')"),
  ).rejects.toMatchObject({ code: "22023" });
});

it("organizes published documentation across all six topics and enforces topic filters securely", async () => {
  await reset();
  await db.exec("set role anon");
  const topicCounts = await db.query<{ doc_topic: string; total: string }>(
    "select doc_topic, count(*)::text as total from knowledge_entries where kind='doc' and published and doc_topic is not null group by doc_topic order by doc_topic",
  );
  expect(topicCounts.rows.map((row) => row.doc_topic)).toEqual([
    "files-formats",
    "getting-started",
    "hardware-setup",
    "hybrid-integration",
    "software-environment",
    "troubleshooting",
  ]);
  const essentials = await db.query<{ slug: string }>(
    "select slug from search_knowledge('', 'doc', null, 1, null, null, 'getting-started') order by slug",
  );
  expect(essentials.rows.map((r) => r.slug)).toEqual([
    "before-you-begin",
    "understanding-project-files",
  ]);
  await expect(
    db.query("select * from search_knowledge('', 'doc', null, 1, null, null, 'invalid-doc-topic')"),
  ).rejects.toMatchObject({ code: "22023" });
});
