"use client";
import Link from "next/link";
import { Icon } from "./Icon";
import { SideNav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";

const KEY = "pinion-sidebar-collapsed";

/**
 * Desktop sidebar. Collapses to an icon rail and remembers the choice.
 * The state lives on <html data-sb="1"> (set by a script before first paint) so there is no flash or jump on load.
 */
export function SideBar() {
  const toggle = () => {
    const root = document.documentElement;
    root.classList.add("sb-anim");
    const next = root.dataset.sb === "1" ? "" : "1";
    if (next) root.dataset.sb = next;
    else delete root.dataset.sb;
    try { localStorage.setItem(KEY, next ? "1" : "0"); } catch { /* private mode */ }
  };

  return (
    <aside className="sb hidden lg:flex flex-col justify-between shrink-0 sticky top-0 h-screen overflow-hidden bg-light-surface-container-low/80 dark:bg-dark-surface-container-low/80 backdrop-blur border-r border-light-outline-variant/30 dark:border-dark-outline-variant/40 py-gutter-lg">
      <div className="flex flex-col gap-gutter-xl">
        <div className="sb-row flex items-center justify-between">
          <Link href="/" aria-label="Pinion home" className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 shrink-0 rounded-md bg-gradient-to-br from-light-primary to-light-secondary dark:from-dark-primary dark:to-dark-secondary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center font-headline text-title-md shadow-[0_0_18px_-2px] shadow-light-primary/50 dark:shadow-dark-primary/50">P</span>
            <span className="sb-hide font-headline text-headline-sm">Pinion</span>
          </Link>
          <button onClick={toggle} aria-label="Collapse or expand sidebar" className="press w-8 h-8 rounded-md inline-flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container">
            <span className="sb-hide"><Icon name="left_panel_close" size={20} /></span>
            <span className="sb-show"><Icon name="left_panel_open" size={20} /></span>
          </button>
        </div>
        <SideNav />
      </div>
      <div className="sb-foot flex">
        <ThemeToggle />
      </div>
    </aside>
  );
}
