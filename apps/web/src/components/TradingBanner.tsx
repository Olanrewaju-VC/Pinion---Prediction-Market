"use client";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Icon } from "./Icon";

/** Shown above every page while an operator has paused trading. */
export function TradingBanner() {
  const s = useQuery(api.testMode.status);
  if (!s?.paused) return null;
  return (
    <div role="status" className="px-page-margin lg:px-gutter-xl py-gutter-sm bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-md flex items-center gap-gutter-sm">
      <Icon name="engineering" size={18} /> {s.pausedNote ?? "Trading is paused for maintenance. Open positions are safe."}
    </div>
  );
}
