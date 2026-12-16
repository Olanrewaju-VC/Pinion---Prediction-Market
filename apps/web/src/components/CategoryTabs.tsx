import { isInPlay } from "@pinion/exchange";
import { listMarketsSafe } from "@/lib/exchange";
import { HeaderTabs } from "./HeaderTabs";

/** Reads the same cached market list as the pages, so it adds no extra load on the exchange. */
export async function CategoryTabs() {
  const { markets } = await listMarketsSafe({ limit: 100 });
  const now = Date.now();
  const sports = [...new Set(markets.map((m) => m.event.sport).filter((s): s is string => !!s))].sort();
  return <HeaderTabs sports={sports} liveCount={markets.filter((m) => isInPlay(m.event, now)).length} />;
}
