import { ArrowRight, Paperclip } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { safeAuthDestination } from "@/auth/auth-navigation";
import { discardAuthSession } from "@/auth/verify-session";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { getSupabaseClient } from "@/lib/supabase";
import { ticketPath } from "@/resources/model";
import { navigateResource } from "@/resources/navigation";
import { uploadResourceFile } from "@/resources/repository";
import {
  submitSupportTicket,
  SupportRequestError,
  supportCategories,
  supportRequestFields,
} from "@/resources/support-repository";
import { dateLabel, isPurchased } from "@/workspace/model";
import { loadOrders } from "@/workspace/repository";
import { useCustomerData } from "@/workspace/use-customer-data";
import { checkedFile } from "../../../supabase/functions/resource-files/validation";

type Draft = {
  owner: string;
  key: string;
  expires: number;
  fields: ReturnType<typeof supportRequestFields>;
};
// Keep an interrupted attempt in memory so only the same signed-in account can resume it.
let interrupted: Draft | undefined;

const inputControl =
  "mt-1.5 block min-h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm sm:text-[0.9375rem] font-normal text-alloy placeholder:text-muted/75 transition-colors duration-150 focus:border-volt-text";

function RequiredLabel({ htmlFor, label }: { htmlFor: string; label: string }) {
  return (
    <div className="flex items-center gap-1 text-sm font-semibold text-alloy">
      <label htmlFor={htmlFor}>{label}</label>
      <span aria-hidden="true" className="text-volt-text">
        *
      </span>
    </div>
  );
}

