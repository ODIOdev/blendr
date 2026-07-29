"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

const sendSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().trim().min(1).max(5000),
});

const startSchema = z.object({
  studio_id: z.string().uuid(),
  participant_profile_id: z.string().uuid(),
  appointment_id: z.string().uuid().optional(),
  subject: z.string().trim().max(200).optional(),
  body: z.string().trim().min(1).max(5000),
});

export async function listMyConversations() {
  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from("conversation_members")
    .select("conversation_id, last_read_at")
    .eq("profile_id", user.id);

  const ids = (memberships ?? []).map((m) => m.conversation_id);
  if (!ids.length) return { data: [], error: null as string | null };

  const { data, error } = await supabase
    .from("conversations")
    .select("id, studio_id, subject, appointment_id, last_message_at, studios(name)")
    .in("id", ids)
    .is("deleted_at", null)
    .order("last_message_at", { ascending: false, nullsFirst: false });

  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null };
}

export async function getConversationMessages(conversationId: string) {
  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: member } = await supabase
    .from("conversation_members")
    .select("id")
    .eq("conversation_id", conversationId)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!member) return { data: null, error: "Conversation not found" };

  const [{ data: conversation }, { data: messages }] = await Promise.all([
    supabase
      .from("conversations")
      .select("id, studio_id, subject, appointment_id, studios(name)")
      .eq("id", conversationId)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id, body, sender_id, created_at, message_type")
      .eq("conversation_id", conversationId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(200),
  ]);

  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("profile_id", user.id);

  return {
    data: {
      conversation,
      messages: messages ?? [],
      currentUserId: user.id,
    },
    error: null as string | null,
  };
}

export async function sendMessage(input: unknown) {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid message" };
  }

  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: member } = await supabase
    .from("conversation_members")
    .select("id")
    .eq("conversation_id", parsed.data.conversation_id)
    .eq("profile_id", user.id)
    .maybeSingle();

  if (!member) return { error: "Not a conversation member" };

  const { data: message, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: parsed.data.conversation_id,
      sender_id: user.id,
      body: parsed.data.body,
      message_type: "text",
    })
    .select("*")
    .single();

  if (error) return { error: error.message };

  await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", parsed.data.conversation_id);

  revalidatePath("/client/messages");
  revalidatePath("/business/messages");
  revalidatePath("/staff/messages");
  return { data: message, error: null };
}

export async function startConversation(input: unknown) {
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { user } = await requireUser();
  const admin = createAdminClient();

  const { data: conversation, error } = await admin
    .from("conversations")
    .insert({
      studio_id: parsed.data.studio_id,
      subject: parsed.data.subject ?? null,
      appointment_id: parsed.data.appointment_id ?? null,
      created_by: user.id,
      last_message_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error || !conversation) {
    return { error: error?.message ?? "Failed to create conversation" };
  }

  await admin.from("conversation_members").insert([
    { conversation_id: conversation.id, profile_id: user.id },
    {
      conversation_id: conversation.id,
      profile_id: parsed.data.participant_profile_id,
    },
  ]);

  await admin.from("messages").insert({
    conversation_id: conversation.id,
    sender_id: user.id,
    body: parsed.data.body,
    message_type: "text",
  });

  revalidatePath("/client/messages");
  revalidatePath("/business/messages");
  return { data: conversation, error: null };
}
