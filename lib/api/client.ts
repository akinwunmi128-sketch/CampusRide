import { DEVICE_COOLDOWN_MINUTES } from "@/lib/request-window";
import type { ApiError, ApiErrorCode } from "@/types/api";

/**
 * Typed error thrown by every adapter. Mirrors the `ApiError` shape so callers
 * can catch once and read `code`, `retryAt` and `requestId`.
 */
export class ApiRequestError extends Error implements ApiError {
  code: ApiErrorCode;
  retryAt?: string;
  requestId?: string;

  constructor(
    code: ApiErrorCode,
    message: string,
    meta: { retryAt?: string; requestId?: string } = {},
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.retryAt = meta.retryAt;
    this.requestId = meta.requestId;
  }
}

const DEFAULT_MESSAGES: Record<ApiErrorCode, string> = {
  DEVICE_COOLDOWN: `You can request again once the ${DEVICE_COOLDOWN_MINUTES}-minute window ends.`,
  ACTIVE_REQUEST_EXISTS: "You already have an active request on this device.",
  RATE_LIMITED: "Too many attempts. Wait a moment and try again.",
  ASSIGNMENT_CONFLICT: "You already have an active assignment.",
  NO_ELIGIBLE_PASSENGERS:
    "That pickup point no longer has four waiting passengers.",
  ASSIGNMENT_STATE_INVALID:
    "This assignment changed while you were looking at it. Refresh and try again.",
  ASSIGNMENT_NOT_FOUND: "This assignment no longer exists.",
  UNAUTHORIZED: "Sign in to continue.",
  FORBIDDEN: "You do not have access to this action.",
  VALIDATION: "Check the details and try again.",
  NETWORK: "We could not reach the live service. Check your connection.",
  SERVER: "The live service returned an error. Try again shortly.",
  UNKNOWN: "Something went wrong. Try again.",
  INVALID_CREDENTIALS: "Email or password is incorrect.",
  DRIVER_INACTIVE:
    "This driver account is inactive. Contact the administrator.",
  NOT_CONFIGURED:
    "The live service is not connected yet. Finish the Convex handoff and set NEXT_PUBLIC_CONVEX_URL.",
};

export function copyForCode(code: ApiErrorCode, fallback?: string): string {
  return fallback || DEFAULT_MESSAGES[code];
}

/** True once a Convex deployment URL is present at build time. */
export function isLiveBackendConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  return typeof url === "string" && url.trim().length > 0;
}

/**
 * All mutations must carry a client-generated idempotency key (PRD 12.3).
 * `crypto.randomUUID()` is available in every browser this pilot supports.
 */
export function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  throw new ApiRequestError(
    "SERVER",
    "Secure random generation is unavailable in this browser.",
  );
}

export function notConfiguredError(): ApiRequestError {
  return new ApiRequestError("NOT_CONFIGURED", DEFAULT_MESSAGES.NOT_CONFIGURED);
}

/** Normalize anything thrown by an adapter into the public `ApiError` shape. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiRequestError) {
    return {
      code: error.code,
      message: error.message,
      retryAt: error.retryAt,
      requestId: error.requestId,
    };
  }

  if (error instanceof Error) {
    return { code: "UNKNOWN", message: copyForCode("UNKNOWN") };
  }

  return { code: "UNKNOWN", message: copyForCode("UNKNOWN") };
}

/* -------------------------------------------------------------------------- */
/* Clock skew                                                                 */
/* -------------------------------------------------------------------------- */

let serverOffsetMs = 0;

/**
 * Every server response carries `serverTime`. Recording the offset keeps
 * countdowns correct even when the device clock is wrong (PRD 13.4 / 15.4).
 */
export function syncServerClock(serverTime?: string): void {
  if (!serverTime) return;
  const parsed = Date.parse(serverTime);
  if (Number.isNaN(parsed)) return;
  serverOffsetMs = parsed - Date.now();
}

export function serverNow(): number {
  return Date.now() + serverOffsetMs;
}

export function getServerClockOffset(): number {
  return serverOffsetMs;
}

export function resetServerClock(): void {
  serverOffsetMs = 0;
}

export async function callRide<T>(op: string, input: object = {}): Promise<T> {
  if (!isLiveBackendConfigured()) throw notConfiguredError();
  const response = await fetch("/api/ride", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CampusRide": "1" },
    body: JSON.stringify({ op, input }),
  }).catch(() => {
    throw new ApiRequestError("NETWORK", copyForCode("NETWORK"));
  });
  if (!response.ok) throw new ApiRequestError("SERVER", copyForCode("SERVER"));
  const data = await response.json();
  if (data.error) {
    const { code } = data.error;
    if (code === "UNAUTHORIZED" && /^\/(admin|driver)/.test(location.pathname))
      location.replace(
        "/" + location.pathname.split("/")[1] + "/login?expired=1",
      );
    throw new ApiRequestError(
      code,
      copyForCode(
        code,
        data.error.message?.startsWith("Refresh")
          ? data.error.message
          : undefined,
      ),
      data.error,
    );
  }
  if (
    [
      "adminLogin",
      "driverLogin",
      "endAdminSession",
      "endDriverSession",
    ].includes(op)
  )
    window.dispatchEvent(new Event("ride-session"));
  syncServerClock(data.serverTime);
  return op === "getLocationSummaries" ? data.summaries : data;
}

let signing: Promise<string> | undefined;
export function identity() {
  signing ??= callRide<{ jwt: string }>("identity")
    .then((r) => r.jwt)
    .finally(() => {
      signing = undefined;
    });
  return signing;
}
