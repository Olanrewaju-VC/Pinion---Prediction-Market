import { createCryptoComTrading, createMockExchange } from "@pinion/exchange";
import { createApp } from "./app";
import { loadConfig } from "./config";

const cfg = loadConfig();
const trading =
  cfg.mode === "mock"
    ? createMockExchange().trading
    : createCryptoComTrading({ baseUrl: cfg.baseUrl, apiKey: cfg.apiKey!, secret: cfg.apiSecret! });

createApp(cfg, trading).listen(cfg.port, () => {
  console.log(`gateway listening on :${cfg.port} in ${cfg.mode} mode${cfg.paused ? " (PAUSED)" : ""}`);
});
