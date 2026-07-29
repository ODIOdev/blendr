import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  CalendarDays,
  Calendar,
  Users,
  Scissors,
  MapPin,
  MessageSquare,
  CreditCard,
  Wallet,
  Star,
  Tag,
  BarChart3,
  Settings,
  Home,
  Compass,
  Heart,
  User,
  Search,
  Clock,
  Building2,
  Flag,
  Shield,
  Receipt,
  AlertTriangle,
  Layers,
  FileText,
  MoreHorizontal,
  CircleDollarSign,
  UserRound,
  Briefcase,
  Database,
} from "lucide-react";

export type AppRole = "client" | "business" | "staff" | "admin";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown in mobile bottom nav */
  mobile?: boolean;
  /** Group under "More" on mobile business nav */
  more?: boolean;
};

export const clientNav: NavItem[] = [
  { href: "/client", label: "Home", icon: Home, mobile: true },
  { href: "/client/explore", label: "Explore", icon: Compass, mobile: true },
  { href: "/client/search", label: "Search", icon: Search },
  { href: "/client/favorites", label: "Favorites", icon: Heart },
  {
    href: "/client/appointments",
    label: "Appointments",
    icon: CalendarDays,
    mobile: true,
  },
  {
    href: "/client/messages",
    label: "Messages",
    icon: MessageSquare,
    mobile: true,
  },
  { href: "/client/wallet", label: "Wallet", icon: Wallet },
  { href: "/client/reviews", label: "Reviews", icon: Star },
  { href: "/client/profile", label: "Profile", icon: User, mobile: true },
  { href: "/client/settings", label: "Settings", icon: Settings },
];

export const businessNav: NavItem[] = [
  { href: "/business", label: "Overview", icon: LayoutDashboard, mobile: true },
  {
    href: "/business/calendar",
    label: "Calendar",
    icon: Calendar,
    mobile: true,
  },
  {
    href: "/business/appointments",
    label: "Appointments",
    icon: CalendarDays,
    more: true,
  },
  { href: "/business/clients", label: "Clients", icon: Users, mobile: true },
  { href: "/business/staff", label: "Staff", icon: UserRound, more: true },
  { href: "/business/services", label: "Services", icon: Scissors, more: true },
  { href: "/business/locations", label: "Locations", icon: MapPin, more: true },
  {
    href: "/business/messages",
    label: "Messages",
    icon: MessageSquare,
    more: true,
  },
  {
    href: "/business/payments",
    label: "Payments",
    icon: CreditCard,
    mobile: true,
  },
  {
    href: "/business/payouts",
    label: "Payouts",
    icon: CircleDollarSign,
    more: true,
  },
  { href: "/business/reviews", label: "Reviews", icon: Star, more: true },
  {
    href: "/business/promotions",
    label: "Promotions",
    icon: Tag,
    more: true,
  },
  {
    href: "/business/analytics",
    label: "Analytics",
    icon: BarChart3,
    more: true,
  },
  {
    href: "/business/subscription",
    label: "Subscription",
    icon: Briefcase,
    more: true,
  },
  {
    href: "/business/settings",
    label: "Settings",
    icon: Settings,
    more: true,
  },
  {
    href: "/business/more",
    label: "More",
    icon: MoreHorizontal,
    mobile: true,
  },
];

export const staffNav: NavItem[] = [
  { href: "/staff", label: "Today", icon: Clock, mobile: true },
  { href: "/staff/calendar", label: "Calendar", icon: Calendar, mobile: true },
  {
    href: "/staff/appointments",
    label: "Appointments",
    icon: CalendarDays,
  },
  { href: "/staff/clients", label: "Clients", icon: Users, mobile: true },
  {
    href: "/staff/messages",
    label: "Messages",
    icon: MessageSquare,
    mobile: true,
  },
  { href: "/staff/earnings", label: "Earnings", icon: Wallet },
  { href: "/staff/availability", label: "Availability", icon: CalendarDays },
  { href: "/staff/profile", label: "Profile", icon: User, mobile: true },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, mobile: true },
  { href: "/admin/users", label: "Users", icon: Users, mobile: true },
  { href: "/admin/studios", label: "Studios", icon: Building2, mobile: true },
  {
    href: "/admin/appointments",
    label: "Appointments",
    icon: CalendarDays,
  },
  {
    href: "/admin/transactions",
    label: "Transactions",
    icon: Receipt,
    mobile: true,
  },
  { href: "/admin/disputes", label: "Disputes", icon: AlertTriangle },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/plans", label: "Plans", icon: Briefcase },
  { href: "/admin/feature-flags", label: "Feature flags", icon: Flag },
  { href: "/admin/audit-logs", label: "Audit logs", icon: FileText },
  {
    href: "/admin/data-bins",
    label: "Data bins",
    icon: Database,
    mobile: true,
  },
  { href: "/admin/settings", label: "Settings", icon: Shield, mobile: true },
];

export function navForRole(role: AppRole): NavItem[] {
  switch (role) {
    case "client":
      return clientNav;
    case "business":
      return businessNav;
    case "staff":
      return staffNav;
    case "admin":
      return adminNav;
  }
}

export function mobileNavForRole(role: AppRole): NavItem[] {
  return navForRole(role).filter((item) => item.mobile);
}

export function isNavActive(pathname: string, href: string) {
  if (href === "/client" || href === "/business" || href === "/staff" || href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
