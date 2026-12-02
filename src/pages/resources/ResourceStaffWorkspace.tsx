import { useCallback, useState } from "react";
import { DataView, RouteRow, SectionTitle, TextLink } from "@/components/workspace/WorkspaceUI";
import { Field, SettingsForm } from "@/components/workspace/SettingsForm";
import {
  disciplineLabel,
  disciplines,
  docTopicLabel,
  docTopics,
  guideTopicLabel,
  guideTopics,
  helpTopicLabel,
  idPattern,
  kindLabel,
  readDocTopic,
  readGuideTopic,
  type DocTopic,
  type GuideTopic,
  type HelpTopic,
  type KnowledgeEntry,
  type ResourceKind,
} from "@/resources/model";
import { loadEditorialEntries, loadResourceRoles, saveKnowledge } from "@/resources/repository";
import { loadSupportQueue } from "@/resources/support-repository";
import { useCustomerData } from "@/workspace/use-customer-data";
import { statusLabel } from "@/workspace/model";
import { AttachmentUpload, TicketConversation } from "./TicketConversation";

export function ResourceStaffWorkspace({
  owner,
  editorial,
}: {
  owner: string;
  editorial: boolean;
}) {
  const role = useCustomerData(owner, loadResourceRoles);
  return (
    <DataView {...role}>
      {({ admin, staff }) => {
        if ((!admin && !staff) || (editorial && !admin)) {
          return (
            <p className="workspace-feedback" role="status">
              This workspace is available to authorized team members.
            </p>
          );
        }
        return (
          <div className="grid gap-5">
            <nav aria-label="Team tools" className="flex flex-wrap gap-x-5">
              {admin && <TextLink href="/admin/resources">Resource editor</TextLink>}
              <TextLink href="/admin/support">Support queue</TextLink>
            </nav>
            {editorial ? (
              <EditorialLibrary owner={owner} />
            ) : (
              <SupportQueue owner={owner} admin={admin} />
            )}
          </div>
        );
      }}
    </DataView>
  );
}

function EditorialLibrary({ owner }: { owner: string }) {
  const query = useCustomerData(owner, loadEditorialEntries);
  const [selected, setSelected] = useState("");
  return (
    <DataView {...query}>
      {(entries) => {
        const entry = entries.find(({ id }) => id === selected);
        return (
          <div className="grid gap-4">
            <label className="field-label">
              Resource to edit
              <select
                className="workspace-input"
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
              >
                <option value="">New entry</option>
                {entries.map(({ id, title, published }) => (
                  <option value={id} key={id}>
                    {title}
                    {published ? "" : " (draft)"}
                  </option>
                ))}
              </select>
            </label>
            <EditorialForm
              key={entry?.id ?? "new"}
              entry={entry}
              onSaved={(id) => {
                setSelected(id);
                query.retry();
              }}
            />
            {entry?.kind === "doc" && (
              <section className="rounded-lg border border-line bg-white p-4">
                <SectionTitle>Documentation files</SectionTitle>
                <AttachmentUpload id={entry.id} documentOnly onUploaded={() => {}} />
              </section>
            )}
          </div>
        );
      }}
    </DataView>
  );
}

