import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";

const LINKS = [
  { href: "/account/kyc", icon: "verified_user", label: "Verify your identity", note: "BVN or NIN, selfie, ID" },
  { href: "/onboarding", icon: "gavel", label: "Age and risk confirmation", note: "Required before trading" },
  { href: "/wallet", icon: "account_balance_wallet", label: "Wallet", note: "Balance, deposits and withdrawals" },
];

export default function Account() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Account</h1>
      <ul className="flex flex-col gap-gutter-sm">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="min-h-[56px] px-gutter-lg py-gutter-md rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center gap-gutter-md">
              <Icon name={l.icon} className="text-light-primary dark:text-dark-primary" />
              <div className="flex-1"><p className="font-label text-label-lg">{l.label}</p><p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{l.note}</p></div>
              <Icon name="chevron_right" />
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
