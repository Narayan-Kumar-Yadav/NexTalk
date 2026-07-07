import { LogoMark } from "@/components/brand/logo";

/** Main panel placeholder until a chat is selected (desktop only). */
export function EmptyPanel() {
  return (
    <section
      aria-label="No conversation selected"
      className="hidden flex-1 items-center justify-center bg-background md:flex"
    >
      <div className="flex max-w-[280px] flex-col items-center gap-4 text-center animate-fade-up">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
          <LogoMark className="h-7 w-7 opacity-80" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-[15px] font-semibold">
            Your conversations live here
          </h2>
          <p className="text-[13px] leading-relaxed text-subtext">
            Select a chat from the sidebar, or find someone by username to
            start talking.
          </p>
        </div>
      </div>
    </section>
  );
}
