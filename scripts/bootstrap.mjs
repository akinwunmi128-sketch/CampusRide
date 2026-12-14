import { passwordHash } from "../lib/auth/crypto.ts";
import { execFileSync } from "node:child_process";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email?.includes("@") || !password || password.length < 12)
  throw Error("Provide ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)");
const hash = await passwordHash(email, password);
execFileSync(
  "node_modules/.bin/convex",
  ["run", "write:bootstrap", JSON.stringify({ email, hash })],
  { stdio: "inherit" },
);
