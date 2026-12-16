# Pinion: accounts to create, in order

Rule for all of these: **never paste passwords, API secrets or webhook secrets into chat.** You type them
straight into the dashboard that needs them (Vercel, Convex, the gateway host). Tell me only the *names* of
things (project URL, which variables you set) and I will tell you what to do next.

Start the slow ones (business verification) on day 1. Everything else takes minutes.

## Now (needed to test the app this week)

### 1. GitHub: code home, and how Vercel deploys
1. Go to github.com and sign up (use a company email, e.g. a shared Trium address, not a personal one).
2. Create an **organization** (profile menu, "Your organizations", "New organization", free plan).
3. Create a **private** repository named `pinion` inside it. Leave it empty (no README).
4. Send me the repo URL. I will give you the 3 commands to push this folder to it.

### 2. Vercel: hosting for testing
1. vercel.com, "Sign up", choose **Continue with GitHub**. The free Hobby plan is fine for testing. (Vercel's
   free tier is for non-commercial use; move to Pro before real customers.)
2. After the repo is pushed: "Add New", "Project", import `pinion`.
3. Set **Root Directory** to `apps/web` (I will confirm this once the app exists). Framework: Next.js.
4. Add environment variables (Settings, Environment Variables):
   `EXCHANGE_MODE=live-public`, `FX_USD_NGN=1500`, `FEE_USD_PER_CONTRACT=0.02`, `MIN_ORDER_NGN=100`.
   None of these are secrets.
5. Deploy and send me the preview URL.

## Soon (when we add login, wallet and orders)

### 3. Convex: database, live updates, ledger
1. convex.dev, sign in with GitHub, create a team, then a project named `pinion`. You get a **dev** and a
   **prod** deployment; we use dev only for now.
2. On your computer, in this folder, I will have you run `npx convex dev` once and sign in. It writes a
   `.env.local` with the deployment URL. That file is gitignored.
3. Send me the deployment **name** (like `happy-animal-123`), not any keys.

### 4. Auth and phone OTP
- Decision needed from you: **Clerk** (fastest, hosted screens) or **Convex Auth** (cheaper, more work).
  I recommend Clerk for testing. If Clerk: clerk.com, create application "Pinion", enable *Phone number*
  sign-in, and send me the *publishable* key only (it is safe to share).
- SMS for Nigerian numbers: **Termii** (termii.com) or **Africa's Talking**. Sign up, then complete their
  sender ID registration, which can take days in Nigeria. Start it early.

### 5. Cloudflare: Turnstile (bot protection), DNS, later R2 (KYC files)
1. dash.cloudflare.com, sign up. Add your domain later; you can use Turnstile without it.
2. Turnstile: "Turnstile", "Add widget", name `pinion`. It gives a site key (public) and a secret key (private).
   Put the secret in Vercel yourself.
3. R2 (file storage) is only needed when KYC documents are stored, and needs a card on file. Skip for now.

## Long lead (start now, they gate going live)

### 6. Crypto.com: Foreign Broker onboarding (the one that matters most)
API keys are **not self-serve**. They are issued after onboarding with Crypto.com's FCM team.
1. Email or message your Crypto.com contact (the one who sent the partner terms with the $0.02 fee and 50%
   revenue share). Ask for: **Foreign Broker (Non-Disclosed) onboarding**, **UAT/sandbox API key + secret**,
   and **production** later.
2. Ask them the open questions in `PRD.md` section 15 (USD float and funding, can we sell-to-open for NO on
   3+ outcome markets, user.order WebSocket channel for this track, IP allowlist, who owns FX risk).
3. When keys arrive, they go **only** on the gateway service (step 8), never in Vercel or Convex.
4. I do **not** need the keys to keep building. Public market data already works without one.

### 7. Payments and KYC (business verification takes days to weeks)
- **Paystack** (paystack.com): create a business account and complete verification (CAC documents, director
  ID, settlement account). Ask them to enable **Transfers** (needed for withdrawals). Test keys are available
  immediately, even before verification.
- **OPay**: you said OPay for funding. Contact OPay business/merchant support and ask which product allows
  receiving customer payments by API and webhook. I could not verify this from public docs, so confirm before
  we design around it.
- **Dojah** (dojah.io): you wrote "DOja". I assumed Dojah. Please confirm. Sign up, then get sandbox keys
  for BVN/NIN lookup and selfie liveness. Confirm whether your KYC tier needs a CAC/business account.

### 8. Gateway host (only when we have Crypto.com keys)
For sandbox testing the gateway can run on your own laptop, so skip this today. For real use pick one of
Fly.io, Railway or Render (all take a card), and you will need a **static outbound IP** to give Crypto.com
for the allowlist. I will write the deploy steps when we get there.

### 9. Optional, later
Sentry (errors), PostHog (analytics), Axiom (logs). Free tiers, five minutes each.

## What I need from you, summarised
| When | Send me | Never send |
|---|---|---|
| Now | GitHub repo URL, Vercel preview URL | any password or key |
| Soon | Convex deployment name, Clerk publishable key, answer: Clerk or Convex Auth, spelling of "Dojah" | secret keys |
| When Crypto.com replies | what they said and answers to the open questions | API key and secret |

## News and pictures (before launch)

- **Headlines** currently come from Google News' public feed. Google's terms limit that feed to personal, non-commercial use, so it is fine for testing only. Before launch, switch `getNews` in `apps/web/src/lib/media.ts` to a licensed news API (for example NewsAPI.org, GNews or Bing News). You create the account and keep the key; it goes in Vercel as a server-only variable.
- **Portraits** come from Wikipedia. Those images carry Creative Commons or similar licences that need credit. Before launch, show the credit next to each portrait or buy licensed sports imagery (for example from the data provider you choose for scores).
- Only team and player names are sent to these services. Nothing about users is.
