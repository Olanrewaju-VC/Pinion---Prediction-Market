"use client";
import { useClerk, useUser } from "@clerk/nextjs";

export function SignOutRow() {
  const { user } = useUser();
  const { signOut } = useClerk();
  if (!user) return null;
  return (
    <div className="flex items-center justify-between gap-gutter-md rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-gutter-lg py-gutter-md">
      <div className="min-w-0">
        <p className="font-label text-label-lg truncate">{user.fullName ?? user.primaryEmailAddress?.emailAddress}</p>
        {user.fullName && <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{user.primaryEmailAddress?.emailAddress}</p>}
      </div>
      <button onClick={() => signOut({ redirectUrl: "/" })} className="min-h-[36px] px-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md">Sign out</button>
    </div>
  );
}
