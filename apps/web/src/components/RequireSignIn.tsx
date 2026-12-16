"use client";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import type { ReactNode } from "react";

export function RequireSignIn({ children, what }: { children: ReactNode; what: string }) {
  return (
    <>
      <AuthLoading>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Loading…</p>
      </AuthLoading>
      <Unauthenticated>
        <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-xl flex flex-col gap-gutter-md items-start">
          <h2 className="font-headline text-headline-sm">Sign in to see {what}</h2>
          <div className="flex gap-gutter-sm">
            <SignInButton mode="modal">
              <button className="min-h-[36px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Sign in</button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="min-h-[36px] px-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg">Create account</button>
            </SignUpButton>
          </div>
        </div>
      </Unauthenticated>
      <Authenticated>{children}</Authenticated>
    </>
  );
}
