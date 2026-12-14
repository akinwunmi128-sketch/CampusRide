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
