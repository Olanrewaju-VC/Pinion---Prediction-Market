import { UserProfile } from "@clerk/nextjs";
import { RequireSignIn } from "@/components/RequireSignIn";
import { Shell } from "@/components/Shell";

export default function Page() {
  return (
    <Shell>
      <h1 className="font-headline text-headline-md">Profile and security</h1>
      <RequireSignIn what="your profile">
        <UserProfile routing="hash" />
      </RequireSignIn>
    </Shell>
  );
}
