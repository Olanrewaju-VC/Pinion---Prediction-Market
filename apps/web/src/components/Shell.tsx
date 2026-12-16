import Link from "next/link";
import type { ReactNode } from "react";
import { AuthControls } from "./AuthControls";
import { Suspense } from "react";
import { Footer } from "./Footer";
import { HeaderSearch } from "./HeaderSearch";
import { CategoryTabs } from "./CategoryTabs";
import { HeaderTabs } from "./HeaderTabs";
import { Icon } from "./Icon";
import { BottomTabs } from "./Nav";
import { NavProgress } from "./NavProgress";
import { OfflineBanner } from "./OfflineBanner";
import { SideBar } from "./SideBar";
import { ThemeToggle } from "./ThemeToggle";
import { TradingBanner } from "./TradingBanner";
import { WalletBalance } from "./WalletBalance";

/** `rail` is a panel on the right (used only for the order ticket on an event page). `wide` lets lists fill the screen. */
export function Shell({ children, rail, wide = false }: { children: ReactNode; rail?: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen flex">
      <SideBar />
      <div className="flex-1 flex flex-col pb-24 lg:pb-gutter-xl min-w-0">
        <header className="sticky top-0 z-20 bg-light-surface/70 dark:bg-dark-surface/70 backdrop-blur-xl border-b border-light-outline-variant/30 dark:border-dark-outline-variant/40 px-page-margin lg:px-gutter-xl pt-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Available balance</span>
              <WalletBalance />
            </div>
            <div className="hidden md:flex flex-1 justify-center px-gutter-md">
              <Suspense fallback={null}><HeaderSearch /></Suspense>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <AuthControls />
              <Link href="/wallet" className="press min-h-[36px] px-gutter-md rounded-md bg-gradient-to-r from-light-primary to-light-primary-container dark:from-dark-primary dark:to-[#3BB8E8] text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center gap-gutter-xs shadow-[0_0_20px_-6px] shadow-light-primary dark:shadow-dark-primary">
                <Icon name="add" size={18} /> Deposit
              </Link>
              <ThemeToggle className="lg:hidden" />
            </div>
          </div>
          <div className="md:hidden pt-gutter-sm">
            <Suspense fallback={null}><HeaderSearch /></Suspense>
          </div>
          <div className="pt-gutter-sm">
            <Suspense fallback={<Suspense fallback={null}><HeaderTabs /></Suspense>}><CategoryTabs /></Suspense>
          </div>
          <Suspense fallback={null}><NavProgress /></Suspense>
        </header>
        <OfflineBanner />
        <TradingBanner />
        <div className="flex-1 flex items-start gap-gutter-xl px-page-margin lg:px-gutter-xl py-gutter-lg">
          <main className={`flex-1 min-w-0 flex flex-col gap-section w-full mx-auto ${wide ? "max-w-[1500px]" : "max-w-3xl"}`}>{children}</main>
          {rail && <aside className="hidden lg:block w-[340px] shrink-0 sticky top-[140px]">{rail}</aside>}
        </div>
        <Footer />
      </div>
      <BottomTabs />
    </div>
  );
}
