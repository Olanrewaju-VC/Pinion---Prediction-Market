import Link from "next/link";

export function SportChips({ sports, active, base = "/markets" }: { sports: string[]; active?: string; base?: string }) {
  const chip = (on: boolean) =>
    `shrink-0 min-h-[36px] px-gutter-lg rounded-full font-label text-label-md inline-flex items-center ${
      on
        ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
        : "bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
    }`;
  return (
    <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-1">
      <Link href={base} className={chip(!active)} aria-current={!active ? "page" : undefined}>All sports</Link>
      {sports.map((s) => (
        <Link key={s} href={`${base}?sport=${encodeURIComponent(s)}`} className={chip(active === s)} aria-current={active === s ? "page" : undefined}>
          {s}
        </Link>
      ))}
    </div>
  );
}
