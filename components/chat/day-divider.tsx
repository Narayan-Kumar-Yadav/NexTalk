export function DayDivider({ label }: { label: string }) {
  return (
    <div 
      className="my-3 flex items-center justify-center" 
      role="separator" 
      aria-label={`Messages sent on ${label}`}
    >
      <span className="rounded-full bg-muted/80 backdrop-blur-sm px-3 py-1 text-[11px] font-medium text-subtext shadow-sm border border-border/10">
        {label}
      </span>
    </div>
  );
}
