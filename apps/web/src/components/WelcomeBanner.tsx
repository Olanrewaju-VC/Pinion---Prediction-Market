"use client";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { Unauthenticated } from "convex/react";
import Link from "next/link";
import { Icon } from "./Icon";

/** Shown only to people who are not signed in. */
export function WelcomeBanner() {
  return (
    <Unauthenticated>
      <section aria-label="Welcome" className="rounded-lg bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container p-gutter-xl flex flex-col gap-gutter-md">
        <h2 className="font-display text-headline-lg">Trade what you know</h2>
        <div className="flex gap-gutter-sm flex-wrap">
          <SignUpButton mode="modal">
            <button className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Create account</button>
          </SignUpButton>
          <SignInButton mode="modal">
            <button className="min-h-[44px] px-gutter-lg rounded-md border border-current font-label text-label-lg">Log in</button>
          </SignInButton>
          <Link href="/demo" className="min-h-[44px] px-gutter-md inline-flex items-center gap-1 font-label text-label-lg">
            Try the demo <Icon name="arrow_forward" size={18} />
          </Link>
        </div>
      </section>
    </Unauthenticated>
  );
}
