"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStudioMember } from "@/lib/auth";
import { clientSchema, updateClientSchema } from "@/schemas";

export async function createClientRecord(input: unknown) {
  const parsed = clientSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid client" };
  }

  const session = await requireStudioMember(parsed.data.studio_id, [
    "owner",
    "admin",
    "staff",
  ]);
  const supabase = await createClient();

  const { data: profile, error: profileError } = await supabase
    .from("client_profiles")
    .insert({
      full_name: parsed.data.full_name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      notes_private: parsed.data.notes || null,
    })
    .select("*")
    .single();

  if (profileError || !profile) {
    return { error: profileError?.message ?? "Failed to create client" };
  }

  const { data: link, error: linkError } = await supabase
    .from("studio_clients")
    .insert({
      studio_id: parsed.data.studio_id,
      client_profile_id: profile.id,
      created_by: session.user.id,
    })
    .select("*")
    .single();

  if (linkError || !link) {
    return { error: linkError?.message ?? "Failed to link client to studio" };
  }

  if (parsed.data.notes?.trim()) {
    await supabase.from("client_notes").insert({
      studio_id: parsed.data.studio_id,
      client_profile_id: profile.id,
      author_id: session.user.id,
      body: parsed.data.notes.trim(),
    });
  }

  revalidatePath("/business/clients");
  return {
    data: {
      id: link.id,
      studio_id: link.studio_id,
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      notes: profile.notes_private,
    },
  };
}

export async function updateClientRecord(input: unknown) {
  const parsed = updateClientSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid client" };
  }

  await requireStudioMember(parsed.data.studio_id, ["owner", "admin", "staff"]);
  const supabase = await createClient();

  const { data: link } = await supabase
    .from("studio_clients")
    .select("id, client_profile_id")
    .eq("id", parsed.data.id)
    .eq("studio_id", parsed.data.studio_id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!link) {
    return { error: "Client not found" };
  }

  const { error } = await supabase
    .from("client_profiles")
    .update({
      full_name: parsed.data.full_name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      notes_private: parsed.data.notes || null,
    })
    .eq("id", link.client_profile_id);

  if (error) return { error: error.message };

  revalidatePath("/business/clients");
  return { success: true };
}
