"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const EVENT = "pinion:navstart";

/** Call before a programmatic navigation (router.push or replace) so the bar shows. Link clicks are caught automatically. */
export const startNavProgress = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
};

/**
 * A thin line along the header's bottom border that runs while the next page loads.
 * Starts on any internal link click, finishes when the address changes.
 */
export function NavProgress() {
  const path = usePathname();
  const params = useSearchParams();
  const where = `${path}?${params.toString()}`;
  const [state, setState] = useState<"idle" | "run" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timers = useRef<number[]>([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const start = () => {
    clear();
    setState("run");
    setWidth(8);
    const steps: Array<[number, number]> = [[120, 35], [600, 60], [1800, 78], [4500, 88]];
    steps.forEach(([ms, w]) => timers.current.push(window.setTimeout(() => setWidth(w), ms)));
    timers.current.push(window.setTimeout(() => finish(), 12_000)); // never get stuck
  };
  const finish = () => {
    clear();
    setWidth(100);
    setState("done");
    timers.current.push(window.setTimeout(() => { setState("idle"); setWidth(0); }, 350));
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname + url.search === location.pathname + location.search) return;
      start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener(EVENT, start);
    return () => { document.removeEventListener("click", onClick, true); window.removeEventListener(EVENT, start); clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The address changed: the new page has arrived.
  useEffect(() => { if (state === "run") finish(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [where]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-0 right-0 bottom-0 h-[2px] overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-light-primary via-light-secondary to-light-tertiary dark:from-dark-primary dark:via-dark-secondary dark:to-dark-tertiary shadow-[0_0_8px_1px] shadow-light-primary/60 dark:shadow-dark-primary/60"
        style={{ width: `${width}%`, opacity: state === "idle" ? 0 : state === "done" ? 0.9 : 1, transition: state === "run" ? "width 0.6s ease-out" : "width 0.2s ease-out, opacity 0.35s ease-out 0.1s" }}
      />
    </div>
  );
}
