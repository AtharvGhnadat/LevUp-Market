import { useState, type FormEvent } from "react";
import { DataView, SectionTitle } from "@/components/workspace/WorkspaceUI";
import { SettingsForm } from "@/components/workspace/SettingsForm";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { ticketPath } from "@/resources/model";
import { uploadResourceFile } from "@/resources/repository";
import {
  loadConversation,
  loadEarlierMessages,
  loadStaff,
  postSupportMessage,
  updateTicket,
  type SupportTicket,
} from "@/resources/support-repository";
import { dateLabel, statusLabel } from "@/workspace/model";
import { useCustomerData } from "@/workspace/use-customer-data";
import { ResourceFileList } from "./ResourceFileList";

type Conversation = NonNullable<Awaited<ReturnType<typeof loadConversation>>>;

export function TicketConversation({
  id,
  staff,
}: {
  id: string;
  staff?: { admin: boolean; owner: string };
}) {
  const query = useCustomerData(id, loadConversation);
  return (
    <DataView {...query}>
      {(value) =>
        value ? (
          <ConversationView value={value} staff={staff} reload={query.retry} />
        ) : (
          <div className="workspace-empty">
            <h2 className="font-display font-semibold">Ticket unavailable</h2>
            <p className="mt-1 text-sm text-muted">
              This ticket could not be found for your account.
            </p>
            <ResourceLink className="workspace-link" href={staff ? "/admin/support" : ticketPath}>
              Back to tickets
            </ResourceLink>
          </div>
        )
      }
    </DataView>
  );
}

