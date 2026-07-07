import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";

export const metadata: Metadata = { title: "Get started" };

export default function OnboardingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-6 py-5">
        <Logo href="/onboarding" />
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-[10vh] pb-16">
        <OnboardingFlow />
      </main>
    </div>
  );
}