export function SupportRequestForm({
  owner,
  ownerEmail,
  search,
}: {
  owner: string;
  ownerEmail?: string;
  search: string;
}) {
  const fieldId = useId();
  const topicId = `${fieldId}-topic`;
  const orderId = `${fieldId}-order`;
  const projectId = `${fieldId}-project`;
  const subjectId = `${fieldId}-subject`;
  const bodyId = `${fieldId}-body`;
  const attachmentId = `${fieldId}-attachment`;
  const params = new URLSearchParams(search);
  const initialOrder = params.get("order");
  const [draft] = useState(() => {
    if (interrupted?.owner === owner && interrupted.expires > Date.now()) return interrupted;
  });
  const [requestId] = useState(() => draft?.key ?? crypto.randomUUID());
  const [order, setOrder] = useState(draft?.fields.order ?? initialOrder ?? "");
  const [project, setProject] = useState(draft?.fields.project ?? "");
  const [attachedName, setAttachedName] = useState("");
  const [feedback, setFeedback] = useState<{ message: string; signIn?: boolean }>();
  const [savedTicket, setSavedTicket] = useState<string>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const orders = useCustomerData(owner, loadOrders);
  const availableOrders = orders.state.status === "ready" ? orders.state.value : [];
  const selectedOrder = availableOrders.some(({ id }) => id === order) ? order : "";
  const projects = new Map<string, string>();
  for (const candidate of availableOrders) {
    if (!isPurchased(candidate) || (selectedOrder && candidate.id !== selectedOrder)) continue;
    for (const item of candidate.order_items)
      projects.set(item.project_id, item.projects?.title ?? item.project_id);
  }
  const defaultTopic =
    draft?.fields.topic ??
    (initialOrder || params.get("topic") === "order"
      ? "Order and payment"
      : params.get("topic") === "custom"
        ? "Project customization"
        : "");
  const defaultSubject =
    draft?.fields.subject ??
    (params.get("subject") ?? (initialOrder ? "Order inquiry" : "")).slice(0, 120);
  const returnTo = safeAuthDestination("/resources/support" + search);
  const signInPath = "/login?" + new URLSearchParams({ next: returnTo });

  async function signInAgain() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      const auth = getSupabaseClient().auth;
      const { data, error } = await auth.getSession();
      if (error) throw error;
      if (data.session?.user.id === owner) {
        await discardAuthSession(auth, data.session);
        const current = await auth.getSession();
        if (current.error || current.data.session?.access_token === data.session.access_token)
          throw new Error();
      }
      navigateResource(signInPath);
    } catch {
      setFeedback({
        message: "We couldn’t reopen sign-in. Your request is still here. Try again.",
        signIn: true,
      });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || savedTicket) return;
    const form = new FormData(event.currentTarget);
    const file = form.get("attachment");
    let request: ReturnType<typeof supportRequestFields> | undefined;
    busy.current = true;
    setPending(true);
    setFeedback(undefined);
    try {
      request = supportRequestFields(form);
      if (file instanceof File && file.name && !(await checkedFile(file, false)))
        throw new SupportRequestError("Choose a valid PDF, PNG, or JPEG file up to 5 MB.");
      const id = await submitSupportTicket(requestId, request);
      if (interrupted?.owner === owner) interrupted = undefined;
      const destination = ticketPath + "/" + id;
      if (file instanceof File && file.name) {
        try {
          await uploadResourceFile("upload-support", id, file);
        } catch {
          setSavedTicket(destination);
          return;
        }
      }
      navigateResource(destination);
    } catch (error) {
      const known = error instanceof SupportRequestError ? error : undefined;
      if (known?.needsSignIn && request) {
        const lifetime = 15 * 60_000;
        const attempt = { owner, key: requestId, expires: Date.now() + lifetime, fields: request };
        interrupted = attempt;
        window.setTimeout(() => {
          if (interrupted === attempt) interrupted = undefined;
        }, lifetime);
      }
      setFeedback({
        message:
          known?.message ?? "We couldn’t confirm your request. Try the same submission again.",
        signIn: known?.needsSignIn,
      });
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (savedTicket)
    return (
      <section
        className="rounded-xl border border-line bg-white p-5 sm:p-7"
        aria-labelledby="support-saved-title"
      >
        <h2 id="support-saved-title" className="font-display text-lg font-bold text-alloy">
          Ticket created
        </h2>
        <p className="mt-2 text-sm text-muted" role="status">
          We couldn’t confirm the attachment. Open the ticket to check its files and upload it there
          if needed.
        </p>
        <ResourceLink className="workspace-link mt-3" href={savedTicket}>
          Open ticket
        </ResourceLink>
      </section>
    );

  return (
    <form
      className="min-w-0 rounded-xl border border-line bg-white p-5 sm:p-7"
      onSubmit={(event) => void submit(event)}
      aria-busy={pending}
    >
      <fieldset className="min-w-0 space-y-4" disabled={pending}>
        <legend className="w-full font-display text-xl font-bold tracking-tight text-alloy">
          Submit a support request
        </legend>
        <div className="!mt-1 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4 text-xs text-muted">
          <p>
            Fields marked <span className="font-semibold text-volt-text">*</span> are required
          </p>
          {ownerEmail && <p className="font-mono text-xs text-alloy-soft">Account: {ownerEmail}</p>}
        </div>

        {draft && (
          <p className="rounded-lg border border-line bg-mineral px-3 py-2 text-sm text-alloy-soft">
            Your request details were restored. Add the attachment again if needed.
          </p>
        )}

        <div className="min-w-0">
          <RequiredLabel htmlFor={topicId} label="Issue category" />
          <select
            id={topicId}
            name="topic"
            required
            className={inputControl}
            defaultValue={defaultTopic}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {supportCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor={orderId} className="field-label">
              Related order (optional)
            </label>
            <select
              id={orderId}
              name="order"
              className={inputControl}
              value={selectedOrder}
              disabled={!availableOrders.length}
              onChange={(event) => {
                setOrder(event.target.value);
                setProject("");
              }}
            >
              <option value="">No order</option>
              {availableOrders.map(({ id, created_at }) => (
                <option key={id} value={id}>
                  {id} · {dateLabel(created_at)}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor={projectId} className="field-label">
              Related purchased project (optional)
            </label>
            <select
              id={projectId}
              name="project"
              className={inputControl}
              value={projects.has(project) ? project : ""}
              disabled={!projects.size}
              onChange={(event) => setProject(event.target.value)}
            >
              <option value="">No project</option>
              {[...projects].map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {orders.state.status === "loading" && (
          <p className="text-sm text-muted" role="status">
            Loading your orders…
          </p>
        )}
        {orders.state.status === "error" && (
          <div className="text-sm text-muted" role="status">
            <p>Orders are temporarily unavailable. You can still send a general request.</p>
            <button type="button" className="workspace-link" onClick={orders.retry}>
              Reload orders
            </button>
          </div>
        )}
        {order && !selectedOrder && orders.state.status === "ready" && (
          <p className="text-sm text-muted" role="status">
            The preselected order is unavailable. Choose one of your orders or continue without it.
          </p>
        )}

        <div className="min-w-0">
          <RequiredLabel htmlFor={subjectId} label="Subject" />
          <input
            id={subjectId}
            name="subject"
            type="text"
            required
            minLength={3}
            maxLength={120}
            defaultValue={defaultSubject}
            placeholder="Briefly describe your issue"
            className={inputControl}
          />
        </div>

        <div className="min-w-0">
          <RequiredLabel htmlFor={bodyId} label="Issue description" />
          <textarea
            id={bodyId}
            name="body"
            className={inputControl}
            rows={4}
            required
            minLength={10}
            maxLength={2000}
            placeholder="Include relevant details so we can assist you"
            defaultValue={draft?.fields.description}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor={attachmentId} className="field-label">
            Attachment (optional)
          </label>
          <div className="mt-1.5 rounded-lg border border-dashed border-line bg-mineral/50 p-3.5 transition-colors hover:border-alloy/40">
            <div className="flex items-start gap-3">
              <Paperclip
                size={18}
                strokeWidth={1.5}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-muted"
              />
              <div className="min-w-0 flex-1">
                <input
                  id={attachmentId}
                  className="block w-full cursor-pointer text-xs font-medium text-alloy file:me-3 file:cursor-pointer file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-alloy hover:file:bg-mineral focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                  name="attachment"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  aria-describedby="support-attachment-help"
                  onChange={(event) => {
                    setAttachedName(event.currentTarget.files?.[0]?.name ?? "");
                  }}
                />
                <p id="support-attachment-help" className="mt-1.5 text-xs font-normal text-muted">
                  {attachedName ? `Selected: ${attachedName} · ` : ""}PDF, PNG, or JPEG, up to 5 MB.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted">
          Do not include passwords, payment card details, or private keys.
        </p>
      </fieldset>

      {feedback && (
        <div className="form-error mt-4" role="alert">
          <p>{feedback.message}</p>
          {feedback.signIn && (
            <ResourceLink
              className="workspace-link"
              href={signInPath}
              onClick={(event) => {
                if (
                  event.button ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                event.preventDefault();
                void signInAgain();
              }}
            >
              Sign in again
            </ResourceLink>
          )}
        </div>
      )}

      <button
        type="submit"
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-volt-action px-5 text-sm font-semibold text-white hover:bg-volt-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-150"
        disabled={pending || (Boolean(order) && orders.state.status === "loading")}
      >
        <span>{pending ? "Sending request…" : "Send request"}</span>
        <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </form>
  );
}
