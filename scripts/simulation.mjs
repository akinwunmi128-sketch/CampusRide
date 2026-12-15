// Local-only. The simulation bootstrap is deliberately outside convex/.
import { ConvexHttpClient } from "convex/browser";
import { randomBytes } from "node:crypto";
import { passwordHash } from "../lib/auth/crypto.ts";
import fs from "node:fs";
const url = process.env.NEXT_PUBLIC_CONVEX_URL;
if (
  url !== "http://127.0.0.1:3230" ||
  process.env.CONVEX_DEPLOY_KEY ||
  !process.env.CONVEX_SELF_HOSTED_ADMIN_KEY?.startsWith("ride-sim|")
)
  throw Error("Simulation requires the isolated ride-sim backend.");
const c = new ConvexHttpClient(url);
c.setAdminAuth(process.env.CONVEX_SELF_HOSTED_ADMIN_KEY);
const path = ".env.sim-login";
const email = "admin@simulation.test",
  password = randomBytes(24).toString("hex");
if (!fs.existsSync(path)) {
  fs.writeFileSync(
    path,
    "ADMIN_EMAIL=" + email + "\nADMIN_PASSWORD=" + password + "\n",
    { mode: 0o600, flag: "wx" },
  );
  await c.mutation("write:bootstrap", {
    email,
    hash: await passwordHash(email, password),
  });
}
console.log("Simulator admin ready");
