import {
  Bell,
  CircleUserRound,
  MessagesSquare,
  Settings,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

export type BadgeKey = "requests" | "notifications";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: BadgeKey;
  /** "main" = communication sections (top), "account" = you (bottom). */
  group: "main" | "account";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/chat", label: "Chats", icon: MessagesSquare, group: "main" },
  { href: "/requests", label: "Requests", icon: UserPlus, badge: "requests", group: "main" },
  { href: "/notifications", label: "Notifications", icon: Bell, badge: "notifications", group: "main" },
  { href: "/profile", label: "Profile", icon: CircleUserRound, group: "account" },
  { href: "/settings", label: "Settings", icon: Settings, group: "account" },
];

/** A nav item is active for its section, treating /chat/* as within Chats. */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/chat") return pathname === "/chat" || pathname.startsWith("/chat/");
  return pathname === href || pathname.startsWith(`${href}/`);
}
