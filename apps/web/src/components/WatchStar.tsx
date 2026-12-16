"use client";
import { SignInButton } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { Icon } from "./Icon";

/** Star to watch an event. Signed-out visitors are asked to sign in. Sits above the card's own link. */
export function WatchStar({ eventSymbol, className = "" }: { eventSymbol: string; className?: string }) {
  const { isAuthenticated } = useConvexAuth();
  const mine = useQuery(api.watchlist.mine);
  const toggle = useMutation(api.watchlist.toggle);
  const [error, setError] = useState("");
  const on = !!mine?.includes(eventSymbol);
  const base = `press z-10 w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur bg-black/40 text-white hover:bg-black/60 ${className}`;

  if (!isAuthenticated)
    return (
      <SignInButton mode="modal">
        <button type="button" aria-label="Sign in to watch this event" className={base}><Icon name="star" size={20} /></button>
      </SignInButton>
    );
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Stop watching this event" : "Watch this event"}
      title={error || undefined}
      onClick={() => toggle({ eventSymbol }).then(() => setError("")).catch((e) => setError(e instanceof Error ? e.message.replace(/^.*Error: /, "") : "Could not update"))}
      className={`${base} ${on ? "text-[#FFB347]" : ""}`}
    >
      <Icon name="star" size={20} fill={on} />
    </button>
  );
}
