import { query } from "./_generated/server";
import { auth, guard, iso } from "./auth";
import { me } from "./student";
import { summaries } from "./lib/demand";
import { dashboardFor } from "./driver";
import { overviewFor, history } from "./admin";
import { v } from "convex/values";
// Cookie gateway fallback for imperative adapter reads.
export const snapshot = query({
  args: {
    ...auth,
    op: v.string(),
    filters: v.record(v.string(), v.string()),
    now: v.number(),
  },
  handler: async (c, { op, secret, device, token, filters }) => {
    guard(secret);
    switch (op) {
      case "getLocationSummaries":
        return { serverTime: iso(), summaries: await summaries(c) };
      case "getMeRequest":
        return me(c, device);
      case "getDriverDashboard":
        return dashboardFor(c, token);
      case "getAdminOverview":
        return overviewFor(c, token);
      default:
        return history(c, token, op, filters);
    }
  },
});
