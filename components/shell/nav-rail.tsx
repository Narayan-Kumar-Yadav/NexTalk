"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, CircleUserRound, Settings } from "lucide-react";
import { toast } from "sonner";
import { cn, initials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useSocial } from "@/providers/SocialProvider";
import { LogoMark } from "@/components/brand/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggleButton } from "@/components/theme-toggle-button";
import { NavBadge } from "@/components/shell/nav-badge";
import { NAV_ITEMS, isNavActive, type NavItem } from "@/components/shell/nav-config";
import { NotificationDropdown } from "@/components/notifications/notification-dropdown";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/**
 * Desktop navigation rail. Communication sections sit up top; the account
 * sections (Profile / Settings) and utilities (theme, avatar dropdown menu)
 * anchor the bottom — a deliberate hierarchy rather than a flat icon dump.
 */
export function NavRail() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, logout } = useAuth();
  const { requestCount, unreadCount } = useSocial();

  const badgeFor = (item: NavItem) =>
    item.badge === "requests"
      ? requestCount
      : item.badge === "notifications"
        ? unreadCount
        : 0;

  const main = NAV_ITEMS.filter((i) => i.group === "main");
  const account = NAV_ITEMS.filter((i) => i.group === "account");

  const onSignOut = async () => {
    try {
      await logout();
      router.push("/login");
      router.refresh();
      toast.success("Signed out successfully.");
    } catch {
      toast.error("Could not sign out. Try again.");
    }
  };

  const renderItem = (item: NavItem) => {
    const active = isNavActive(pathname, item.href);
    const isProfile = item.href === "/profile";
    const Icon = item.icon;

    if (item.badge === "notifications") {
      return (
        <NotificationDropdown key={item.href}>
          <button
            aria-label={item.label}
            title={item.label}
            className={cn(
              "group relative flex h-12 w-12 items-center justify-center rounded-xl transition-colors focus-ring outline-none",
              active
                ? "bg-primary/12 text-primary"
                : "text-subtext hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2} />
            <span className="absolute -right-0.5 -top-0.5">
              <NavBadge count={badgeFor(item)} />
            </span>
            {active && (
              <span className="absolute left-0 h-6 w-0.5 -translate-x-2 rounded-full bg-primary" />
            )}
          </button>
        </NotificationDropdown>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        title={item.label}
        className={cn(
          "group relative flex h-12 w-12 items-center justify-center rounded-xl transition-colors focus-ring",
          active
            ? "bg-primary/12 text-primary"
            : "text-subtext hover:bg-muted hover:text-foreground"
        )}
      >
        {isProfile ? (
          <Avatar className={cn("h-7 w-7 ring-2 ring-transparent", active && "ring-primary/40")}>
            {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
            <AvatarFallback className="text-[11px]">
              {initials(profile?.displayName)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2} />
        )}
        <span className="absolute -right-0.5 -top-0.5">
          <NavBadge count={badgeFor(item)} />
        </span>
        {active && (
          <span className="absolute left-0 h-6 w-0.5 -translate-x-2 rounded-full bg-primary" />
        )}
      </Link>
    );
  };

  return (
    <nav className="hidden h-full w-[76px] shrink-0 flex-col items-center border-r border-border bg-surface py-4 md:flex">
      <Link href="/chat" aria-label="NexTalk" className="mb-4 focus-ring rounded-md">
        <LogoMark className="h-7 w-7" />
      </Link>

      <div className="flex flex-1 flex-col items-center gap-1.5">
        {main.map(renderItem)}
        <div className="my-1 h-px w-7 bg-border" />
        {account.map(renderItem)}
      </div>

      <div className="flex flex-col items-center gap-2 pt-2">
        <ThemeToggleButton />
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="h-9 w-9 rounded-full ring-2 ring-transparent hover:ring-primary/40 focus:outline-none transition-all">
              <Avatar className="h-9 w-9">
                {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
                <AvatarFallback className="text-xs">
                  {initials(profile?.displayName)}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="right" sideOffset={12} className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none truncate">{profile?.displayName}</p>
                <p className="text-xs leading-none text-subtext truncate">@{profile?.username}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile" className="flex items-center gap-2 cursor-pointer w-full">
                <CircleUserRound className="h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings" className="flex items-center gap-2 cursor-pointer w-full">
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onClick={onSignOut} className="cursor-pointer">
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
