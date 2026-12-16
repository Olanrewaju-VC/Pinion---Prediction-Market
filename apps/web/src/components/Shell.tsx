import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import { BottomTabs, SideNav } from "./Nav";
import { OfflineBanner } from "./OfflineBanner";
import { TradingBanner } from "./TradingBanner";
import { WalletBalance } from "./WalletBalance";
import { AuthControls } from "./AuthControls";
import { ThemeToggle } from "./ThemeToggle";

export function Shell({ children, rail }: { children: ReactNode; rail?: ReactNode }) {
  return (
    <div className={`min-h-screen flex flex-col lg:grid ${rail ? "lg:grid-cols-[240px_1fr_360px]" : "lg:grid-cols-[240px_1fr]"}`}>
      <aside className="hidden lg:flex lg:flex-col lg:justify-between bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl min-h-screen sticky top-0 h-screen">
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center font-headline text-title-md">P</span>
              <span className="font-headline text-headline-sm">Pinion</span>
            </Link>
            <ThemeToggle />
          </div>
          <SideNav />
        </div>
        <div className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md">New here?</span>
          <Link href="/demo" className="mt-gutter-xs font-label text-label-md text-light-primary dark:text-dark-primary inline-flex items-center gap-gutter-xs">
            Try the demo <Icon name="arrow_forward" size={16} />
          </Link>
          <Link href="/faq" className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">FAQ</Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col pb-24 lg:pb-gutter-xl min-w-0">
        <header className="sticky top-0 z-20 bg-light-surface dark:bg-dark-surface border-b border-light-outline-variant dark:border-dark-outline-variant px-page-margin lg:px-gutter-xl py-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Available balance</span>
              <WalletBalance />
            </div>
            <div className="flex items-center gap-gutter-sm">
              <AuthControls />
              <Link href="/wallet" className="min-h-[44px] px-gutter-md rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center gap-gutter-xs">
                <Icon name="add" size={18} /> Deposit
              </Link>
              <ThemeToggle className="lg:hidden" />
            </div>
          </div>
        </header>
        <OfflineBanner />
        <TradingBanner />
        <main className="px-page-margin lg:px-gutter-xl py-gutter-lg flex flex-col gap-section max-w-4xl w-full mx-auto">{children}</main>
      </div>

      {rail && (
        <aside className="hidden lg:block border-l border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xl sticky top-0 h-screen overflow-y-auto">
          {rail}
        </aside>
      )}
      <BottomTabs />
    </div>
  );
}
