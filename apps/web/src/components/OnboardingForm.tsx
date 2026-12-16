"use client";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { Turnstile } from "./Turnstile";

export function OnboardingForm() {
  const me = useQuery(api.users.me);
  const accept = useMutation(api.users.acceptRisk);
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsCaptcha = !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  if (me === undefined) return <p>Loading…</p>;
  if (me === null) return <p className="font-body text-body-md">Setting up your profile…</p>;
  if (me.riskAcceptedAt) {
    return (
      <div className="flex flex-col gap-gutter-md items-start">
        <p className="font-body text-body-md">You have already confirmed this.</p>
        <button onClick={() => router.push("/account/kyc")} className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Continue to verification</button>
      </div>
    );
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/turnstile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
      if (!res.ok) throw new Error("Security check failed. Please try again.");
      await accept();
      router.push("/account/kyc");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg max-w-xl">
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Prediction markets carry real financial risk. Outcomes are never guaranteed.</p>
      <label className="flex gap-gutter-md items-start font-body text-body-md">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1 w-5 h-5" />
        <span>I confirm that I am 18 years or older, reside in Nigeria, and understand that if my prediction is wrong I can lose the full cost and fee of my order.</span>
      </label>
      <Turnstile onToken={setToken} />
      {error && <p role="alert" className="font-body text-body-md text-light-error dark:text-dark-error">{error}</p>}
      <button
        disabled={!checked || busy || (needsCaptcha && !token)}
        onClick={submit}
        className="min-h-[48px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
      >
        Confirm age & continue to KYC
      </button>
    </div>
  );
}
