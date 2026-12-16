import Link from "next/link";
import type { ReactNode } from "react";
import { AuthControls } from "./AuthControls";
import { Icon } from "./Icon";
import { BottomTabs } from "./Nav";
import { OfflineBanner } from "./OfflineBanner";
import { SideBar } from "./SideBar";
import { ThemeToggle } from "./ThemeToggle";
import { TradingBanner } from "./TradingBanner";
import { WalletBalance } from "./WalletBalance";

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <SideBar />
      <div className="flex-1 flex flex-col pb-24 lg:pb-gutter-xl min-w-0">
        <header className="sticky top-0 z-20 bg-light-surface/75 dark:bg-dark-surface/75 backdrop-blur-xl border-b border-light-outline-variant dark:border-dark-outline-variant px-page-margin lg:px-gutter-xl py-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Available balance</span>
              <WalletBalance />
            </div>
            <div className="flex items-center gap-gutter-sm">
              <AuthControls />
              <Link href="/wallet" className="min-h-[36px] px-gutter-md rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center gap-gutter-xs hover:brightness-110 active:scale-95 transition shadow-[0_0_20px_-6px] shadow-light-primary dark:shadow-dark-primary">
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
      <BottomTabs />
    </div>
  );
}
