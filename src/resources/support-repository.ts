import { getSupabaseClient } from "@/lib/supabase";
import { requestDeadline } from "@/lib/request-deadline";
import type { Ticket } from "@/workspace/model";
import type { ResourceFile } from "./repository";
import { idPattern } from "./model";

export const supportCategories = [
  "Order and payment",
  "Digital downloads",
  "Hardware delivery",
  "Technical assistance",
  "Project customization",
  "Account issues",
  "Other",
] as const;
type SupportCategory = (typeof supportCategories)[number];
type SupportRequest = {
  topic: SupportCategory;
  subject: string;
  description: string;
  order: string | null;
  project: string | null;
};

export class SupportRequestError extends Error {
  constructor(
    message: string,
    readonly needsSignIn = false,
  ) {
    super(message);
  }
}

export function supportRequestFields(form: FormData): SupportRequest {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const topic = supportCategories.find((category) => category === text("topic"));
  const subject = text("subject");
  const description = text("body");
  const order = text("order") || null;
  const project = text("project") || null;
  if (!topic) throw new SupportRequestError("Choose an issue category.");
  if (subject.length < 3 || subject.length > 120)
    throw new SupportRequestError("Enter a subject between 3 and 120 characters.");
  if (description.length < 10 || description.length > 2000)
    throw new SupportRequestError("Enter a description between 10 and 2,000 characters.");
  if ((order && order.length > 120) || (project && project.length > 120))
    throw new SupportRequestError("Choose a listed order or project.");
  return { topic, subject, description, order, project };
}

export async function submitSupportTicket(key: string, request: SupportRequest) {
  const result = await getSupabaseClient()
    .rpc("submit_support_ticket", {
      request_id: key,
      issue_topic: request.topic,
      issue_subject: request.subject,
      issue_body: request.description,
      related_order: request.order,
      related_project: request.project,
    })
    .abortSignal(requestDeadline(15_000));
  if (result.status === 401 || result.error?.code === "PGRST301")
    throw new SupportRequestError("Your session has expired. Sign in again to continue.", true);
  if (result.error?.code === "PT429")
    throw new SupportRequestError("You’ve reached the hourly request limit. Try again later.");
  if (result.error?.code === "42501")
    throw new SupportRequestError(
      "That order or project is unavailable. Update the selection and try again.",
    );
  if (result.error?.code === "22023")
    throw new SupportRequestError("Check your issue category, subject, and description.");
  if (result.error?.code === "PGRST202")
    throw new SupportRequestError(
      "New support requests are temporarily unavailable. You can still track existing tickets.",
    );
  if (result.error || typeof result.data !== "string" || !idPattern.test(result.data))
    throw new SupportRequestError(
      "We couldn’t confirm your request. Try again to check the same submission.",
    );
  return result.data;
}

export type SupportTicket = Ticket & {
  order_id: string | null;
  project_id?: string | null;
  projects?: { title: string } | null;
  assigned_to: string | null;
};
type Message = {
  id: string;
  body: string;
  created_at: string;
  author_role: "customer" | "support";
};
const ticketFields = "id,subject,topic,body,status,created_at,order_id,assigned_to";
const messageFields = "id,body,created_at,author_role";

export async function loadConversation(id: string) {
  const db = getSupabaseClient();
  const readTicket = (columns: string) =>
    db.from("customer_tickets").select(columns).eq("id", id).maybeSingle<SupportTicket>();
  let ticket = await readTicket(ticketFields + ",project_id,projects(title)");
  if (ticket.error && ["42703", "PGRST200", "PGRST204"].includes(ticket.error.code))
    ticket = await readTicket(ticketFields);
  if (ticket.error) throw new Error("Could not load this conversation.");
  if (!ticket.data) return null;
  const [messages, files] = await Promise.all([
    db
      .from("customer_support_replies")
      .select(messageFields)
      .eq("ticket_id", id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(51)
      .returns<Message[]>(),
    db
      .from("support_attachments")
      .select("id,file_name")
      .eq("ticket_id", id)
      .order("created_at")
      .returns<ResourceFile[]>(),
  ]);
  if (messages.error || files.error) throw new Error("Could not load this conversation.");
  return { ticket: ticket.data, messages: messages.data, files: files.data };
}

export async function loadEarlierMessages(ticketId: string, offset: number) {
  const result = await getSupabaseClient()
    .from("customer_support_replies")
    .select(messageFields)
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + 50)
    .returns<Message[]>();
  if (result.error) throw new Error("Could not load earlier messages.");
  return result.data;
}

export async function postSupportMessage(id: string, ticket: string, body: string) {
  const db = getSupabaseClient();
  const result = await db.from("customer_support_replies").insert({ id, ticket_id: ticket, body });
  if (result.error?.code === "23505") {
    const existing = await db
      .from("customer_support_replies")
      .select("id")
      .eq("id", id)
      .eq("ticket_id", ticket)
      .maybeSingle();
    if (!existing.error && existing.data) return;
  }
  if (result.error) throw new Error("Could not send the message.");
}

export async function loadSupportQueue(assignedTo?: string) {
  const query = getSupabaseClient().from("customer_tickets").select(ticketFields);
  if (assignedTo) query.eq("assigned_to", assignedTo);
  const result = await query
    .order("updated_at", { ascending: false })
    .limit(100)
    .returns<SupportTicket[]>();
  if (result.error) throw new Error("Could not load support tickets.");
  return result.data;
}

export async function loadStaff() {
  const result = await getSupabaseClient()
    .from("support_staff")
    .select("user_id,label")
    .eq("active", true)
    .order("label")
    .returns<{ user_id: string; label: string }[]>();
  if (result.error) throw new Error("Could not load staff.");
  return result.data;
}

export async function updateTicket(id: string, status: string, assignment?: string | null) {
  const result = await getSupabaseClient()
    .from("customer_tickets")
    .update({ status, ...(assignment !== undefined ? { assigned_to: assignment } : {}) })
    .eq("id", id)
    .select("id")
    .single();
  if (result.error) throw new Error("Could not update the ticket.");
}
