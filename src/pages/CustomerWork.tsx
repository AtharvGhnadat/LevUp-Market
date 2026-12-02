import { useCallback, useState } from "react";
import { ArrowRight, Download, FileText, Package } from "lucide-react";
import { useAuth } from "@/auth/auth-context";
import { categories } from "@/data/categories";
import { to } from "@/lib/routes";
import {
  DataView,
  EmptyState,
  RouteRow,
  SectionTitle,
  TextLink,
} from "@/components/workspace/WorkspaceUI";
import { Field, SettingsForm } from "@/components/workspace/SettingsForm";
import {
  dateLabel,
  isPurchased,
  statusLabel,
  ticketTopics,
  type Entitlement,
  type Order,
} from "@/workspace/model";
import {
  markRepliesRead,
  createTicket,
  loadOrder,
  loadOrders,
  loadProfile,
  loadProjects,
  loadReplies,
  loadRequests,
  loadTickets,
} from "@/workspace/repository";
import { useCustomerData } from "@/workspace/use-customer-data";
import { ProfileChecklist } from "./CustomerSettings";
import { ticketPath } from "@/resources/model";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { SupportRequestForm } from "./resources/SupportRequestForm";
import { HardwareStatus, ReceiptButton } from "./CheckoutReturnPage";
import { checkoutReturnPath } from "@/commerce/cart-selection";
import { OrderSummary } from "@/commerce/OrderSummary";
import { paymentStatus } from "@/lib/cashfree";
import { downloadProjectDeliverable } from "@/catalog/project-detail-repository";
import { orderPattern } from "../../supabase/functions/_shared/commerce-types";

function orderUrl(id: string) {
  return "/dashboard/orders?" + new URLSearchParams({ order: id });
}
const money = (order: Order) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: order.currency,
    minimumFractionDigits: 0,
  }).format(order.total_paise / 100);
function OrderRow({ order }: { order: Order }) {
  return (
    <RouteRow
      href={orderUrl(order.id)}
      title={order.order_items[0]?.projects?.title ?? "Order " + order.id}
      detail={statusLabel(order.status) + " · " + dateLabel(order.created_at)}
      meta={money(order)}
    />
  );
}
export function Overview({ owner }: { owner: string }) {
  const profile = useCustomerData(owner, loadProfile),
    projects = useCustomerData(owner, loadProjects),
    requests = useCustomerData(owner, loadRequests),
    messages = useCustomerData(owner, loadReplies);
  return (
    <div className="overview-grid">
      <div className="min-w-0 space-y-8">
        <section>
          <SectionTitle>Recent orders</SectionTitle>
          <DataView {...projects}>
            {({ orders, files }) =>
              orders.length ? (
                <>
                  <div className="workspace-list">
                    {orders.slice(0, 3).map((order) => (
                      <OrderRow key={order.id} order={order} />
                    ))}
                  </div>
                  {files.length > 0 && (
                    <TextLink href="/dashboard/projects">
                      View available deliverables ({files.length})
                    </TextLink>
                  )}
                </>
              ) : (
                <EmptyState
                  title="Start with a project"
                  href="/projects"
                  action="Browse the catalog"
                >
                  Your order history and delivery progress will appear here after an order is
                  recorded.
                </EmptyState>
              )
            }
          </DataView>
        </section>
        <section>
          <SectionTitle>Custom requests</SectionTitle>
          <DataView {...requests}>
            {(rows) =>
              rows.length ? (
                <RouteRow
                  href="/dashboard/custom-requests"
                  title={rows[0].title}
                  detail={statusLabel(rows[0].status)}
                />
              ) : (
                <TextLink href="/custom-project">Prepare your first engineering brief</TextLink>
              )
            }
          </DataView>
        </section>
        <section>
          <SectionTitle>Support updates</SectionTitle>
          <DataView {...messages}>
            {(rows) =>
              rows.length ? (
                <RouteRow
                  href="/dashboard/messages"
                  title={rows[0].customer_tickets.subject}
                  detail={"Reply received " + dateLabel(rows[0].created_at)}
                />
              ) : (
                <p className="text-sm text-muted">
                  You have no support replies.{" "}
                  <a href={to("/dashboard/support")} className="underline">
                    Visit support
                  </a>
                </p>
              )
            }
          </DataView>
        </section>
      </div>
      <aside className="min-w-0">
        <DataView {...profile}>
          {(p) => (
            <>
              <ProfileChecklist profile={p} />
              {p.preferred_categories.length > 0 && (
                <section className="mt-5">
                  <SectionTitle>Your categories</SectionTitle>
                  {categories
                    .filter((c) => p.preferred_categories.includes(c.slug))
                    .map((c) => (
                      <RouteRow key={c.slug} href={"/projects?category=" + c.slug} title={c.name} />
                    ))}
                </section>
              )}
            </>
          )}
        </DataView>
      </aside>
    </div>
  );
}
export function CustomerOrders({ owner, id }: { owner: string; id: string | null }) {
  return id ? <OrderDetail owner={owner} id={id} /> : <OrderHistory owner={owner} />;
}
function OrderHistory({ owner }: { owner: string }) {
  const orders = useCustomerData(owner, loadOrders);
  return (
    <DataView {...orders}>
      {(rows) =>
        rows.length ? (
          <div className="workspace-list">
            {rows.map((o) => (
              <OrderRow key={o.id} order={o} />
            ))}
          </div>
        ) : (
          <EmptyState title="No orders yet" href="/projects" action="Explore projects">
            When you place an order, its package, amount and status will appear here.
          </EmptyState>
        )
      }
    </DataView>
  );
}
function OrderDetail({ owner, id }: { owner: string; id: string }) {
  const fetchOrder = useCallback((user: string) => loadOrder(user, id), [id]);
  const order = useCustomerData(owner, fetchOrder);
  return (
    <>
      <TextLink href="/dashboard/orders">Back to orders</TextLink>
      <DataView {...order}>
        {(o) =>
          o ? (
            <>
              <div className="identity-summary">
                <span className="field-label">Order reference</span>
                <strong className="font-mono text-base wrap-anywhere">{o.id}</strong>
                <p>
                  {dateLabel(o.created_at)} · {statusLabel(o.status)} · {money(o)}
                </p>
              </div>
              <SectionTitle>Project packages</SectionTitle>
              {o.order_items.length ? (
                o.order_items.map((item) => (
                  <p key={item.id} className="workspace-row">
                    {item.projects?.title ?? item.project_id}
                    <span className="text-sm">{item.package_name}</span>
                  </p>
                ))
              ) : (
                <p className="text-muted">This order has no recorded packages.</p>
              )}
              {orderPattern.test(o.id) && (
                <CommerceOrderDetails
                  key={o.id}
                  owner={owner}
                  orderId={o.id}
                  pending={o.status === "pending_payment"}
                />
              )}
              <TextLink href={"/dashboard/support?" + new URLSearchParams({ order: o.id })}>
                Get order support
              </TextLink>
            </>
          ) : (
            <EmptyState title="Order unavailable" href="/dashboard/orders" action="View my orders">
              This order could not be found in your workspace.
            </EmptyState>
          )
        }
      </DataView>
    </>
  );
}

