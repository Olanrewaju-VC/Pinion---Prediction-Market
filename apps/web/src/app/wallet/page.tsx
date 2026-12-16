import { RequireSignIn } from "@/components/RequireSignIn";
import { Shell } from "@/components/Shell";
import { WalletView } from "@/components/WalletView";

export default function Wallet() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Wallet</h1>
      <RequireSignIn what="your wallet">
        <WalletView />
      </RequireSignIn>
    </Shell>
  );
}
