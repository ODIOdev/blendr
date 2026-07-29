import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import type { Tables } from "@/types/database";

export async function getOwnedStudio(): Promise<Tables<"studios"> | null> {
  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: membership } = await supabase
    .from("studio_members")
    .select("studio_id, role")
    .eq("user_id", user.id)
    .in("role", ["owner", "admin"])
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) return null;

  const { data: studio } = await supabase
    .from("studios")
    .select("*")
    .eq("id", membership.studio_id)
    .maybeSingle();

  return studio;
}

export async function getStaffStudio(): Promise<{
  studio: Tables<"studios">;
  membership: Tables<"studio_members">;
} | null> {
  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: membership } = await supabase
    .from("studio_members")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) return null;

  const { data: studio } = await supabase
    .from("studios")
    .select("*")
    .eq("id", membership.studio_id)
    .maybeSingle();

  if (!studio) return null;
  return { studio, membership };
}
