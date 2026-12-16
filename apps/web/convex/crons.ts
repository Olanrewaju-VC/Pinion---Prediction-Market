import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();
crons.interval("settle test positions", { seconds: 30 }, internal.orders.settleDue);
export default crons;
