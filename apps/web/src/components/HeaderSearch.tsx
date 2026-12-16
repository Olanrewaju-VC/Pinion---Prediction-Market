"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon } from "./Icon";
import { startNavProgress } from "./NavProgress";

/** Search box in the header. Enter opens Markets filtered by the words typed; "/" focuses it from anywhere. */
export function HeaderSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && t && !/INPUT|TEXTAREA|SELECT/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      role="search"
      className="relative flex-1 max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        const q = ref.current?.value.trim() ?? "";
        startNavProgress();
        router.push(q ? `/markets?q=${encodeURIComponent(q)}` : "/markets");
      }}
    >
      <Icon name="search" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
      <input
        ref={ref}
        key={params.get("q") ?? ""}
        defaultValue={params.get("q") ?? ""}
        type="search"
        name="q"
        aria-label="Search events"
        placeholder="Search teams, players, events"
        autoComplete="off"
        className="w-full min-h-[40px] pl-10 pr-10 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-body text-body-md placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:shadow-[0_0_0_3px] focus:shadow-light-primary/15 dark:focus:shadow-dark-primary/20 transition"
      />
      <kbd className="hidden md:block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">/</kbd>
    </form>
  );
}
