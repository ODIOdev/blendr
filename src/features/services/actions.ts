"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStudioMember } from "@/lib/auth";
import { serviceSchema, updateServiceSchema } from "@/schemas";

export async function createService(input: unknown) {
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid service" };
  }

  await requireStudioMember(parsed.data.studio_id, ["owner", "admin"]);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("services")
    .insert({
      studio_id: parsed.data.studio_id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      duration_minutes: parsed.data.duration_minutes,
      price_cents: parsed.data.price_cents,
      is_active: parsed.data.is_active,
      sort_order: parsed.data.sort_order,
    })
    .select("*")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/business/services");
  return { data };
}

export async function updateService(input: unknown) {
  const parsed = updateServiceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid service" };
  }

  await requireStudioMember(parsed.data.studio_id, ["owner", "admin"]);
  const supabase = await createClient();

  const { id, studio_id, ...rest } = parsed.data;
  const { error } = await supabase
    .from("services")
    .update({
      name: rest.name,
      description: rest.description || null,
      duration_minutes: rest.duration_minutes,
      price_cents: rest.price_cents,
      is_active: rest.is_active,
      sort_order: rest.sort_order,
    })
    .eq("id", id)
    .eq("studio_id", studio_id);

  if (error) return { error: error.message };

  revalidatePath("/business/services");
  return { success: true };
}

export async function deleteService(studioId: string, serviceId: string) {
  await requireStudioMember(studioId, ["owner", "admin"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("services")
    .update({ is_active: false })
    .eq("id", serviceId)
    .eq("studio_id", studioId);

  if (error) return { error: error.message };

  revalidatePath("/business/services");
  return { success: true };
}
