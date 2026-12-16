import { KycView } from "@/components/KycView";
import { RequireSignIn } from "@/components/RequireSignIn";
import { Shell } from "@/components/Shell";

export default function Kyc() {
  return (
    <Shell>
      <header className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-md">Verify your identity</h1>
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Powered by Dojah</span>
      </header>
      <RequireSignIn what="verification">
        <KycView />
      </RequireSignIn>
    </Shell>
  );
}
