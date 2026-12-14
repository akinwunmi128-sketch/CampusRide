"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import {
  Activity,
  ArrowUpRight,
  ClipboardList,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  ShieldCheck,
  Users,
} from "@/components/icons";
import { LivePill } from "@/components/status-bits";
import { endAdminSession } from "@/lib/api/admin";
import {
  clearSessionHint,
  readSessionHint,
} from "@/lib/auth/session";
import type { SessionHint } from "@/lib/auth/session";
import { formatDate, initials, classNames } from "@/lib/format";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/requests", label: "Requests", icon: ClipboardList },
  { href: "/admin/assignments", label: "Assignments", icon: ListOrdered },
  { href: "/admin/drivers", label: "Drivers", icon: Users },
  { href: "/admin/activity", label: "Activity", icon: Activity },
];

const TITLES: Record<string, { title: string; eyebrow: string }> = {
  "/admin": { title: "Operations overview", eyebrow: "Pilot control room" },
  "/admin/requests": { title: "Requests", eyebrow: "Live passenger queue" },
  "/admin/assignments": { title: "Assignments", eyebrow: "Reservations and pickups" },
  "/admin/drivers": { title: "Drivers", eyebrow: "Accounts and access" },
  "/admin/activity": { title: "Activity log", eyebrow: "Everything that happened" },
};

/**
 * Admin shell. Route access is enforced by `proxy.ts` and by the backend; this
 * component only renders the chrome and the display-name hint.
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [hint, setHint] = useState<SessionHint | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = readSessionHint();
    if (session && session.role !== "admin") {
      router.replace("/admin/login");
      setReady(true);
      return;
    }
    setHint(session);
    setReady(true);
  }, [router]);

  async function signOut() {
    try {
      await endAdminSession();
    } catch {
      // Server session invalidation is the backend's responsibility.
    }
    clearSessionHint();
    router.replace("/admin/login");
  }

  if (!ready) {
    return (
      <div className="screen-loader">
        <span className="screen-loader__mark">
          <ShieldCheck size={24} />
        </span>
        <span>Opening the admin dashboard…</span>
      </div>
    );
  }

  const meta = TITLES[pathname] ?? TITLES["/admin"];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__top">
          <Logo variant="light" href="/admin" />
          <span className="admin-sidebar__env">
            <span aria-hidden="true" /> Pilot
          </span>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={classNames("admin-nav__item", active && "is-active")}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {active ? (
                  <span className="admin-nav__marker" aria-hidden="true" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar__note">
          <ShieldCheck size={17} />
          <div>
            <strong>Builder Circle pilot</strong>
            <span>Admin actions are logged.</span>
          </div>
        </div>

        <div className="admin-sidebar__user">
          <span className="admin-user__avatar">
            {hint ? initials(hint.name) : <ShieldCheck size={16} />}
          </span>
          <span className="admin-user__text">
            <strong>{hint?.name ?? "Administrator"}</strong>
            <small>{hint ? "Administrator" : "Preview mode"}</small>
          </span>
          <button
            type="button"
            className="icon-button icon-button--dark"
            onClick={signOut}
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar__eyebrow">{meta.eyebrow}</span>
            <h1>{meta.title}</h1>
          </div>
          <div className="admin-topbar__right">
            <LivePill />
            <span className="admin-topbar__date">{formatDate(new Date())}</span>
            <Link href="/" className="admin-topbar__link">
              Student site <ArrowUpRight size={14} />
            </Link>
          </div>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}
