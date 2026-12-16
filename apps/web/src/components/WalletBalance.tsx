"use client";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect } from "react";
import { formatNgn } from "@pinion/money";
import { api } from "../../convex/_generated/api";

/** Header balance. Also creates the Pinion profile and wallet the first time someone signs in. */
export function WalletBalance() {
  const { isAuthenticated } = useConvexAuth();
  const store = useMutation(api.users.store);
  const wallet = useQuery(api.ledger.myWallet, isAuthenticated ? {} : "skip");

  useEffect(() => {
    if (isAuthenticated) void store();
  }, [isAuthenticated, store]);

  const available = isAuthenticated && wallet ? formatNgn(wallet.availableKobo / 100, { fixed: true }) : "₦0.00";
  return <span className="font-numeric text-numeric-lg-mobile lg:text-numeric-lg tabular-nums">{available}</span>;
}
