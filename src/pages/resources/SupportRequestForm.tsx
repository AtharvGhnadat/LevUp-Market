import { useRef, useState, type FormEvent } from "react";
import { safeAuthDestination } from "@/auth/auth-navigation";
import { discardAuthSession } from "@/auth/verify-session";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { Field } from "@/components/workspace/SettingsForm";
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

export function SupportRequestForm({ owner, search }: { owner: string; search: string }) {
  const params = new URLSearchParams(search);
  const initialOrder = params.get("order");
  const [draft] = useState(() => {
    if (interrupted?.owner === owner && interrupted.expires > Date.now()) return interrupted;
  });
  const [requestId] = useState(() => draft?.key ?? crypto.randomUUID());
  const [order, setOrder] = useState(draft?.fields.order ?? initialOrder ?? "");
  const [project, setProject] = useState(draft?.fields.project ?? "");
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
      <section className="settings-form" aria-labelledby="support-saved-title">
        <h2 id="support-saved-title" className="font-display text-lg font-bold">
          Ticket created
        </h2>
        <p className="mt-2 text-sm" role="status">
          We couldn’t confirm the attachment. Open the ticket to check its files and upload it there
          if needed.
        </p>
        <ResourceLink className="workspace-link mt-2" href={savedTicket}>
          Open ticket
        </ResourceLink>
      </section>
    );

  return (
    <form
      className="settings-form min-w-0"
      onSubmit={(event) => void submit(event)}
      aria-busy={pending}
    >
      <fieldset className="min-w-0 space-y-4" disabled={pending}>
        <legend className="mb-4 font-display text-lg font-bold">New support request</legend>
        {draft && (
          <p className="text-sm text-muted">
            Your request details were restored. Add the attachment again if needed.
          </p>
        )}
        <label className="field-label">
          Issue category
          <select name="topic" required className="workspace-input" defaultValue={defaultTopic}>
            <option value="" disabled>
              Choose a category
            </option>
            {supportCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <Field
          label="Subject"
          name="subject"
          required
          minLength={3}
          maxLength={120}
          defaultValue={defaultSubject}
        />
        <label className="field-label">
          Issue description
          <textarea
            name="body"
            className="workspace-input"
            rows={4}
            required
            minLength={10}
            maxLength={2000}
            defaultValue={draft?.fields.description}
          />
        </label>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <label className="field-label min-w-0">
            Related order (optional)
            <select
              name="order"
              className="workspace-input w-full min-w-0"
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
          </label>
          <label className="field-label min-w-0">
            Related purchased project (optional)
            <select
              name="project"
              className="workspace-input w-full min-w-0"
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
          </label>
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
        <label className="field-label min-w-0">
          Attachment (optional)
          <input
            className="workspace-input w-full min-w-0"
            name="attachment"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            aria-describedby="support-attachment-help"
          />
          <span id="support-attachment-help" className="text-sm font-normal text-muted">
            PDF, PNG, or JPEG, up to 5 MB.
          </span>
        </label>
      </fieldset>
      {feedback && (
        <div className="form-error mt-3" role="alert">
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
        className="mt-4 min-h-11 rounded-md bg-alloy px-4 text-sm font-semibold text-white hover:bg-alloy-soft disabled:opacity-60"
        disabled={pending || (Boolean(order) && orders.state.status === "loading")}
      >
        {pending ? "Sending request…" : "Send request"}
      </button>
    </form>
  );
}
