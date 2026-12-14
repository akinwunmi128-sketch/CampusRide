import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";
const jobs = cronJobs();
jobs.interval("expiry", { minutes: 1 }, internal.internal.sweep);
jobs.interval("retention", { hours: 1 }, internal.internal.prune);
export default jobs;
