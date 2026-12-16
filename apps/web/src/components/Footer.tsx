import Link from "next/link";
import { Logo } from "./Logo";

const cols = [
  { title: "Trade", links: [["Markets", "/markets"], ["Portfolio", "/portfolio"], ["Activity", "/activity"], ["Practice mode", "/demo"]] },
  { title: "Account", links: [["Wallet", "/wallet"], ["Profile", "/account"], ["Limits and breaks", "/account/limits"], ["Verify identity", "/account/kyc"]] },
  { title: "Help", links: [["FAQ", "/faq"], ["How prices work", "/faq"], ["How settlement works", "/faq"], ["Play responsibly", "/account/limits"], ["System status", "/status"]] },
] as const;

export function Footer() {
  return (
    <footer className="mt-gutter-xl border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-page-margin lg:px-gutter-xl pt-gutter-xl pb-gutter-lg">
      <div className="max-w-[1500px] mx-auto grid gap-gutter-lg grid-cols-2 md:gap-gutter-xl md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="flex flex-col gap-gutter-md col-span-2 md:col-span-1">
          <Link href="/" className="inline-flex items-center gap-gutter-sm" aria-label="Pinion home">
            <Logo size={34} />
            <span className="font-headline text-headline-sm">Pinion</span>
          </Link>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">Trade on real-world events in Naira. You choose a side, we show the odds.</p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title} className="flex flex-col gap-gutter-sm">
            <h2 className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">{c.title}</h2>
            {c.links.map(([label, href]) => (
              <Link key={label} href={href} className="font-title text-title-sm w-fit hover:text-light-primary dark:hover:text-dark-primary transition-colors">{label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="max-w-[1500px] mx-auto mt-gutter-xl pt-gutter-md border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30 flex flex-col md:flex-row gap-gutter-sm md:items-center md:justify-between font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span>© {new Date().getFullYear()} Pinion. Trading carries risk. Only stake what you can afford to lose.</span>
        <span>Prices shown in Naira. Odds are set by the market, not by Pinion.</span>
      </div>
    </footer>
  );
}
