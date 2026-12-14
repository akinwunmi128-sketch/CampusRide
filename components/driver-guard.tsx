"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { LogOut, SteeringWheel } from "@/components/icons";
import { LivePill } from "@/components/status-bits";
import { endDriverSession } from "@/lib/api/driver";
import {
  clearSessionHint,
  isRouteProtectionEnabled,
  readSessionHint,
} from "@/lib/auth/session";
import type { SessionHint } from "@/lib/auth/session";
import { initials } from "@/lib/format";

/**
 * UX shell around the driver dashboard. It does not decide access: `proxy.ts`
 * checks the httpOnly session cookie on the server, and Convex re-checks on
 * every call. The readable hint only supplies the display name.
 */
export function DriverGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [hint, setHint] = useState<SessionHint | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = readSessionHint();
    if (session && session.role !== "driver") {
      router.replace("/driver/login");
      setReady(true);
      return;
    }
    setHint(session);
    setReady(true);
  }, [router]);

  async function signOut() {
    try {
      await endDriverSession();
    } catch {
      // The server session is cleared by the backend; the hint is cosmetic.
    }
    clearSessionHint();
    router.replace("/driver/login");
  }

  if (!ready) {
    return (
      <div className="screen-loader">
        <span className="screen-loader__mark">
          <SteeringWheel size={24} />
        </span>
        <span>Opening the driver dashboard…</span>
      </div>
    );
  }

  return (
    <div className="driver-shell">
      <header className="driver-header">
        <div className="container driver-header__inner">
          <div className="driver-header__left">
            <Logo />
            <span className="driver-header__divider" aria-hidden="true" />
            <span className="driver-header__label">Driver dashboard</span>
          </div>
          <div className="driver-header__right">
            <LivePill />
            <Link href="/" className="driver-header__link">
              Student site
            </Link>
            {hint ? (
              <span className="driver-user">
                <span className="driver-user__avatar">{initials(hint.name)}</span>
                <span className="driver-user__text">
                  <strong>{hint.name}</strong>
                  <small>Driver</small>
                </span>
              </span>
            ) : (
              <span className="driver-user__text">
                <strong>Not signed in</strong>
                <small>
                  {isRouteProtectionEnabled()
                    ? "Session required"
                    : "Preview mode"}
                </small>
              </span>
            )}
            <button
              type="button"
              className="icon-button"
              onClick={signOut}
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <main className="container driver-main">{children}</main>
    </div>
  );
}
