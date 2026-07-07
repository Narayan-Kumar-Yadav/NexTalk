import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/** Alternating bubble skeletons while a conversation loads. */
export function MessageListSkeleton() {
  const rows = [
    { mine: false, w: "w-40" },
    { mine: false, w: "w-24" },
    { mine: true, w: "w-52" },
    { mine: true, w: "w-32" },
    { mine: false, w: "w-44" },
    { mine: true, w: "w-28" },
  ];
  return (
    <div className="flex-1 space-y-2 px-3 py-4 sm:px-6">
      {rows.map((r, i) => (
        <div
          key={i}
          className={cn("flex", r.mine ? "justify-end" : "justify-start")}
        >
          <Skeleton className={cn("h-9 rounded-2xl", r.w)} />
        </div>
      ))}
    </div>
  );
}

/** Chat-list row skeletons for the sidebar. */
export function ChatListSkeleton() {
  return (
    <div className="space-y-1 px-2 py-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg px-2 py-2.5">
          <Skeleton className="h-11 w-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}