function ConversationView({
  value,
  staff,
  reload,
}: {
  value: Conversation;
  staff?: { admin: boolean; owner: string };
  reload: () => void;
}) {
  const { ticket, files } = value;
  const [messages, setMessages] = useState(value.messages.slice(0, 50));
  const [more, setMore] = useState(value.messages.length > 50);
  const [loading, setLoading] = useState(false);
  const [messageError, setMessageError] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());
  const closed = ticket.status === "closed";
  async function earlier() {
    if (loading) return;
    setLoading(true);
    setMessageError(false);
    try {
      const next = await loadEarlierMessages(ticket.id, messages.length);
      setMessages((current) => [
        ...current,
        ...next.slice(0, 50).filter((row) => !current.some(({ id }) => id === row.id)),
      ]);
      setMore(next.length > 50);
    } catch {
      setMessageError(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="grid gap-5">
      <ResourceLink className="workspace-link" href={staff ? "/admin/support" : ticketPath}>
        Back to tickets
      </ResourceLink>
      <section className="rounded-lg border border-line bg-white p-4">
        <p className="text-sm font-medium text-volt-text">
          {statusLabel(ticket.status)} · {ticket.topic}
        </p>
        <h2 className="mt-1 font-display text-xl font-bold wrap-anywhere">{ticket.subject}</h2>
        <p className="mt-1 text-sm text-muted">{dateLabel(ticket.created_at)}</p>
        {ticket.order_id && (
          <p className="mt-1 text-sm wrap-anywhere">
            {staff ? (
              "Order " + ticket.order_id
            ) : (
              <ResourceLink
                className="workspace-link"
                href={"/dashboard/orders?" + new URLSearchParams({ order: ticket.order_id })}
              >
                View order {ticket.order_id}
              </ResourceLink>
            )}
          </p>
        )}
        {ticket.project_id && (
          <p className="mt-1 text-sm wrap-anywhere">
            Related project · {ticket.projects?.title ?? ticket.project_id}
          </p>
        )}
        <p className="mt-3 whitespace-pre-wrap wrap-anywhere">{ticket.body}</p>
      </section>
      {staff && <TicketControls ticket={ticket} staff={staff} reload={reload} />}
      <section>
        <SectionTitle>Conversation</SectionTitle>
        {messages.length === 0 && <p className="mt-2 text-sm text-muted">No replies yet.</p>}
        {more && (
          <button
            type="button"
            className="workspace-link"
            onClick={() => void earlier()}
            disabled={loading}
          >
            {loading ? "Loading…" : "Load earlier messages"}
          </button>
        )}
        {messageError && (
          <p className="text-sm text-volt-text" role="alert">
            Could not load earlier messages.
          </p>
        )}
        <ol className="my-3 grid gap-2">
          {[...messages].reverse().map((message) => (
            <li className="rounded-lg border border-line bg-white p-3 sm:p-4" key={message.id}>
              <p className="text-sm font-semibold">
                {message.author_role === "support" ? "LevUp Support" : staff ? "Customer" : "You"}{" "}
                <span className="ms-2 font-normal text-muted">{dateLabel(message.created_at)}</span>
              </p>
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{message.body}</p>
            </li>
          ))}
        </ol>
        {!closed ? (
          <SettingsForm
            saveLabel="Send reply"
            onSave={async (values) => {
              await postSupportMessage(
                requestId,
                ticket.id,
                String(values.get("body") ?? "").trim(),
              );
              reload();
            }}
          >
            <label className="field-label">
              Reply
              <textarea
                name="body"
                className="workspace-input"
                rows={3}
                required
                maxLength={8000}
              />
            </label>
          </SettingsForm>
        ) : (
          <p className="text-sm text-muted">
            This ticket is closed. Open a new ticket if you need more help.
          </p>
        )}
      </section>
      <section className="rounded-lg border border-line bg-white p-4">
        <SectionTitle>Attachments</SectionTitle>
        {files.length ? (
          <ResourceFileList files={files} operation="download-support" />
        ) : (
          <p className="mt-2 text-sm text-muted">No files attached.</p>
        )}
        {!closed && files.length < 10 && <AttachmentUpload id={ticket.id} onUploaded={reload} />}
      </section>
    </div>
  );
}

export function AttachmentUpload({
  id,
  onUploaded,
  documentOnly = false,
}: {
  id: string;
  onUploaded: () => void;
  documentOnly?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const file = values.get("file");
    const project = String(values.get("project") ?? "").trim();
    setError("");
    setComplete(false);
    if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      setError("Choose a file up to 5 MB.");
      return;
    }
    setBusy(true);
    try {
      await uploadResourceFile(
        documentOnly ? "upload-doc" : "upload-support",
        id,
        file,
        project || undefined,
      );
      form.reset();
      setComplete(true);
      onUploaded();
    } catch {
      setError("Could not attach this file. Check the file type, size, and access.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="mt-3 grid gap-2" onSubmit={(event) => void submit(event)}>
      {documentOnly && (
        <label className="field-label">
          Catalog project ID (optional)
          <input
            name="project"
            maxLength={120}
            pattern="[a-zA-Z0-9_\\-]+"
            className="workspace-input"
          />
          <span className="text-xs font-normal text-muted">
            Set a project ID for a purchase-restricted file. Only attach public files without a
            project ID.
          </span>
        </label>
      )}
      <label className="field-label">
        {documentOnly ? "Attach PDF (up to 5 MB)" : "Attach PDF, PNG, or JPEG (up to 5 MB)"}
        <input
          name="file"
          type="file"
          accept={documentOnly ? ".pdf" : ".pdf,.png,.jpg,.jpeg"}
          required
          className="workspace-input"
          disabled={busy}
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="justify-self-start min-h-11 rounded-md bg-alloy px-4 text-sm font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Uploading…" : "Upload file"}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {complete && (
        <p className="form-confirmation" role="status">
          File attached.
        </p>
      )}
    </form>
  );
}

function TicketControls({
  ticket,
  staff,
  reload,
}: {
  ticket: SupportTicket;
  staff: { admin: boolean; owner: string };
  reload: () => void;
}) {
  const team = useCustomerData(staff.owner, loadStaff);
  return (
    <section>
      <SectionTitle>Ticket management</SectionTitle>
      <SettingsForm
        onSave={async (form) => {
          await updateTicket(
            ticket.id,
            String(form.get("status")),
            staff.admin && form.has("assignment")
              ? String(form.get("assignment")) || null
              : undefined,
          );
          reload();
        }}
      >
        <label className="field-label">
          Status
          <select name="status" className="workspace-input" defaultValue={ticket.status}>
            <option value="received">Received</option>
            <option value="in_review">In review</option>
            <option value="closed">Closed</option>
          </select>
        </label>
        {staff.admin && (
          <DataView {...team}>
            {(members) => (
              <label className="field-label">
                Assigned to
                <select
                  name="assignment"
                  className="workspace-input"
                  defaultValue={ticket.assigned_to ?? ""}
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.user_id} value={member.user_id}>
                      {member.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </DataView>
        )}
      </SettingsForm>
    </section>
  );
}
