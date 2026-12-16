"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { SideNav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";

const KEY = "pinion-sidebar-collapsed";

/** Desktop sidebar. Collapses to an icon rail; the choice is remembered. */
export function SideBar() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(localStorage.getItem(KEY) === "1"), []);
  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem(KEY, c ? "0" : "1");
      return !c;
    });
  };

  return (
    <aside
      data-collapsed={collapsed}
      className={`hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen overflow-hidden bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 backdrop-blur border-r border-light-outline-variant dark:border-dark-outline-variant py-gutter-lg transition-[width] duration-surface-enter ease-surface-enter ${collapsed ? "w-[64px] px-gutter-sm" : "w-[220px] px-gutter-lg"}`}
    >
      <div className="flex flex-col gap-gutter-xl">
        <div className={`flex items-center ${collapsed ? "flex-col gap-gutter-md" : "justify-between"}`}>
          <Link href="/" aria-label="Pinion home" className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 shrink-0 rounded-md bg-gradient-to-br from-light-primary to-light-tertiary dark:from-dark-primary dark:to-dark-tertiary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center font-headline text-title-md shadow-[0_0_18px_-2px] shadow-light-primary/50 dark:shadow-dark-primary/50">P</span>
            {!collapsed && <span className="font-headline text-headline-sm">Pinion</span>}
          </Link>
          {!collapsed && <ThemeToggle />}
        </div>
        <SideNav collapsed={collapsed} />
      </div>
      <div className={`flex flex-col gap-gutter-sm ${collapsed ? "items-center" : ""}`}>
        {collapsed && <ThemeToggle />}
        <button
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="min-h-[36px] rounded-md flex items-center gap-gutter-md px-gutter-md font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container active:scale-95 transition"
        >
          <Icon name={collapsed ? "keyboard_double_arrow_right" : "keyboard_double_arrow_left"} />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
