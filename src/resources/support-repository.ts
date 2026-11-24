import { getSupabaseClient } from "@/lib/supabase";
import type { Ticket } from "@/workspace/model";
import type { ResourceFile } from "./repository";

export type SupportTicket = Ticket & { order_id: string | null; assigned_to: string | null };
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
  const ticket = await db
    .from("customer_tickets")
    .select(ticketFields)
    .eq("id", id)
    .maybeSingle<SupportTicket>();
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
