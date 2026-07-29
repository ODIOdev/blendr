export type UserRole =
  | "client"
  | "business_owner"
  | "studio_admin"
  | "staff"
  | "platform_admin";

export type StudioMemberRole = "owner" | "admin" | "staff" | "receptionist";

export type StudioMembershipStatus =
  | "invited"
  | "active"
  | "suspended"
  | "removed";

export type AppointmentStatus =
  | "pending"
  | "awaiting_deposit"
  | "confirmed"
  | "checked_in"
  | "in_progress"
  | "completed"
  | "cancelled_by_client"
  | "cancelled_by_business"
  | "no_show"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "requires_action"
  | "processing"
  | "succeeded"
  | "partially_refunded"
  | "refunded"
  | "failed"
  | "cancelled";

export type ConnectAccountStatus =
  | "not_started"
  | "pending"
  | "restricted"
  | "enabled"
  | "rejected";

export type ProfessionType =
  | "barber"
  | "hair_braider"
  | "hair_stylist"
  | "nail_technician"
  | "lash_artist"
  | "makeup_artist"
  | "esthetician"
  | "pet_groomer"
  | "tattoo_artist"
  | "waxing_specialist"
  | "massage_therapist"
  | "other";

export const PROFESSION_LABELS: Record<ProfessionType, string> = {
  barber: "Barber",
  hair_braider: "Hair Braider",
  hair_stylist: "Hair Stylist",
  nail_technician: "Nail Technician",
  lash_artist: "Lash Artist",
  makeup_artist: "Makeup Artist",
  esthetician: "Esthetician",
  pet_groomer: "Pet Groomer",
  tattoo_artist: "Tattoo Artist",
  waxing_specialist: "Waxing Specialist",
  massage_therapist: "Massage Therapist",
  other: "Other",
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  client: "Client",
  business_owner: "Business Owner",
  studio_admin: "Studio Admin",
  staff: "Staff",
  platform_admin: "Platform Admin",
};

export const DASHBOARD_HOME: Record<UserRole, string> = {
  client: "/client",
  business_owner: "/business",
  studio_admin: "/business",
  staff: "/staff",
  platform_admin: "/admin",
};
