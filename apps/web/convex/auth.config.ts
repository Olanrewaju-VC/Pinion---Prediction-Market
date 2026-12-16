// Tells Convex to trust sign-in tokens issued by our Clerk development instance.
// For production, replace the domain with the production Clerk issuer.
export default {
  providers: [
    {
      domain: "https://living-snipe-9382.clerk.accounts.dev",
      applicationID: "convex",
    },
  ],
};
