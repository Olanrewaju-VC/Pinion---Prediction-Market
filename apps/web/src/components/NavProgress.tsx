"use client";
import { useEffect, useState } from "react";

const EVENT = "pinion:navstart";
const MAX_MS = 15_000;

/**
 * Progress lives outside React. Each page draws its own header, so the bar is torn down and rebuilt while a
 * page loads; module state lets the new copy carry on from where the old one was.
 */
const nav = { active: false, startedAt: 0, from: "", doneAt: 0 };

const here = () => location.pathname + location.search;

/** Call before a programmatic navigation (router.push or replace). Link clicks are caught automatically. */
export const startNavProgress = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
};

function begin() {
  nav.active = true;
  nav.startedAt = Date.now();
  nav.from = here();
  nav.doneAt = 0;
}

/** Skeleton screens carry data-page-loading, so the bar keeps going until the real page is in place. */
const arrived = () => here() !== nav.from && !document.querySelector("[data-page-loading]");

/** A thin line along the header's bottom border that runs from the click until the new page has appeared. */
export function NavProgress() {
  const [, tick] = useState(0);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname + url.search === here()) return;
      begin();
      tick((n) => n + 1);
    };
    const onStart = () => { begin(); tick((n) => n + 1); };
    document.addEventListener("click", onClick, true);
    window.addEventListener(EVENT, onStart);
    const timer = setInterval(() => {
      if (nav.active && !nav.doneAt && (arrived() || Date.now() - nav.startedAt > MAX_MS)) nav.doneAt = Date.now();
      if (nav.doneAt && Date.now() - nav.doneAt > 450) { nav.active = false; nav.doneAt = 0; }
      tick((n) => n + 1);
    }, 80);
    return () => { document.removeEventListener("click", onClick, true); window.removeEventListener(EVENT, onStart); clearInterval(timer); };
  }, []);

  const elapsed = Date.now() - nav.startedAt;
  const done = nav.doneAt > 0;
  // Eases toward 90% while waiting, jumps to 100% on arrival, then fades.
  const width = !nav.active ? 0 : done ? 100 : Math.max(6, 90 * (1 - Math.exp(-elapsed / 1400)));
  const fade = done && Date.now() - nav.doneAt > 120;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-0 right-0 bottom-0 h-[2px] overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-light-primary via-light-secondary to-light-tertiary dark:from-dark-primary dark:via-dark-secondary dark:to-dark-tertiary shadow-[0_0_8px_1px] shadow-light-primary/60 dark:shadow-dark-primary/60"
        style={{ width: `${width}%`, opacity: nav.active && !fade ? 1 : 0, transition: done ? "width 0.15s ease-out, opacity 0.3s ease-out" : "width 0.1s linear" }}
      />
    </div>
  );
}
