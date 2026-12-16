import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";
import { SignOutRow } from "@/components/SignOutRow";

const LINKS = [
  { href: "/account/profile", icon: "person", label: "Profile and security" },
  { href: "/wallet", icon: "account_balance_wallet", label: "Wallet" },
  { href: "/account/limits", icon: "tune", label: "Limits and breaks" },
  { href: "/account/kyc", icon: "verified_user", label: "Verify your identity" },
  { href: "/demo", icon: "school", label: "Practice with real events" },
  { href: "/faq", icon: "help", label: "FAQ" },
];

export default function Account() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Account</h1>
      <SignOutRow />
      <ul className="flex flex-col gap-gutter-sm">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="min-h-[40px] px-gutter-lg py-gutter-md rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center gap-gutter-md">
              <Icon name={l.icon} className="text-light-primary dark:text-dark-primary" />
              <span className="flex-1 font-label text-label-lg">{l.label}</span>
              <Icon name="chevron_right" />
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
