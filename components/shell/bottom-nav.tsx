"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn, initials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useSocial } from "@/providers/SocialProvider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { NavBadge } from "@/components/shell/nav-badge";
import { NAV_ITEMS, isNavActive, type NavItem } from "@/components/shell/nav-config";

/**
 * Mobile bottom navigation — five equal tabs. Hidden inside an open
 * conversation (the chat window is a full-screen overlay above it) for an
 * immersive thread view.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { profile } = useAuth();
  const { requestCount, unreadCount } = useSocial();

  const isChatOpen = pathname.startsWith("/chat/") && pathname !== "/chat";
  if (isChatOpen) return null;

  const badgeFor = (item: NavItem) =>
    item.badge === "requests"
      ? requestCount
      : item.badge === "notifications"
        ? unreadCount
        : 0;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-10 flex h-16 items-stretch border-t border-border bg-surface/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(pathname, item.href);
        const isProfile = item.href === "/profile";
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex flex-1 flex-col items-center justify-center gap-1 pt-1 text-[10px] font-medium transition-colors",
              active ? "text-primary" : "text-subtext"
            )}
          >
            <span className="relative">
              {isProfile ? (
                <Avatar
                  className={cn(
                    "h-[22px] w-[22px] ring-2 ring-transparent",
                    active && "ring-primary/50"
                  )}
                >
                  {profile?.photoURL && (
                    <AvatarImage src={profile.photoURL} alt="" />
                  )}
                  <AvatarFallback className="text-[9px]">
                    {initials(profile?.displayName)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2} />
              )}
              <span className="absolute -right-1.5 -top-1.5">
                <NavBadge count={badgeFor(item)} />
              </span>
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
