import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { to } from "@/lib/routes";
import * as browser from "@/notifications/browser";
const topics = {
  account: "Account",
  orders: "Orders",
  payments: "Payments",
  custom: "Custom builds",
  deliverables: "Project files",
  support: "Support",
  promotions: "Offers and announcements",
} as const;
const routes = {
  account: "/account",
  orders: "/dashboard/orders",
  payments: "/dashboard/orders",
  custom: "/dashboard/custom-requests",
  deliverables: "/dashboard/projects",
  support: "/dashboard/messages",
  promotions: "/projects",
};
type Topic = keyof typeof topics;
type Entry = {
  id: number;
  title: string;
  body: string;
  category: Topic;
  created_at: string;
  read_at: string | null;
};
export function NotificationCenter({ owner }: { owner: string }) {
  const [filter, setFilter] = useState("");
  const [pages, setPages] = useState<number[]>([]);
  const cursor = pages[pages.length - 1];
  const limit = 20;
  const [rows, setRows] = useState<Entry[]>([]);
  const [unread, setUnread] = useState(0);
  const [muted, setMuted] = useState<string[]>([]);
  const [promos, setPromos] = useState(false);
  const [ready, setReady] = useState(false);
  const [more, setMore] = useState(false);
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, reload] = useState(0);
  const db = getSupabaseClient();
  useEffect(() => {
    let active = true;
    browser
      .pushSupported()
      .then((ok) => {
        if (active) {
          setSupported(ok);
          setEnabled(ok && browser.deviceEnabled(owner));
        }
      })
      .catch(() => {});
    const refresh = () => reload((v) => v + 1);
    window.addEventListener("levup:notification", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("levup:notification", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [owner]);
  useEffect(() => {
    let live = true;
    async function read() {
      let query = db
        .from("notifications")
        .select("id,title,body,category,created_at,read_at")
        .eq("user_id", owner)
        .is("archived_at", null)
        .order("id", { ascending: false })
        .limit(limit + 1);
      if (cursor !== undefined) query = query.lt("id", cursor);
      if (filter) query = query.eq("category", filter);
      const [inbox, prefs, count] = await Promise.all([
        query,
        db
          .from("notification_preferences")
          .select("muted,promotions")
          .eq("user_id", owner)
          .maybeSingle(),
        db
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", owner)
          .is("archived_at", null)
          .is("read_at", null),
      ]);
      if (inbox.error || prefs.error || count.error) throw Error();
      if (live) {
        setRows(inbox.data.slice(0, limit) as Entry[]);
        setMore(inbox.data.length > limit);
        setUnread(count.count ?? 0);
        setMuted(prefs.data?.muted ?? []);
        setPromos(prefs.data?.promotions ?? false);
        setReady(true);
      }
    }
    read().catch(() => {
      if (live) setError("Could not load notification settings and history. Please retry.");
    });
    return () => {
      live = false;
    };
  }, [db, owner, revision, filter, cursor]);
  async function act(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
      reload((v) => v + 1);
    } catch {
      setError(
        "The change could not be saved. Check your connection and browser permissions, then retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function saveTopic(topic: Topic, on: boolean) {
    const { error } = await db.rpc("set_notification_preference", { topic, enabled: on });
    if (error) throw error;
  }
  async function mark(id: number, column: "archived_at" | "read_at") {
    const { error } = await db
      .from("notifications")
      .update({ [column]: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", owner);
    if (error) throw error;
  }
  return (
    <div className="space-y-5">
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className="workspace-link"
            onClick={() => {
              setError("");
              reload((v) => v + 1);
            }}
          >
            Retry
          </button>
        </p>
      )}
      <section className="rounded-lg border border-line bg-white p-5">
        <h2 className="workspace-section-title">Browser notifications</h2>
        <p>Get updates on this device about orders, files and custom builds.</p>
        {supported ? (
          <button
            className="workspace-link"
            disabled={busy || !ready}
            onClick={() =>
              void act(async () => {
                if (enabled) await browser.disableDevice(owner);
                else await browser.enableDevice(owner);
                setEnabled(!enabled);
              })
            }
          >
            {enabled ? "Disable browser notifications" : "Enable browser notifications"}
          </button>
        ) : (
          <p className="text-sm text-muted">Your updates are available in this inbox.</p>
        )}
        <details>
          <summary className="min-h-11 cursor-pointer content-center">Delivery preferences</summary>
          <fieldset disabled={busy || !ready}>
            {(Object.keys(topics) as Topic[]).map((k) => (
              <label key={k} className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={k === "promotions" ? promos : !muted.includes(k)}
                  onChange={(e) => void act(() => saveTopic(k, e.target.checked))}
                />
                {topics[k]}
              </label>
            ))}
          </fieldset>
        </details>
      </section>
      <section>
        <h2 className="workspace-section-title">Inbox {ready && <span>({unread} unread)</span>}</h2>
        <label>
          Filter by topic{" "}
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPages([]);
            }}
          >
            <option value="">All updates</option>
            {Object.entries(topics).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {ready && !rows.length && <p className="py-4">No updates for this view.</p>}
        <ul>
          {rows.map((row) => (
            <li key={row.id} className="border-b border-line py-4">
              <h3 className="font-semibold">{row.title}</h3>
              <p>{row.body}</p>
              <time className="text-sm text-muted">
                {new Date(row.created_at).toLocaleString()}
              </time>
              <div className="flex flex-wrap gap-x-4">
                <a className="workspace-link" href={to(routes[row.category])}>
                  Open {topics[row.category]}
                </a>
                {!row.read_at && (
                  <button
                    className="workspace-link"
                    disabled={busy}
                    onClick={() => void act(() => mark(row.id, "read_at"))}
                  >
                    Mark read
                  </button>
                )}
                <button
                  className="workspace-link"
                  disabled={busy}
                  onClick={() => void act(() => mark(row.id, "archived_at"))}
                >
                  Archive
                </button>
              </div>
            </li>
          ))}
        </ul>
        {pages.length > 0 && (
          <button className="workspace-link me-4" onClick={() => setPages(pages.slice(0, -1))}>
            Previous page
          </button>
        )}
        {more && (
          <button
            className="workspace-link"
            onClick={() => setPages([...pages, rows[rows.length - 1].id])}
          >
            Next page
          </button>
        )}
      </section>
    </div>
  );
}
