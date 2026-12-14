import { createHmac, scrypt } from "node:crypto";
export function digest(scope: string, value: string) {
  return createHmac("sha256", process.env.RIDE_SECRET!)
    .update(scope + "\0" + value)
    .digest("hex");
}
export function passwordHash(email: string, password: string) {
  return new Promise<string>((resolve, reject) =>
    scrypt(
      password,
      digest("salt", email),
      32,
      { N: 32768, r: 8, p: 3, maxmem: 67108864 },
      (err, key) => (err ? reject(err) : resolve(key.toString("hex"))),
    ),
  );
}

import { sign, createPrivateKey } from "node:crypto";
export function issueToken(device: string, session: string) {
  const key = createPrivateKey({
    key: Buffer.from(process.env.RIDE_SIGNING_KEY!, "base64"),
    format: "der",
    type: "pkcs8",
  });
  const iat = Math.floor(Date.now() / 1000);
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const data =
    encode({ alg: "RS256", kid: "ride", typ: "JWT" }) +
    "." +
    encode({
      iss: process.env.NEXT_PUBLIC_CONVEX_URL,
      aud: "campusride",
      sub: device,
      session,
      iat,
      exp: iat + 180,
    });
  return (
    data +
    "." +
    sign("RSA-SHA256", Buffer.from(data), key).toString("base64url")
  );
}
