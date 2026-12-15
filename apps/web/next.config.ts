import type { NextConfig } from "next";

const config: NextConfig = {
  // Workspace packages ship TypeScript source
  transpilePackages: ["@pinion/exchange", "@pinion/money"],
};
export default config;
