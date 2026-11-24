import { createClient } from "npm:@supabase/supabase-js@2.119.0";
import { checkedFile, fileLimit, uuidPattern } from "./validation.ts";

const maxRequest = fileLimit + 64 * 1024;
const operations = {
  "download-doc": { bucket: "knowledge-files", table: "knowledge_files", upload: false },
  "upload-doc": { bucket: "knowledge-files", table: "knowledge_files", upload: true },
  "download-support": {
    bucket: "support-attachments",
    table: "support_attachments",
    upload: false,
  },
  "upload-support": { bucket: "support-attachments", table: "support_attachments", upload: true },
} as const;

function allowedOrigin(origin: string | null) {
  return (
    origin !== null &&
    (Deno.env.get("LEVUP_RESOURCE_ORIGINS") ?? "")
      .split(",")
      .map((value) => value.trim())
      .includes(origin)
  );
}

function platformKey(dictionary: string, fallback: string) {
  const keys = Deno.env.get(dictionary);
  if (keys) {
    try {
      const value: unknown = JSON.parse(keys)?.default;
      if (typeof value === "string" && value) return value;
    } catch {
      return undefined;
    }
  }
  return Deno.env.get(fallback);
}

async function readRequest(request: Request, maxBytes: number) {
  if (!request.body || Number(request.headers.get("Content-Length")) > maxBytes) return null;
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  const input = request.body.getReader();
  try {
    while (true) {
      const { value, done } = await input.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await input.cancel();
        return null;
      }
      chunks.push(new Uint8Array(value));
    }
    return new Response(new Blob(chunks), { headers: request.headers });
  } finally {
    input.releaseLock();
  }
}

Deno.serve(async (request) => {
  const origin = request.headers.get("Origin");
  const cors = new Headers({
    "Cache-Control": "no-store",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  });
  if (allowedOrigin(origin) && origin) {
    cors.set("Access-Control-Allow-Origin", origin);
    cors.set("Access-Control-Allow-Headers", "authorization, apikey, x-client-info, content-type");
    cors.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  } else if (origin !== null) {
    return new Response(null, { status: 403, headers: cors });
  }
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const reply = (status: number, body: Record<string, string>) =>
    Response.json(body, { status, headers: cors });
  if (request.method !== "POST") return reply(405, { error: "Method unavailable." });
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply(401, { error: "Sign in to continue." });

  const url = Deno.env.get("SUPABASE_URL");
  const anon = platformKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
  const secret = platformKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !secret) return reply(503, { error: "File service unavailable." });

  const customer = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: "Bearer " + token } },
  });
  try {
    const { data: session, error: authError } = await customer.auth.getUser(token);
    if (authError || !session.user || session.user.is_anonymous) {
      return reply(401, { error: "Sign in to continue." });
    }
    const multipart = request.headers.get("Content-Type")?.startsWith("multipart/form-data");
    const body = await readRequest(request, multipart ? maxRequest : 2048);
    if (!body) return reply(413, { error: "Request is too large." });

    let input: Record<string, unknown>;
    try {
      const data: unknown = multipart
        ? Object.fromEntries(await body.formData())
        : await body.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
      input = data as Record<string, unknown>;
    } catch {
      return reply(400, { error: "Invalid request." });
    }
    const { operation, target } = input;
    if (
      typeof operation !== "string" ||
      !Object.hasOwn(operations, operation) ||
      typeof target !== "string" ||
      !uuidPattern.test(target)
    )
      return reply(400, { error: "Invalid file request." });
    const task = operations[operation as keyof typeof operations];
    const file = input.file;
    const project = input.project || null;
    const mime =
      task.upload && file instanceof File && (await checkedFile(file, operation === "upload-doc"));
    if (
      (task.upload && (!multipart || !mime)) ||
      (!task.upload && multipart) ||
      (project !== null &&
        (operation !== "upload-doc" ||
          typeof project !== "string" ||
          !/^[a-zA-Z0-9_-]{1,120}$/.test(project)))
    )
      return reply(400, { error: "Use an allowed file type up to 5 MB." });

    const { data: path, error } = await customer.rpc("authorize_resource_file", {
      operation,
      target,
    });
    if (error?.code === "PT429") return reply(429, { error: "Please wait before trying again." });
    if (error || !path) return reply(403, { error: "File unavailable." });
    const storage = createClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const bucket = storage.storage.from(task.bucket);
    if (!task.upload) {
      const signed = await bucket.createSignedUrl(path, 60, { download: true });
      if (signed.error || !signed.data) return reply(404, { error: "File unavailable." });
      return reply(200, { url: signed.data.signedUrl });
    }

    if (!(file instanceof File) || !mime) return reply(400, { error: "File required." });
    const objectPath = target + "/" + crypto.randomUUID();
    const upload = await bucket.upload(objectPath, file, { contentType: mime, upsert: false });
    if (upload.error) return reply(503, { error: "Could not save the file." });
    const link =
      operation === "upload-doc"
        ? { entry_id: target, project_id: project, uploaded_by: session.user.id }
        : { ticket_id: target, author_id: session.user.id };
    const saved = await storage
      .from(task.table)
      .insert({ ...link, object_path: objectPath, file_name: file.name });
    if (saved.error) {
      await bucket.remove([objectPath]);
      return reply(409, { error: "Could not attach the file." });
    }
    return reply(201, { status: "saved" });
  } catch {
    return reply(503, { error: "File service unavailable." });
  }
});