function CommerceOrderDetails({
  owner,
  orderId,
  pending,
}: {
  owner: string;
  orderId: string;
  pending: boolean;
}) {
  const load = useCallback(() => paymentStatus(orderId), [orderId]);
  const query = useCustomerData(owner, load);
  return (
    <div className="mt-4 space-y-4">
      {pending && <TextLink href={checkoutReturnPath(orderId)}>Check or continue payment</TextLink>}
      <DataView {...query}>
        {(order) => (
          <>
            <OrderSummary quote={order.quote} paid={order.state === "paid"} />
            {order.fulfillment && <HardwareStatus fulfillment={order.fulfillment} />}
            {order.hasReceipt && <ReceiptButton orderId={orderId} />}
          </>
        )}
      </DataView>
    </div>
  );
}

function CatalogFileDownload({ id, name }: { id: string; name: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    setPending(true);
    setError(false);
    try {
      await downloadProjectDeliverable(id);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 border-t border-line px-3 py-1 text-sm sm:px-4">
      <FileText className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="min-w-0 flex-1 font-semibold wrap-anywhere">{name}</span>
      <button
        type="button"
        className="workspace-link ml-auto inline-flex min-h-11 items-center gap-1.5"
        onClick={() => void download()}
        disabled={pending}
        aria-label={"Download " + name}
      >
        <Download className="size-4" aria-hidden />
        {pending ? "Authorizing…" : "Download"}
      </button>
      {error && (
        <p role="alert" className="basis-full text-sm text-red-800">
          This file could not be opened. Try again or contact support.
        </p>
      )}
    </div>
  );
}

function AssignedFiles({ files }: { files: Entitlement[] }) {
  return (
    <>
      <h3 className="bg-mineral/60 px-3 py-2 text-sm font-semibold sm:px-4">
        Assigned deliverables
      </h3>
      {files.map((file) =>
        file.catalog_file_id ? (
          <CatalogFileDownload key={file.id} id={file.catalog_file_id} name={file.file_name} />
        ) : (
          <RouteRow
            key={file.id}
            href={orderUrl(file.order_id)}
            title={file.file_name}
            detail="View order for file delivery"
          />
        ),
      )}
    </>
  );
}

export function CustomerProjects({ owner }: { owner: string }) {
  const query = useCustomerData(owner, loadProjects);
  return (
    <DataView {...query}>
      {({ orders, files }) => {
        const purchased = orders.filter(isPurchased);
        const orderedFiles = new Map<string, Entitlement[]>();
        for (const file of files) {
          const group = orderedFiles.get(file.order_id) ?? [];
          group.push(file);
          orderedFiles.set(file.order_id, group);
        }
        const owned = new Set(orders.map((order) => order.id));
        const otherFiles = files.filter((file) => !owned.has(file.order_id));
        const visibleFiles = purchased
          .flatMap((order) => orderedFiles.get(order.id) ?? [])
          .concat(otherFiles);
        return (
          <div className="space-y-4">
            {purchased.length || otherFiles.length ? (
              <>
                {purchased.map((order) => (
                  <section
                    className="min-w-0 rounded-lg border border-line bg-white"
                    key={order.id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-4 px-3 pt-2 sm:px-4">
                      <p className="min-w-0 text-xs text-muted wrap-anywhere">
                        {statusLabel(order.status)} · {dateLabel(order.created_at)}
                      </p>
                      <a
                        href={to(orderUrl(order.id))}
                        className="workspace-link inline-flex min-h-11 items-center gap-1.5"
                      >
                        View order <ArrowRight className="size-4" aria-hidden />
                      </a>
                    </div>
                    <ul className="space-y-2 px-3 pb-3 sm:px-4">
                      {order.order_items.map((item) => (
                        <li className="flex min-w-0 items-start gap-2.5" key={item.id}>
                          <Package className="mt-0.5 size-4 shrink-0 text-volt-text" aria-hidden />
                          <div className="min-w-0">
                            <h3 className="font-bold wrap-anywhere">
                              {item.projects?.title ?? item.project_id}
                            </h3>
                            <p className="text-sm text-muted">{item.package_name} edition</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {orderedFiles.has(order.id) && (
                      <AssignedFiles files={orderedFiles.get(order.id) ?? []} />
                    )}
                  </section>
                ))}
                {otherFiles.length > 0 && (
                  <section className="min-w-0 rounded-lg border border-line bg-white">
                    <AssignedFiles files={otherFiles} />
                  </section>
                )}
                {visibleFiles.some((file) => !file.catalog_file_id) && (
                  <p className="text-sm text-muted">
                    Contact support for help with legacy file delivery.
                  </p>
                )}
              </>
            ) : (
              <EmptyState title="No assigned projects yet" href="/projects" action="Find a project">
                Purchased packages and assigned files appear here when your order is confirmed.
              </EmptyState>
            )}
          </div>
        );
      }}
    </DataView>
  );
}
export function CustomerRequests({ owner }: { owner: string }) {
  const query = useCustomerData(owner, loadRequests);
  const { state } = useAuth();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  async function download(id: string) {
    if (downloading || state.status !== "signed-in" || state.user.id !== owner) return;
    setDownloading(id);
    setDownloadError(null);
    try {
      const { downloadStoredBriefPdf } = await import("@/custom-project/brief-pdf");
      await downloadStoredBriefPdf(owner, id, state.user.email);
    } catch {
      setDownloadError(id);
    } finally {
      setDownloading(null);
    }
  }
  return (
    <>
      <a href={to("/custom-project")} className="workspace-action">
        Prepare a custom brief
      </a>
      <DataView {...query}>
        {(rows) =>
          rows.length ? (
            <ul className="workspace-list mt-4">
              {rows.map((r) => (
                <li key={r.id} className="workspace-row">
                  <div className="min-w-0">
                    <h2 className="font-display font-semibold wrap-anywhere">{r.title}</h2>
                    <p className="mt-1 text-sm text-muted">
                      {r.category} · {dateLabel(r.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm text-muted">{statusLabel(r.status)}</span>
                    <button
                      type="button"
                      className="workspace-link min-h-11 disabled:opacity-60"
                      disabled={downloading !== null}
                      onClick={() => void download(r.id)}
                      aria-label={"Download brief PDF: " + r.title}
                    >
                      {downloading === r.id ? "Preparing PDF..." : "Download brief PDF"}
                    </button>
                    {downloadError === r.id && (
                      <p role="alert" className="basis-full text-sm text-red-800">
                        Could not download this PDF. Try again.
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No submitted briefs">
              Submit a reviewed specification from the custom development page. Local drafts stay on
              the device where you started them.
            </EmptyState>
          )
        }
      </DataView>
    </>
  );
}
export function CustomerMessages({ owner }: { owner: string }) {
  const query = useCustomerData(owner, loadReplies);
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  async function read(ids: string[]) {
    setBusy(true);
    setFailed(false);
    try {
      await markRepliesRead(ids);
      query.retry();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <DataView {...query}>
      {(rows) =>
        rows.length ? (
          <>
            {rows.some((m) => !m.customer_reply_reads.length) && (
              <button
                className="workspace-link"
                disabled={busy}
                onClick={() =>
                  void read(rows.filter((m) => !m.customer_reply_reads.length).map((m) => m.id))
                }
              >
                {busy ? "Updating…" : "Mark messages as read"}
              </button>
            )}
            {failed && (
              <p className="form-error" role="alert">
                Couldn’t mark messages as read. Try again.
              </p>
            )}
            <ul className="workspace-list">
              {rows.map((m) => (
                <li key={m.id} className="py-4">
                  <h2 className="font-display font-semibold">{m.customer_tickets.subject}</h2>
                  <p className="mt-1 text-xs text-muted">
                    LevUp support · {dateLabel(m.created_at)}
                  </p>
                  <p className="mt-3 whitespace-pre-line wrap-anywhere">{m.body}</p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <EmptyState title="No replies yet" href="/dashboard/support" action="Open support">
            Replies to your support requests will appear here.
          </EmptyState>
        )
      }
    </DataView>
  );
}
export function CustomerSupport({
  owner,
  ticketHistory = false,
}: {
  owner: string;
  ticketHistory?: boolean;
}) {
  const query = useCustomerData(owner, loadTickets);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [confirmation, setConfirmation] = useState("");
  const params = new URLSearchParams(window.location.search);
  const deletion = params.get("topic") === "deletion";
  return (
    <div className="space-y-8">
      {deletion ? (
        <section>
          <SectionTitle>Request account deletion</SectionTitle>
          {confirmation && (
            <div
              className="form-confirmation flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              role="status"
            >
              <span>{confirmation}</span>
              <a
                href={to("/dashboard/messages")}
                className="inline-flex items-center gap-1 font-semibold text-volt-action hover:underline shrink-0 text-xs"
              >
                <span>View replies in Messages</span>
                <ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>
          )}
          <SettingsForm
            key={requestId}
            saveLabel="Send request"
            onSave={async (f) => {
              await createTicket(
                requestId,
                String(f.get("topic")),
                String(f.get("subject")).trim(),
                String(f.get("body")).trim(),
              );
              setConfirmation("Your request was recorded. Replies will appear in Messages.");
              setRequestId(crypto.randomUUID());
              query.retry();
            }}
          >
            <label className="field-label">
              Topic
              <select name="topic" className="workspace-input" defaultValue="Account deletion">
                {ticketTopics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <Field
              label="Subject"
              name="subject"
              required
              minLength={3}
              maxLength={120}
              defaultValue="Account deletion review"
            />
            <label className="field-label">
              How can we help?
              <textarea
                name="body"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                className="workspace-input"
              />
            </label>
            <p className="text-sm text-muted">
              This sends a request for an ownership and retention review. Your account stays active
              during review.
            </p>
          </SettingsForm>
        </section>
      ) : ticketHistory ? (
        <ResourceLink href="/resources/support" className="workspace-link">
          Open a support ticket <ArrowRight size={15} aria-hidden="true" />
        </ResourceLink>
      ) : (
        <SupportRequestForm key={owner} owner={owner} search={window.location.search} />
      )}
      <section>
        <SectionTitle>Your support requests</SectionTitle>
        <DataView {...query}>
          {(rows) =>
            rows.length ? (
              <ul className="workspace-list">
                {rows.map((t) => (
                  <li key={t.id}>
                    <details className="border-b border-line py-2">
                      <summary className="min-h-11 cursor-pointer content-center font-medium wrap-anywhere">
                        {t.subject} · {statusLabel(t.status)}
                      </summary>
                      <p className="text-sm text-muted">
                        {dateLabel(t.created_at)} · {t.topic}
                      </p>
                      <p className="mt-2 whitespace-pre-line wrap-anywhere">{t.body}</p>
                      <ResourceLink className="workspace-link" href={ticketPath + "/" + t.id}>
                        View conversation <ArrowRight size={15} aria-hidden="true" />
                      </ResourceLink>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">You haven’t opened a support request.</p>
            )
          }
        </DataView>
      </section>
    </div>
  );
}
