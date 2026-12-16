"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { SORT_LABEL, TYPE_LABEL, WHEN_LABEL } from "@/lib/filters";
import { Icon } from "./Icon";

const MAX_OPTIONS = [
  { v: "", label: "Any price" },
  { v: "300", label: "Up to ₦300" },
  { v: "600", label: "Up to ₦600" },
  { v: "1000", label: "Up to ₦1,000" },
];

const select =
  "min-h-[44px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md font-label text-label-md text-light-on-surface dark:text-dark-on-surface";

export function MarketFilters({ sports, leagues }: { sports: string[]; leagues: string[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "sport") next.delete("league"); // leagues belong to a sport
    router.replace(`${path}?${next}`, { scroll: false });
  };
  const get = (k: string) => params.get(k) ?? "";
  const active = ["q", "sport", "league", "when", "type", "max", "sort"].filter((k) => get(k) && !(k === "sort" && get(k) === "soonest"));

  const chip = (on: boolean) =>
    `shrink-0 min-h-[44px] px-gutter-lg rounded-full font-label text-label-md inline-flex items-center transition-colors ${
      on
        ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
        : "bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
    }`;

  return (
    <div className="flex flex-col gap-gutter-md">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          set("q", searchRef.current?.value.trim() ?? "");
        }}
        className="relative"
      >
        <Icon name="search" className="absolute left-gutter-md top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
        <input
          ref={searchRef}
          key={get("q")}
          defaultValue={get("q")}
          name="q"
          type="search"
          placeholder="Search a team, player or event"
          aria-label="Search markets"
          onChange={(e) => {
            if (e.target.value === "") set("q", "");
          }}
          className="w-full min-h-[48px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-12 pr-gutter-md font-body text-body-md"
        />
      </form>

      <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Sport">
        <button className={chip(!get("sport"))} onClick={() => set("sport", "")} aria-pressed={!get("sport")}>All sports</button>
        {sports.map((s) => (
          <button key={s} className={chip(get("sport") === s)} onClick={() => set("sport", s)} aria-pressed={get("sport") === s}>{s}</button>
        ))}
      </div>

      {get("sport") && leagues.length > 1 && (
        <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-1" role="group" aria-label="League">
          <button className={chip(!get("league"))} onClick={() => set("league", "")} aria-pressed={!get("league")}>All leagues</button>
          {leagues.map((l) => (
            <button key={l} className={chip(get("league") === l)} onClick={() => set("league", l)} aria-pressed={get("league") === l}>
              {l.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
        <label className="flex flex-col gap-1"><span className="sr-only">When</span>
          <select className={select} value={get("when") || "any"} onChange={(e) => set("when", e.target.value === "any" ? "" : e.target.value)}>
            {Object.entries(WHEN_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1"><span className="sr-only">Format</span>
          <select className={select} value={get("type") || "any"} onChange={(e) => set("type", e.target.value === "any" ? "" : e.target.value)}>
            {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1"><span className="sr-only">Price per contract</span>
          <select className={select} value={get("max")} onChange={(e) => set("max", e.target.value)}>
            {MAX_OPTIONS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1"><span className="sr-only">Sort by</span>
          <select className={select} value={get("sort") || "soonest"} onChange={(e) => set("sort", e.target.value === "soonest" ? "" : e.target.value)}>
            {Object.entries(SORT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      {active.length > 0 && (
        <Link href={path} className="self-start min-h-[44px] inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary">
          <Icon name="filter_alt_off" size={18} /> Clear all filters
        </Link>
      )}
    </div>
  );
}
