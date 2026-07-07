"use client";

import * as React from "react";
import { Inbox, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSocial } from "@/providers/SocialProvider";
import { SectionShell } from "@/components/shell/section-shell";
import { RequestCard } from "@/components/requests/request-card";
import { NavBadge } from "@/components/shell/nav-badge";
import { Skeleton } from "@/components/ui/skeleton";

type Tab = "incoming" | "outgoing";

export function RequestsPanel() {
  const { incoming, outgoing, loading } = useSocial();
  const [tab, setTab] = React.useState<Tab>("incoming");

  const list = tab === "incoming" ? incoming : outgoing;

  return (
    <SectionShell
      title="Requests"
      description="Connections start with a request — accept the people you want to talk to."
    >
      {/* segmented tabs */}
      <div className="mb-5 inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
        <TabButton
          active={tab === "incoming"}
          onClick={() => setTab("incoming")}
          count={incoming.length}
        >
          Incoming
        </TabButton>
        <TabButton
          active={tab === "outgoing"}
          onClick={() => setTab("outgoing")}
          count={outgoing.length}
          countMuted
        >
          Outgoing
        </TabButton>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5">
              <Skeleton className="h-11 w-11 rounded-full shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3.5 w-48" />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Skeleton className="h-8 w-16 rounded-md" />
                <Skeleton className="h-8 w-8 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState tab={tab} />
      ) : (
        <div className="space-y-2.5">
          {list.map((req) => (
            <RequestCard key={req.id} request={req} variant={tab} />
          ))}
        </div>
      )}
    </SectionShell>
  );
}

function TabButton({
  active,
  onClick,
  count,
  countMuted,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  countMuted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-[7px] px-4 py-1.5 text-[13px] font-medium transition-colors focus-ring",
        active ? "bg-surface text-foreground shadow-sm" : "text-subtext hover:text-foreground"
      )}
    >
      {children}
      {count > 0 && !countMuted ? (
        <NavBadge count={count} />
      ) : count > 0 ? (
        <span className="text-[11px] tabular-nums text-subtext">{count}</span>
      ) : null}
    </button>
  );
}

function EmptyState({ tab }: { tab: Tab }) {
  const Icon = tab === "incoming" ? Inbox : Send;
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
        <Icon className="h-5 w-5 text-subtext" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">
          {tab === "incoming" ? "No incoming requests" : "No pending requests"}
        </p>
        <p className="max-w-[260px] text-xs leading-relaxed text-subtext">
          {tab === "incoming"
            ? "When someone wants to connect, their request shows up here."
            : "Find people by username and send a request to start talking."}
        </p>
      </div>
    </div>
  );
}
