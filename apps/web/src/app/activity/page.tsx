import { ActivityView } from "@/components/OrdersView";
import { RequireSignIn } from "@/components/RequireSignIn";
import { Shell } from "@/components/Shell";

export default function Page() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Activity</h1>
      <RequireSignIn what="your activity">
        <ActivityView />
      </RequireSignIn>
    </Shell>
  );
}
