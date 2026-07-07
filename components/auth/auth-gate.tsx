"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogoMark } from "@/components/brand/logo";
import { useAuth } from "@/providers/AuthProvider";

const AUTH_ROUTES = new Set(["/login", "/register"]);
const PROTECTED_PREFIXES = ["/chat", "/settings", "/requests", "/notifications", "/profile"];

function isProtectedRoute(pathname: string) {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function FullPageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-subtext shadow-sm">
        <LogoMark className="h-6 w-6 animate-pulse" />
        Securing your session
      </div>
    </div>
  );
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoading, isAuthenticated, needsOnboarding } = useAuth();

  const isAuthRoute = AUTH_ROUTES.has(pathname);
  const isOnboarding = pathname === "/onboarding";
  const isAppAlias = pathname === "/app" || pathname.startsWith("/app/");
  const isProtected = isProtectedRoute(pathname);

  React.useEffect(() => {
    if (isLoading) return;

    if (isAppAlias) {
      if (!isAuthenticated) {
        router.replace(`/login?from=${encodeURIComponent(pathname)}`);
      } else if (needsOnboarding) {
        router.replace("/onboarding");
      } else {
        router.replace("/chat");
      }
      return;
    }

    if (!isAuthenticated && (isProtected || isOnboarding)) {
      const from = pathname === "/chat" ? "/chat" : pathname;
      router.replace(`/login?from=${encodeURIComponent(from)}`);
      return;
    }

    if (isAuthenticated && needsOnboarding && (isProtected || isAuthRoute)) {
      router.replace("/onboarding");
      return;
    }

    if (isAuthenticated && !needsOnboarding && (isAuthRoute || isOnboarding)) {
      router.replace("/chat");
    }
  }, [
    isAppAlias,
    isAuthenticated,
    isLoading,
    isOnboarding,
    isProtected,
    isAuthRoute,
    needsOnboarding,
    pathname,
    router,
  ]);

  const shouldHold =
    isAppAlias ||
    ((isProtected || isOnboarding || isAuthRoute) && isLoading) ||
    (!isAuthenticated && (isProtected || isOnboarding)) ||
    (isAuthenticated && needsOnboarding && (isProtected || isAuthRoute)) ||
    (isAuthenticated && !needsOnboarding && (isAuthRoute || isOnboarding));

  if (shouldHold) return <FullPageLoader />;

  return <>{children}</>;
}
