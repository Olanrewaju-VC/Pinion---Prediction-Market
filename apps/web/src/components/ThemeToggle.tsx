"use client";
import { Icon } from "./Icon";

export function ThemeToggle({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="Toggle light or dark theme"
      className={`min-w-[44px] min-h-[44px] rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center ${className}`}
      onClick={() => {
        const dark = document.documentElement.classList.toggle("dark");
        try {
          localStorage.setItem("pinion-theme", dark ? "dark" : "light");
        } catch {}
      }}
    >
      <Icon name="contrast" />
    </button>
  );
}
