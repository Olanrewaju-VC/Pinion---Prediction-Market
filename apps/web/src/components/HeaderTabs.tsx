"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type Tab = { label: string; href: string; on: boolean; count?: number };

/** Category tabs under the header. Sports come from live data, so a tab never opens an empty page. */
export function HeaderTabs({ sports = [], liveCount = 0 }: { sports?: string[]; liveCount?: number }) {
  const path = usePathname();
  const p = useSearchParams();
  const m = path === "/markets";
  const only = (k: string, v: string) => m && p.get(k) === v;
  const filtered = m && ["sport", "when", "sort"].some((k) => p.has(k));
  const tabs: Tab[] = [
    { label: "Trending", href: "/", on: path === "/" },
    { label: "Live", href: "/markets?when=live", on: only("when", "live"), count: liveCount },
    { label: "Today", href: "/markets?when=today", on: only("when", "today") },
    ...sports.map((s) => ({ label: s, href: `/markets?sport=${encodeURIComponent(s)}`, on: only("sport", s) })),
    { label: "Toss-ups", href: "/markets?sort=tossup", on: only("sort", "tossup") },
    { label: "All markets", href: "/markets", on: m && !filtered },
    { label: "Watching", href: "/watching", on: path === "/watching" },
  ];
  return (
    <nav aria-label="Categories" className="flex items-center gap-gutter-lg overflow-x-auto no-scrollbar -mb-px">
      {tabs.map((t) => (
        <Link
          key={t.label}
          href={t.href}
          aria-current={t.on ? "page" : undefined}
          className={`shrink-0 min-h-[44px] md:min-h-[40px] inline-flex items-center gap-1.5 border-b-2 font-title text-title-sm whitespace-nowrap transition-colors ${
            t.on
              ? "border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface"
              : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          }`}
        >
          {t.label}
          {t.count ? <span className="px-1.5 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container font-label text-label-md">{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
