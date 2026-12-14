import { isLiveBackendConfigured } from "@/lib/api/client";
import type { SessionRole } from "@/types/api";

/**
 * Cookie-based route protection shell — PRD 16.
 *
 * The authoritative session is an httpOnly cookie named `campusride.session`,
 * checked by `proxy.ts` (the Next.js 16 replacement for `middleware.ts`) and
 * re-checked by the backend on every query/mutation.
 *
 * `campusride.session.hint` is a separate, deliberately readable cookie that
 * holds only a display name and role. JavaScript uses it to render the driver
 * or admin shell without a flash. It is never trusted for authorization.
 */

export const SESSION_COOKIE = "campusride.session";
export const SESSION_HINT_COOKIE = "campusride.session.hint";

export interface SessionHint {
  role: Extract<SessionRole, "driver" | "admin">;
  name: string;
  email?: string;
}

/**
 * Route protection stays off until a Convex deployment exists. That keeps every
 * screen reviewable in the standalone preview; enable it by setting
 * NEXT_PUBLIC_CONVEX_URL (see FRONTEND_HANDOFF_PRD.md §6).
 */
export function isRouteProtectionEnabled(): boolean {
  return isLiveBackendConfigured();
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!match) return null;

  try {
    return decodeURIComponent(match.slice(prefix.length));
  } catch {
    return null;
  }
}

export function readSessionHint(): SessionHint | null {
  const raw = readCookie(SESSION_HINT_COOKIE);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<SessionHint>;
    if (
      (parsed.role === "driver" || parsed.role === "admin") &&
      typeof parsed.name === "string" &&
      parsed.name.trim().length > 0
    ) {
      return {
        role: parsed.role,
        name: parsed.name,
        email: typeof parsed.email === "string" ? parsed.email : undefined,
      };
    }
  } catch {
    // fall through
  }

  return null;
}

/**
 * Called by the future login mutation after the server has set the httpOnly
 * session cookie. Expires with the browser session.
 */
export function writeSessionHint(hint: SessionHint): void {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_HINT_COOKIE}=${encodeURIComponent(
    JSON.stringify(hint),
  )}; path=/; SameSite=Lax`;
}

export function clearSessionHint(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_HINT_COOKIE}=; path=/; Max-Age=0; SameSite=Lax`;
}

/** Login target for the current section, used by `proxy.ts` and guards. */
export function loginPathFor(pathname: string): string {
  if (pathname.startsWith("/driver")) return "/driver/login";
  return "/admin/login";
}
