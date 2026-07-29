import { z } from "zod";
import { professionTypeSchema, slugSchema } from "@/schemas";

export const onboardingPathSchema = z.enum(["client", "business", "staff"]);
export type OnboardingPath = z.infer<typeof onboardingPathSchema>;

export const serviceInterestSchema = z.enum([
  "barber",
  "hair_braider",
  "hair_stylist",
  "nail_technician",
  "lash_artist",
  "makeup_artist",
  "esthetician",
  "pet_groomer",
  "tattoo_artist",
  "waxing_specialist",
  "massage_therapist",
]);

export const SERVICE_INTEREST_LABELS: Record<
  z.infer<typeof serviceInterestSchema>,
  string
> = {
  barber: "Barbers",
  hair_braider: "Hair braiders",
  hair_stylist: "Hair stylists",
  nail_technician: "Nail technicians",
  lash_artist: "Lash artists",
  makeup_artist: "Makeup artists",
  esthetician: "Estheticians",
  pet_groomer: "Groomers",
  tattoo_artist: "Tattoos",
  waxing_specialist: "Waxing",
  massage_therapist: "Massage therapists",
};

export const clientProfileStepSchema = z.object({
  full_name: z.string().min(1).max(120),
  phone: z.string().min(7).max(40),
  avatar_url: z.string().url().optional().or(z.literal("")),
  preferred_language: z.string().min(2).max(12).default("en"),
});

export const clientLocationStepSchema = z.object({
  location_permission: z.enum(["granted", "denied", "skipped"]).default("skipped"),
  city: z.string().min(1).max(80),
  state: z.string().min(2).max(40),
  search_radius_miles: z.coerce.number().int().min(1).max(250).default(25),
});

export const clientInterestsStepSchema = z.object({
  service_interests: z
    .array(serviceInterestSchema)
    .min(1, "Select at least one interest"),
});

export const clientNotificationsStepSchema = z.object({
  notify_email: z.boolean().default(true),
  notify_sms: z.boolean().default(true),
  notify_push: z.boolean().default(true),
  notify_promotional: z.boolean().default(false),
});

export const clientPaymentStepSchema = z.object({
  skip_payment: z.boolean().default(true),
  payment_method_note: z.string().max(200).optional(),
});

export const businessOwnerStepSchema = z.object({
  full_name: z.string().min(1).max(120),
  phone: z.string().min(7).max(40),
  avatar_url: z.string().url().optional().or(z.literal("")),
});

export const businessInfoStepSchema = z.object({
  name: z.string().min(2).max(120),
  slug: slugSchema,
  profession: professionTypeSchema,
  phone: z.string().min(7).max(40),
  email: z.string().email(),
  description: z.string().max(2000).optional().or(z.literal("")),
  website_url: z.string().url().optional().or(z.literal("")),
  instagram: z.string().max(120).optional().or(z.literal("")),
  tiktok: z.string().max(120).optional().or(z.literal("")),
});

export const businessLocationStepSchema = z.object({
  address_line1: z.string().min(1).max(200),
  address_line2: z.string().max(200).optional().or(z.literal("")),
  city: z.string().min(1).max(80),
  state: z.string().min(2).max(40),
  postal_code: z.string().min(3).max(20),
  timezone: z.string().min(1).default("America/New_York"),
  offers_mobile_service: z.boolean().default(false),
});

export const businessServiceItemSchema = z.object({
  name: z.string().min(1).max(120),
  category: z.string().min(1).max(80),
  description: z.string().max(2000).optional().or(z.literal("")),
  duration_minutes: z.coerce.number().int().min(5).max(480),
  price_cents: z.coerce.number().int().min(0),
  deposit_cents: z.coerce.number().int().min(0).default(0),
  deposit_bps: z.coerce.number().int().min(0).max(10000).default(0),
  buffer_before_minutes: z.coerce.number().int().min(0).max(120).default(0),
  buffer_after_minutes: z.coerce.number().int().min(0).max(120).default(0),
  addons: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        price_cents: z.coerce.number().int().min(0),
        duration_minutes: z.coerce.number().int().min(0).max(240).default(0),
      }),
    )
    .default([]),
});

export const businessServicesStepSchema = z.object({
  services: z.array(businessServiceItemSchema).min(1, "Add at least one service"),
});

export const weeklyHourSchema = z.object({
  day_of_week: z.coerce.number().int().min(0).max(6),
  is_closed: z.boolean().default(false),
  start_time: z.string().regex(/^\d{2}:\d{2}$/).default("09:00"),
  end_time: z.string().regex(/^\d{2}:\d{2}$/).default("17:00"),
});

