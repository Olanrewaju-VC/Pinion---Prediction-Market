import { Shell } from "@/components/Shell";
import { WatchingView } from "@/components/WatchingView";

export const metadata = { title: "Watching · Pinion" };

export default function Watching() {
  return (
    <Shell wide>
      <h1 className="font-headline text-headline-md tracking-tight">Watching</h1>
      <WatchingView />
    </Shell>
  );
}
