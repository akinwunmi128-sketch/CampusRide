import { NextRequest, NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { digest, passwordHash } from "@/lib/auth/crypto";
import { SESSION_COOKIE, SESSION_HINT_COOKIE } from "@/lib/auth/session";
import { randomBytes } from "node:crypto";

export async function POST(req: NextRequest) {
  const secret = process.env.RIDE_SECRET,
    url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const error = (code: string) => NextResponse.json({ error: { code } });
  if (!secret || !url) return error("NOT_CONFIGURED");
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("x-campusride") !== "1"
  )
    return error("FORBIDDEN");
  const client = new ConvexHttpClient(url);
  const options = {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax" as const,
    path: "/",
  };
  const deviceCookie = "campusride.device";
  const raw =
    req.cookies.get(deviceCookie)?.value || randomBytes(32).toString("hex");
  const device = digest("device", raw);
  const token = digest("session", req.cookies.get(SESSION_COOKIE)?.value ?? "");
  function clear(response: NextResponse) {
    response.cookies.delete(SESSION_COOKIE);
    response.cookies.delete(SESSION_HINT_COOKIE);
    return response;
  }
  try {
    const body = await req.text();
    if (body.length > 8192) return error("VALIDATION");
    const { op, input } = JSON.parse(body);
    if (typeof op !== "string" || !input || typeof input !== "object")
      return error("VALIDATION");
    const email =
      typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    if (op === "adminLogin" || op === "driverLogin") {
      if (!email.includes("@") || typeof input.password !== "string")
        return error("INVALID_CREDENTIALS");
      const session = randomBytes(32).toString("hex");
      const result = await client.mutation(api.write.login, {
        secret,
        email,
        role: op === "adminLogin" ? "admin" : "driver",
        token: digest("session", session),
        hash: await passwordHash(email, input.password),
      });
      if (result.error) return error(result.error);
      const response = NextResponse.json(result);
      response.cookies.set(SESSION_COOKIE, session, {
        ...options,
        maxAge: 28800,
      });
      return response;
    }
    if (op === "endAdminSession" || op === "endDriverSession")
      return clear(
        NextResponse.json(
          await client.mutation(api.write.logout, { secret, token }),
        ),
      );
    const auth = { secret, token, device, op };
    let result;
    if (op.startsWith("get")) {
      result = await client.query(api.read.snapshot, {
        ...auth,
        filters: input,
        now: Date.now(),
      });
    } else {
      const {
        idempotencyKey: key,
        temporaryPassword,
        hash: ignored,
        ...fields
      } = input;
      let password;
      if (op === "createDriver") {
        if (
          !email.includes("@") ||
          typeof temporaryPassword !== "string" ||
          temporaryPassword.length < 6
        )
          return error("VALIDATION");
        fields.email = email;
        fields.hash = await passwordHash(email, temporaryPassword);
      }
      if (op === "resetDriverPassword") {
        const address = await client.query(api.read.driverEmail, {
          secret,
          token,
          id: fields.driverId,
        });
        password = digest("reset", fields.driverId + ":" + key).slice(0, 20);
        fields.hash = await passwordHash(address, password);
      }
      result = await client.mutation(api.write.change, {
        ...auth,
        key,
        input: fields,
      });
      if (password) result = { ...result, temporaryPassword: password };
    }
    const response = NextResponse.json(result);
    if (
      (op === "getMeRequest" || op === "createRequest") &&
      !req.cookies.has(deviceCookie)
    )
      response.cookies.set(deviceCookie, raw, { ...options, maxAge: 31536000 });
    return response;
  } catch (e) {
    if (e instanceof ConvexError && e.data?.code) {
      const response = NextResponse.json({ error: e.data });
      return e.data.code === "UNAUTHORIZED" ? clear(response) : response;
    }
    return error(e instanceof SyntaxError ? "VALIDATION" : "SERVER");
  }
}
