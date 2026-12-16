import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("settle positions", { seconds: 30 }, internal.orders.settleDue);
crons.interval("sample prices", { seconds: 60 }, internal.prices.sample);
export default crons;
