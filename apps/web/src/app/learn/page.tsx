import { Shell } from "@/components/Shell";
import { payoutNgn } from "@/lib/view";

const STEPS = [
  { title: "Pick an outcome", body: "Buy YES if you think it happens. On a two-outcome event, Buy NO backs the other side at that side's own price." },
  { title: "The price is the chance", body: `Each contract pays ${payoutNgn()} if you are right and ₦0 if you are wrong. A contract that costs ₦780 means the market gives it about a 52% chance.` },
  { title: "Hold until the result", body: "Your position settles when the official result is in. Selling early at the live price is planned and not available yet." },
];
const GLOSSARY = [
  ["Contract", `A YES or NO position that pays ${payoutNgn()} if right and ₦0 if wrong. You can buy part of a contract, so an order can start from ₦100.`],
  ["Fee", "A fixed amount per contract, added to the price. It is shown before you place any order."],
  ["Spread", "The gap between the lowest price a seller asks and the highest price a buyer bids on the order book."],
  ["Three-way market", "A market with three outcomes that cannot all happen: home win, draw, away win. NO is not offered there. Buy the outcome you expect."],
  ["Maximum loss", "What you paid, fee included. You can never lose more than that."],
];

export default function Learn() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">How Pinion works</h1>
      <ol className="flex flex-col gap-gutter-md">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex gap-gutter-lg">
            <span className="font-numeric text-numeric-md text-light-primary dark:text-dark-primary" aria-hidden="true">{i + 1}</span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-md">{s.title}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <section aria-labelledby="glossary" className="flex flex-col gap-gutter-md">
        <h2 id="glossary" className="font-headline text-headline-sm">Glossary</h2>
        <dl className="flex flex-col divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
          {GLOSSARY.map(([t, d]) => (
            <div key={t} className="py-gutter-md grid sm:grid-cols-[180px_1fr] gap-gutter-xs sm:gap-gutter-lg">
              <dt className="font-label text-label-lg">{t}</dt>
              <dd className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Shell>
  );
}
