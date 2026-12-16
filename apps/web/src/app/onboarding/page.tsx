import { OnboardingForm } from "@/components/OnboardingForm";
import { RequireSignIn } from "@/components/RequireSignIn";
import { Shell } from "@/components/Shell";

export default function Onboarding() {
  return (
    <Shell>
      <header className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Before you start trading</span>
        <h1 className="font-headline text-headline-md">18+ and risk</h1>
      </header>
      <RequireSignIn what="this step">
        <OnboardingForm />
      </RequireSignIn>
    </Shell>
  );
}
