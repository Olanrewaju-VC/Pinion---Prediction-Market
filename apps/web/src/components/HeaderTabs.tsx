"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const TABS: Array<{ label: string; href: string; match: (p: URLSearchParams) => boolean }> = [
  { label: "Trending", href: "/", match: () => false },
  { label: "Live", href: "/markets?when=live", match: (p) => p.get("when") === "live" },
  { label: "Today", href: "/markets?when=today", match: (p) => p.get("when") === "today" },
  { label: "Football", href: "/markets?sport=Football", match: (p) => p.get("sport") === "Football" },
  { label: "Tennis", href: "/markets?sport=Tennis", match: (p) => p.get("sport") === "Tennis" },
  { label: "Table Tennis", href: "/markets?sport=Table%20Tennis", match: (p) => p.get("sport") === "Table Tennis" },
  { label: "Basketball", href: "/markets?sport=Basketball", match: (p) => p.get("sport") === "Basketball" },
  { label: "Hockey", href: "/markets?sport=Hockey", match: (p) => p.get("sport") === "Hockey" },
  { label: "Toss-ups", href: "/markets?sort=tossup", match: (p) => p.get("sort") === "tossup" },
  { label: "All markets", href: "/markets", match: (p) => ![...p.keys()].some((k) => ["sport", "when", "sort"].includes(k)) },
];

/** Category tabs under the header, like the strip on Kalshi. Each tab is a link, so back and share links work. */
export function HeaderTabs() {
  const path = usePathname();
  const params = useSearchParams();
  const onMarkets = path === "/markets";
  return (
    <nav aria-label="Categories" className="flex items-center gap-gutter-lg overflow-x-auto no-scrollbar -mb-px">
      {TABS.map((t) => {
        const on = t.label === "Trending" ? path === "/" : onMarkets && t.match(params);
        return (
          <Link
            key={t.label}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 min-h-[40px] inline-flex items-center border-b-2 font-title text-title-sm whitespace-nowrap transition-colors ${
              on
                ? "border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface"
                : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
