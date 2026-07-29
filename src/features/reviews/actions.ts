"use server";

import { z } from "zod";
import { requireUser, requireStudioPermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";

const createSchema = z.object({
  appointment_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().max(2000).optional(),
});

const respondSchema = z.object({
  review_id: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

const reportSchema = z.object({
  review_id: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
});

export async function createReview(input: unknown) {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid review" };
  }

  const { user } = await requireUser();
  const admin = createAdminClient();

  const { data: appt } = await admin
    .from("appointments")
    .select(
      "id, studio_id, status, staff_profile_id, client_profile_id, client_profiles(user_id)",
    )
    .eq("id", parsed.data.appointment_id)
    .maybeSingle();

  if (!appt || appt.status !== "completed") {
    return { error: "Only completed appointments can be reviewed" };
  }

  const clientUserId =
    appt.client_profiles &&
    typeof appt.client_profiles === "object" &&
    !Array.isArray(appt.client_profiles)
      ? (appt.client_profiles as { user_id: string | null }).user_id
      : null;

  if (clientUserId !== user.id) {
    return { error: "You can only review your own appointments" };
  }

  const { data: existing } = await admin
    .from("reviews")
    .select("id")
    .eq("appointment_id", appt.id)
    .maybeSingle();

  if (existing) return { error: "This appointment already has a review" };

  const { data: review, error } = await admin
    .from("reviews")
    .insert({
      studio_id: appt.studio_id,
      appointment_id: appt.id,
      client_profile_id: appt.client_profile_id!,
      staff_profile_id: appt.staff_profile_id,
      rating: parsed.data.rating,
      title: parsed.data.title ?? null,
      body: parsed.data.body ?? null,
      status: "published",
    })
    .select("*")
    .single();

  if (error) return { error: error.message };
  revalidatePath("/client/reviews");
  revalidatePath("/business/reviews");
  return { data: review, error: null };
}

export async function respondToReview(input: unknown) {
  const parsed = respondSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid response" };
  }

  const { user } = await requireUser();
  const admin = createAdminClient();
  const { data: review } = await admin
    .from("reviews")
    .select("id, studio_id")
    .eq("id", parsed.data.review_id)
    .maybeSingle();

  if (!review) return { error: "Review not found" };

  try {
    await requireStudioPermission(review.studio_id, "manage_settings");
  } catch {
    return { error: "Not allowed to respond" };
  }

  const { data: existing } = await admin
    .from("review_responses")
    .select("id")
    .eq("review_id", review.id)
    .maybeSingle();

  if (existing) {
    const { error } = await admin
      .from("review_responses")
      .update({ body: parsed.data.body })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await admin.from("review_responses").insert({
      review_id: review.id,
      responder_id: user.id,
      body: parsed.data.body,
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/business/reviews");
  return { error: null };
}

export async function reportReview(input: unknown) {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid report" };
  }

  const { user } = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("review_reports").insert({
    review_id: parsed.data.review_id,
    reporter_id: user.id,
    reason: parsed.data.reason,
    status: "open",
  });

  if (error) return { error: error.message };
  return { error: null };
}

export async function listStudioReviews(studioId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "*, client_profiles(full_name), review_responses(body, updated_at)",
    )
    .eq("studio_id", studioId)
    .eq("status", "published")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return { data: [], error: error.message };
  return { data: data ?? [], error: null };
}
