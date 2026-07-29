import { z } from "zod";

export const userRoleSchema = z.enum([
  "client",
  "business_owner",
  "studio_admin",
  "staff",
  "platform_admin",
]);

export const studioMemberRoleSchema = z.enum([
  "owner",
  "admin",
  "staff",
  "receptionist",
]);

export const professionTypeSchema = z.enum([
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
  "other",
]);

export const slugSchema = z
  .string()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens");

export const onboardingPathSchema = z.enum(["client", "business", "staff"]);

export const createStudioSchema = z.object({
  name: z.string().min(2).max(120),
  slug: slugSchema,
  profession: professionTypeSchema,
  timezone: z.string().min(1).default("America/New_York"),
  currency: z.string().length(3).default("usd"),
  description: z.string().max(2000).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().email().optional().or(z.literal("")),
});

export const updateProfileSchema = z.object({
  full_name: z.string().min(1).max(120),
  phone: z.string().max(40).optional(),
});

export const serviceSchema = z.object({
  studio_id: z.string().uuid(),
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  duration_minutes: z.coerce.number().int().min(5).max(480),
  price_cents: z.coerce.number().int().min(0),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
});

export const updateServiceSchema = serviceSchema.partial().extend({
  id: z.string().uuid(),
  studio_id: z.string().uuid(),
});

export const clientSchema = z.object({
  studio_id: z.string().uuid(),
  full_name: z.string().min(1).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(40).optional(),
  notes: z.string().max(5000).optional(),
});

export const updateClientSchema = clientSchema.partial().extend({
  id: z.string().uuid(),
  studio_id: z.string().uuid(),
});

export const createBookingSchema = z.object({
  studio_slug: z.string().min(1),
  service_id: z.string().uuid(),
  staff_member_id: z.string().uuid(),
  starts_at: z.string().min(1),
  client_name: z.string().min(1).max(120),
  client_email: z.string().email(),
  client_phone: z.string().max(40).optional(),
  notes: z.string().max(2000).optional(),
});

export const tipSchema = z.object({
  appointment_id: z.string().uuid(),
  amount_cents: z.coerce.number().int().min(100).max(1_000_000),
});

export const platformFeeSchema = z.object({
  application_fee_bps: z.coerce.number().int().min(0).max(10000),
  tip_application_fee_bps: z.coerce.number().int().min(0).max(10000),
});

export const appointmentStatusSchema = z.enum([
  "pending",
  "awaiting_deposit",
  "confirmed",
  "checked_in",
  "in_progress",
  "completed",
  "cancelled_by_client",
  "cancelled_by_business",
  "no_show",
  "refunded",
]);

export const updateAppointmentStatusSchema = z.object({
  appointment_id: z.string().uuid(),
  studio_id: z.string().uuid(),
  status: appointmentStatusSchema,
});

export type CreateStudioInput = z.infer<typeof createStudioSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type TipInput = z.infer<typeof tipSchema>;
export type PlatformFeeInput = z.infer<typeof platformFeeSchema>;
