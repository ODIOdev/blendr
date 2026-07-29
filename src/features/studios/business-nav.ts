export {
  businessNav as businessNavItems,
} from "@/components/navigation/nav-config";

/** Legacy simple nav shape used by older pages. */
export const businessNav = [
  { href: "/business", label: "Overview" },
  { href: "/business/calendar", label: "Calendar" },
  { href: "/business/appointments", label: "Appointments" },
  { href: "/business/clients", label: "Clients" },
  { href: "/business/services", label: "Services" },
  { href: "/business/payments", label: "Payments" },
  { href: "/business/settings", label: "Settings" },
] as const;
