import { z } from "zod";

export const bookingSelectionSchema = z.object({
  studio_id: z.string().uuid(),
  studio_slug: z.string().min(1).optional(),
  location_id: z.string().uuid().nullable().optional(),
  service_ids: z.array(z.string().uuid()).min(1),
  addon_ids: z.array(z.string().uuid()).default([]),
  staff_profile_id: z.string().uuid().nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  starts_at: z.string().min(1).optional(),
  notes: z.string().max(2000).optional(),
  client_name: z.string().min(1).max(120).optional(),
  client_email: z.string().email().optional(),
  client_phone: z.string().max(40).optional(),
  idempotency_key: z.string().min(8).max(128).optional(),
  slot_minutes: z.coerce.number().int().min(5).max(60).default(15),
});

export const availableDatesInputSchema = bookingSelectionSchema.pick({
  studio_id: true,
  location_id: true,
  service_ids: true,
  addon_ids: true,
  staff_profile_id: true,
  slot_minutes: true,
});

export const availableSlotsInputSchema = availableDatesInputSchema.extend({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const createHoldInputSchema = bookingSelectionSchema.extend({
  starts_at: z.string().min(1),
  client_name: z.string().min(1).max(120),
  client_email: z.string().email(),
  client_phone: z.string().max(40).optional(),
  notes: z.string().max(2000).optional(),
  idempotency_key: z.string().min(8).max(128),
});

export const appointmentIdSchema = z.object({
  appointment_id: z.string().uuid(),
});

export const cancelAppointmentSchema = z.object({
  appointment_id: z.string().uuid(),
  reason: z.string().min(1).max(1000),
  actor: z.enum(["client", "business"]).default("client"),
  waive_fee: z.boolean().optional(),
});

export const rescheduleAppointmentSchema = z.object({
  appointment_id: z.string().uuid(),
  starts_at: z.string().min(1),
  staff_profile_id: z.string().uuid().optional(),
  reason: z.string().max(1000).optional(),
});

export const rebookAppointmentSchema = z.object({
  appointment_id: z.string().uuid(),
  starts_at: z.string().min(1),
  staff_profile_id: z.string().uuid().optional(),
  service_ids: z.array(z.string().uuid()).optional(),
  addon_ids: z.array(z.string().uuid()).optional(),
  idempotency_key: z.string().min(8).max(128),
});
