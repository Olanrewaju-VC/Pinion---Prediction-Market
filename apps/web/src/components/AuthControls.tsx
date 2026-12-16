import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";

export function AuthControls() {
  return (
    <Suspense fallback={<span className="w-[44px] h-[44px]" />}>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className="min-h-[36px] px-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg">Sign in</button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button type="button" className="hidden sm:inline-flex min-h-[36px] px-gutter-md items-center rounded-md font-label text-label-lg text-light-primary dark:text-dark-primary">Sign up</button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </Suspense>
  );
}
