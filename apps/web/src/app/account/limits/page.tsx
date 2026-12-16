import { LimitsView } from "@/components/LimitsView";
import { RequireSignIn } from "@/components/RequireSignIn";
import { Shell } from "@/components/Shell";

export default function Page() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Limits and breaks</h1>
      <RequireSignIn what="your limits">
        <LimitsView />
      </RequireSignIn>
    </Shell>
  );
}
