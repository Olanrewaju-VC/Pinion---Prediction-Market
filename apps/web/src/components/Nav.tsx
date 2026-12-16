"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const ITEMS = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/markets", label: "Markets", icon: "candlestick_chart" },
  { href: "/portfolio", label: "Portfolio", icon: "account_balance_wallet" },
  { href: "/activity", label: "Activity", icon: "receipt_long" },
  { href: "/account", label: "Account", icon: "person" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href) || (href === "/markets" && path.startsWith("/events")));

export function SideNav({ collapsed = false }: { collapsed?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="flex flex-col gap-gutter-xs">
      {ITEMS.map((i) => {
        const on = isActive(path, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            title={collapsed ? i.label : undefined}
            className={`min-h-[36px] px-gutter-md rounded-md flex items-center gap-gutter-md font-label text-label-lg transition active:scale-95 ${
              on
                ? "bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            }`}
          >
            <Icon name={i.icon} fill={on} />
            {!collapsed && i.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomTabs() {
  const path = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 bg-light-surface-container-low dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant"
    >
      {ITEMS.map((i) => {
        const on = isActive(path, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={`min-h-[40px] flex flex-col items-center justify-center gap-0.5 font-label text-label-sm ${
              on ? "text-light-primary dark:text-dark-primary" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            <Icon name={i.icon} fill={on} />
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
