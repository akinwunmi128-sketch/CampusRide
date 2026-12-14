import { generateKeyPairSync, createPrivateKey } from "node:crypto";
import { appendFileSync } from "node:fs";
const sim = process.argv.includes("--simulation");
const url = process.env.NEXT_PUBLIC_CONVEX_URL;
const key = sim
  ? process.env.CONVEX_SELF_HOSTED_ADMIN_KEY
  : process.env.CONVEX_DEPLOY_KEY;
if (
  !(sim
    ? url === "http://127.0.0.1:3230"
    : key?.startsWith("dev:") &&
      url === "https://" + key.split("|")[0].slice(4) + ".convex.cloud") ||
  !key ||
  !process.env.RIDE_SECRET
)
  throw Error("Check development configuration");
const file = sim ? ".env.sim" : ".env.local";
const privateKey =
  process.env.RIDE_SIGNING_KEY ||
  generateKeyPairSync("rsa", { modulusLength: 3072 })
    .privateKey.export({ type: "pkcs8", format: "der" })
    .toString("base64");
const { kty, n, e } = createPrivateKey({
  key: Buffer.from(privateKey, "base64"),
  format: "der",
  type: "pkcs8",
}).export({ format: "jwk" });
const value =
  "data:text/plain;charset=utf-8;base64," +
  Buffer.from(
    JSON.stringify({
      keys: [{ kty, n, e, alg: "RS256", kid: "ride", use: "sig" }],
    }),
  ).toString("base64");
if (!process.env.RIDE_SIGNING_KEY)
  appendFileSync(file, "\nRIDE_SIGNING_KEY=" + privateKey + "\n", {
    mode: 0o600,
  });
const changes = [{ name: "RIDE_JWKS", value }];
if (sim) changes.push({ name: "RIDE_SECRET", value: process.env.RIDE_SECRET });
const r = await fetch(url + "/api/update_environment_variables", {
  method: "POST",
  headers: {
    Authorization: "Convex " + key,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ changes }),
});
if (!r.ok) throw Error("Configuration failed " + r.status);