export const businessAvailabilityStepSchema = z.object({
  weekly_hours: z.array(weeklyHourSchema).length(7),
  breaks: z
    .array(
      z.object({
        day_of_week: z.coerce.number().int().min(0).max(6),
        start_time: z.string().regex(/^\d{2}:\d{2}$/),
        end_time: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .default([]),
  booking_lead_time_minutes: z.coerce.number().int().min(0).max(10080).default(60),
  booking_horizon_days: z.coerce.number().int().min(1).max(365).default(60),
});

export const businessStaffStepSchema = z.object({
  owner_works_alone: z.boolean().default(true),
  invites: z
    .array(
      z.object({
        email: z.string().email(),
        role: z.enum(["staff", "admin", "receptionist"]).default("staff"),
      }),
    )
    .default([]),
});

export const businessPaymentsStepSchema = z.object({
  tips_enabled: z.boolean().default(true),
  tip_suggestions_cents: z
    .array(z.coerce.number().int().min(0))
    .default([500, 1000, 1500]),
  deposit_required: z.boolean().default(false),
  deposit_bps: z.coerce.number().int().min(0).max(10000).default(0),
  cancellation_fee_bps: z.coerce.number().int().min(0).max(10000).default(0),
  cancellation_window_hours: z.coerce.number().int().min(0).max(168).default(24),
  connect_started: z.boolean().default(false),
});

export const businessSubscriptionStepSchema = z.object({
  plan_code: z.enum(["starter", "growth", "scale"]).default("starter"),
  start_trial: z.boolean().default(true),
  billing_method: z.enum(["card_later", "skip"]).default("skip"),
});

export const businessPublishStepSchema = z.object({
  publish: z.boolean().default(false),
});

export const staffInviteTokenSchema = z.object({
  token: z.string().min(16).max(200),
});

export const staffProfileStepSchema = z.object({
  display_name: z.string().min(1).max(120),
  title: z.string().max(80).optional().or(z.literal("")),
  phone: z.string().max(40).optional().or(z.literal("")),
  bio: z.string().max(2000).optional().or(z.literal("")),
  avatar_url: z.string().url().optional().or(z.literal("")),
});

export const staffServicesStepSchema = z.object({
  service_ids: z.array(z.string().uuid()).min(1, "Select at least one service"),
});

export const staffHoursStepSchema = z.object({
  weekly_hours: z.array(weeklyHourSchema).length(7),
});

export const CLIENT_STEPS = [
  "path",
  "profile",
  "location",
  "interests",
  "notifications",
  "payment",
  "complete",
] as const;

export const BUSINESS_STEPS = [
  "path",
  "owner",
  "business",
  "location",
  "services",
  "availability",
  "staff",
  "payments",
  "subscription",
  "publish",
] as const;

export const STAFF_STEPS = [
  "invite",
  "profile",
  "services",
  "hours",
  "complete",
] as const;

export type ClientDraft = {
  path: "client";
  step: number;
  profile?: z.infer<typeof clientProfileStepSchema>;
  location?: z.infer<typeof clientLocationStepSchema>;
  interests?: z.infer<typeof clientInterestsStepSchema>;
  notifications?: z.infer<typeof clientNotificationsStepSchema>;
  payment?: z.infer<typeof clientPaymentStepSchema>;
};

export type BusinessDraft = {
  path: "business";
  step: number;
  studio_id?: string;
  owner?: z.infer<typeof businessOwnerStepSchema>;
  business?: z.infer<typeof businessInfoStepSchema>;
  location?: z.infer<typeof businessLocationStepSchema>;
  services?: z.infer<typeof businessServicesStepSchema>;
  availability?: z.infer<typeof businessAvailabilityStepSchema>;
  staff?: z.infer<typeof businessStaffStepSchema>;
  payments?: z.infer<typeof businessPaymentsStepSchema>;
  subscription?: z.infer<typeof businessSubscriptionStepSchema>;
  publish?: z.infer<typeof businessPublishStepSchema>;
};

export type StaffDraft = {
  path: "staff";
  step: number;
  invite_token?: string;
  invite_id?: string;
  studio_id?: string;
  studio_name?: string;
  profile?: z.infer<typeof staffProfileStepSchema>;
  services?: z.infer<typeof staffServicesStepSchema>;
  hours?: z.infer<typeof staffHoursStepSchema>;
};

export type OnboardingDraft = ClientDraft | BusinessDraft | StaffDraft | Record<string, never>;