function EditorialForm({
  entry,
  onSaved,
}: {
  entry?: KnowledgeEntry;
  onSaved: (id: string) => void;
}) {
  const [kind, setKind] = useState<ResourceKind>(entry?.kind ?? "guide");
  return (
    <SettingsForm
      saveLabel="Save entry"
      onSave={async (form) => {
        const value = (name: string) => String(form.get(name) ?? "").trim();
        const saved = await saveKnowledge(entry?.id ?? null, {
          slug: value("slug"),
          kind,
          discipline: disciplines.find((discipline) => discipline === value("discipline")) ?? null,
          help_topic: kind === "help" ? ((value("help_topic") || null) as HelpTopic | null) : null,
          guide_topic:
            kind === "guide" ? (readGuideTopic(value("guide_topic")) as GuideTopic | null) : null,
          doc_topic: kind === "doc" ? (readDocTopic(value("doc_topic")) as DocTopic | null) : null,
          title: value("title"),
          summary: value("summary"),
          body: value("body"),
          published: form.has("published"),
        });
        onSaved(saved.id);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">
          Resource type
          <select
            name="kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as ResourceKind)}
            className="workspace-input"
          >
            {(["guide", "doc", "help"] as const).map((kind) => (
              <option key={kind} value={kind}>
                {kindLabel[kind]}
              </option>
            ))}
          </select>
        </label>
        {kind === "help" ? (
          <label className="field-label">
            Help topic
            <select
              name="help_topic"
              defaultValue={entry?.help_topic ?? ""}
              className="workspace-input"
            >
              <option value="">General</option>
              {Object.entries(helpTopicLabel).map(([topic, label]) => (
                <option key={topic} value={topic}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <label className="field-label">
              Discipline
              <select
                name="discipline"
                defaultValue={entry?.discipline ?? ""}
                className="workspace-input"
              >
                <option value="">General</option>
                {disciplines.map((discipline) => (
                  <option key={discipline} value={discipline}>
                    {disciplineLabel[discipline]}
                  </option>
                ))}
              </select>
            </label>
            {kind === "guide" && (
              <label className="field-label sm:col-span-2">
                Guide topic
                <select
                  name="guide_topic"
                  defaultValue={entry?.guide_topic ?? ""}
                  className="workspace-input"
                >
                  <option value="">Auto / General</option>
                  {guideTopics.map((topic) => (
                    <option key={topic} value={topic}>
                      {guideTopicLabel[topic]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {kind === "doc" && (
              <label className="field-label sm:col-span-2">
                Documentation topic
                <select
                  name="doc_topic"
                  defaultValue={entry?.doc_topic ?? ""}
                  className="workspace-input"
                >
                  <option value="">Auto / General</option>
                  {docTopics.map((topic) => (
                    <option key={topic} value={topic}>
                      {docTopicLabel[topic]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
      </div>
      <Field
        name="title"
        label="Title"
        required
        defaultValue={entry?.title}
        minLength={4}
        maxLength={160}
      />
      <Field
        name="slug"
        label="URL slug"
        required
        defaultValue={entry?.slug}
        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
        maxLength={80}
      />
      <Field
        name="summary"
        label="Summary"
        required
        defaultValue={entry?.summary}
        minLength={12}
        maxLength={400}
      />
      <label className="field-label">
        Article text
        <textarea
          name="body"
          className="workspace-input"
          required
          rows={9}
          minLength={20}
          maxLength={20000}
          defaultValue={entry?.body}
        />
        <span className="text-xs font-normal text-muted">
          Article text is public after publishing. Attach protected documents using the file panel.
        </span>
      </label>
      <label className="flex min-h-11 items-center gap-2 font-semibold">
        <input type="checkbox" name="published" defaultChecked={entry?.published} />
        Publish in the Resources library
      </label>
    </SettingsForm>
  );
}

function SupportQueue({ owner, admin }: { owner: string; admin: boolean }) {
  const target = new URLSearchParams(window.location.search).get("ticket");
  const load = useCallback(() => loadSupportQueue(admin ? undefined : owner), [admin, owner]);
  const query = useCustomerData(owner, load);
  if (target) {
    return idPattern.test(target) ? (
      <TicketConversation id={target} staff={{ owner, admin }} />
    ) : (
      <p role="status">Ticket unavailable.</p>
    );
  }
  return (
    <section>
      <SectionTitle>{admin ? "Customer tickets" : "Assigned tickets"}</SectionTitle>
      <DataView {...query}>
        {(tickets) =>
          tickets.length ? (
            <div className="workspace-list">
              {tickets.map((ticket) => (
                <RouteRow
                  key={ticket.id}
                  href={"/admin/support?ticket=" + ticket.id}
                  title={ticket.subject}
                  detail={ticket.topic}
                  meta={statusLabel(ticket.status)}
                />
              ))}
            </div>
          ) : (
            <p className="workspace-feedback">There are no tickets in this queue.</p>
          )
        }
      </DataView>
    </section>
  );
}
