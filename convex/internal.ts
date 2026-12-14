import { internalMutation } from "./_generated/server";
import { expire } from "./queue";
export const sweep = internalMutation({ args: {}, handler: expire });
export const prune = internalMutation({
  args: {},
  handler: async (c) => {
    for (const k of await c.db
      .query("keys")
      .withIndex("by_creation_time", (q) =>
        q.lt("_creationTime", Date.now() - 86400000),
      )
      .take(1000))
      await c.db.delete(k._id);
    for (const table of ["sessions", "attempts"] as const)
      for (const row of await c.db
        .query(table)
        .withIndex("until", (q) => q.lt("until", Date.now()))
        .take(1000))
        await c.db.delete(row._id);
  },
});
