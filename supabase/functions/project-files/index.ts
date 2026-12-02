import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "project-deliverables";
const DEFAULT_ORIGINS = [
  "http://localhost:8443",
  "http://127.0.0.1:8443",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];
const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function corsHeaders(req: Request): Headers {
  const configured = (Deno.env.get("SITE_ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const allowed = configured.length ? configured : DEFAULT_ORIGINS;
  const origin = req.headers.get("origin");
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Vary: "Origin",
  });
  if (origin && allowed.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set(
      "Access-Control-Allow-Headers",
      "authorization, content-type, x-client-info, apikey",
    );
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return headers;
}

function jsonResponse(req: Request, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders(req),
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }
  if (req.method !== "POST") {
    return jsonResponse(req, 405, { error: "Method not allowed." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(req, 503, { error: "Deliverable service unavailable." });
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonResponse(req, 401, { error: "Authentication required." });
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return jsonResponse(req, 401, { error: "Authentication required." });
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse(req, 400, { error: "Invalid request payload." });
  }

  const target =
    payload && typeof payload === "object" && "target" in payload
      ? String((payload as { target?: unknown }).target ?? "").trim()
      : "";
  if (!UUID_PATTERN.test(target)) {
    return jsonResponse(req, 400, { error: "Invalid deliverable identifier." });
  }

  const customerClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: userResult, error: userError } = await customerClient.auth.getUser(token);
  if (userError || !userResult.user || userResult.user.is_anonymous) {
    return jsonResponse(req, 401, { error: "Signed-in account required." });
  }

  const { data: objectPath, error: authzError } = await customerClient.rpc(
    "authorize_project_deliverable",
    { target },
  );

  if (authzError || typeof objectPath !== "string" || !objectPath) {
    if (authzError?.code === "PT429") {
      return jsonResponse(req, 429, {
        error: "Please wait a moment before requesting another file.",
      });
    }
    return jsonResponse(req, 403, {
      error: "No active purchase entitlement covers this deliverable.",
    });
  }

  const storageAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: signed, error: signError } = await storageAdmin.storage
    .from(BUCKET)
    .createSignedUrl(objectPath, 60, { download: true });

  if (signError || !signed?.signedUrl) {
    return jsonResponse(req, 404, { error: "Deliverable file unavailable." });
  }

  return jsonResponse(req, 200, {
    url: signed.signedUrl,
    expiresInSeconds: 60,
  });
});
