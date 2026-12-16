import Link from "next/link";
import { Shell } from "@/components/Shell";
import { FX } from "@/lib/config";
import { payoutNgn } from "@/lib/view";

const rate = Number(FX.ngnPerUsd).toLocaleString("en-NG");

const SECTIONS: { title: string; items: { q: string; a: string }[] }[] = [
  {
    title: "The basics",
    items: [
      { q: "What is a prediction market?", a: "You trade on whether a real event will happen, such as a team winning a match. Each outcome has a price, and the price is the market's view of its chance." },
      { q: "What is a contract?", a: `A contract pays ${payoutNgn()} if you are right and ₦0 if you are wrong. You can buy part of a contract, so an order can start from ₦100.` },
      { q: "How do prices work?", a: "A contract priced at ₦780 means about a 52% chance, because it pays " + payoutNgn() + " if it happens. When more people expect an outcome, its price goes up." },
      { q: "What do the odds mean?", a: "Next to each outcome you see its chance in percent and a multiple. 60% and 1.67x means each ₦1 you put in pays back ₦1.67 if you are right." },
      { q: "What do YES and NO mean?", a: "YES backs an outcome. NO backs the other side. On a three-outcome market (home, draw, away) only YES is offered, so you buy the outcome you expect." },
    ],
  },
  {
    title: "Placing an order",
    items: [
      { q: "How much does an order cost?", a: "The amount you enter is what you pay. The ticket shows what you stand to win and lose. A small fee per contract is included in the amount, and Details lists it." },
      { q: "What is the most I can lose?", a: "What you paid, fee included. You cannot lose more than that." },
      { q: "What is the minimum order?", a: "₦100." },
      { q: "Why does my order show fewer contracts than I expected?", a: "Contracts are rounded down to the nearest 0.01, and your total is the price plus the fee." },
      { q: "What if the price moves?", a: "Your order fills at the price shown when you place it. If no one is selling that outcome, the order does not go through." },
    ],
  },
  {
    title: "Results and payouts",
    items: [
      { q: "When do I get paid?", a: "When the official result is confirmed, winning contracts pay out to your wallet. Losing contracts pay nothing. In test mode and practice, results arrive within a minute so you can see the full cycle." },
      { q: "Can I sell before the event ends?", a: "Yes. Tap Sell on a position, on the event page or in Portfolio, to sell at the live buying price shown as Worth now. It can be more or less than you paid." },
      { q: "What does LIVE mean on a card?", a: "The scheduled start time has passed. Prices keep moving until the result." },
    ],
  },
  {
    title: "Money",
    items: [
      { q: "Which currency do I use?", a: `Naira. Prices come from a dollar market and convert at ₦${rate} per $1 for now.` },
      { q: "How do I deposit or withdraw?", a: "Bank deposits and withdrawals are coming soon." },
      { q: "What is test mode?", a: "Test mode uses real prices with play money. Results are simulated: each position's chance of winning is the price you paid. Nothing is sent to the exchange and the money cannot be withdrawn." },
      { q: "Can I set limits?", a: "Yes. Under Account, Limits and breaks, set a daily deposit limit and a weekly loss limit, take a break of 24 hours to 30 days, or lock trading for 6 months or permanently." },
    ],
  },
];

export default function Faq() {
  return (
    <Shell>
      <div className="flex items-center justify-between gap-gutter-md flex-wrap">
        <h1 className="font-headline text-headline-md">FAQ</h1>
        <Link href="/demo" className="min-h-[36px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg inline-flex items-center">
          Try the demo
        </Link>
      </div>
      {SECTIONS.map((s) => (
        <section key={s.title} aria-labelledby={s.title} className="flex flex-col gap-gutter-sm">
          <h2 id={s.title} className="font-headline text-headline-sm">{s.title}</h2>
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant overflow-hidden">
            {s.items.map((i) => (
              <details key={i.q} className="group bg-light-surface-container-low dark:bg-dark-surface-container-low">
                <summary className="min-h-[40px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md cursor-pointer list-none font-label text-label-lg [&::-webkit-details-marker]:hidden">
                  {i.q}
                  <span className="material-symbols-outlined transition-transform group-open:rotate-180" aria-hidden="true">expand_more</span>
                </summary>
                <p className="px-gutter-lg pb-gutter-lg font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">{i.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </Shell>
  );
}
