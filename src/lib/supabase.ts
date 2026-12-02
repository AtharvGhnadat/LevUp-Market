import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { recordAuthTiming } from "@/auth/auth-timing";
import { logger } from "@/lib/logger";
import { requestDeadline } from "./request-deadline";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "./supabase-config";

export { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "./supabase-config";

type ClientCache = { client?: SupabaseClient };
const cacheKey = Symbol.for("levup.supabase.browser-client");
const browserScope =
  import.meta.env.DEV && typeof window !== "undefined"
    ? (window as Window & { [cacheKey]?: ClientCache })
    : undefined;
// Vite can load multiple versions of this module in the same document.
const cache: ClientCache = browserScope ? (browserScope[cacheKey] ??= {}) : {};
const authRequestTimeoutMs = 12_000;

export function resetSupabaseClientForTesting(): void {
  delete cache.client;
}

/**
 * Returns the client-side Supabase client singleton.
 * Uses the anonymous public key with Row-Level Security enforced.
 * Fails closed if credentials are not configured.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cache.client) {
    return cache.client;
  }

  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  if (!isSupabaseConfigured()) {
    const isTest =
      typeof process !== "undefined" &&
      (process.env.NODE_ENV === "test" || Boolean(process.env.VITEST));
    if (!isTest) {
      logger.warn(
        "integrations",
        "supabase.client.credentials_missing",
        "Supabase credentials missing from environment",
        {
          metadata: {
            hasUrl: Boolean(url),
            hasAnonKey: Boolean(key),
          },
        },
      );
    }
    throw new Error(
      "Supabase client is not configured. Define VITE_SUPABASE_URL and a public Supabase key in your environment.",
    );
  }

  const started = performance.now();
  const authUrl = `${url.replace(/\/+$/, "")}/auth/v1/`;
  cache.client = createClient(url, key, {
    global: {
      fetch: (input, options) => {
        const href = input instanceof Request ? input.url : String(input);
        if (!href.startsWith(authUrl)) return fetch(input, options);
        const signal = options?.signal ?? (input instanceof Request ? input.signal : undefined);
        return fetch(input, {
          ...options,
          signal: requestDeadline(authRequestTimeoutMs, signal),
        });
      },
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      flowType: "pkce",
      detectSessionInUrl: false,
    },
  });
  recordAuthTiming("client.initialize", started);

  return cache.client;
}

/**
 * Lazy proxy export for the client singleton.
 * Ensures module evaluation does not throw in clean environments where Supabase keys are not set.
 */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const client = getSupabaseClient();
    const value = Reflect.get(client, prop);
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});
