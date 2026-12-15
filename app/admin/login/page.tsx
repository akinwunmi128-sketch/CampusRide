"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from "@/components/icons";
import { adminLogin } from "@/lib/api/admin";
import {
  isLiveBackendConfigured,
  toApiError,
} from "@/lib/api/client";
import { writeSessionHint } from "@/lib/auth/session";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if(new URLSearchParams(location.search).has("expired"))setError("Your session ended. Sign in again.")
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const result = await adminLogin({ email, password });
      writeSessionHint({
        role: "admin",
        name: result.admin.name,
        email: result.admin.email,
      });
      router.replace("/admin");
    } catch (caught) {
      setError(toApiError(caught).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page auth-page--admin">
      <section className="auth-brand auth-brand--admin">
        <div className="auth-brand__top">
          <Logo variant="light" />
          <Link href="/" className="auth-brand__back">
            Back to student site
          </Link>
        </div>

        <div className="auth-brand__copy">
          <span className="eyebrow eyebrow--orange">Daniel Akinwunmi & Daniel Aledare</span>
          <h1>Run the pilot with a clear view.</h1>
          <p>
            Monitor the live queue, reservations and driver activity. Manage
            driver access without leaving the dashboard.
          </p>
          <div className="admin-auth-stats">
            <div>
              <Users size={18} />
              <strong>Driver management</strong>
              <span>Create, deactivate and reset access.</span>
            </div>
            <div>
              <LayoutDashboard size={18} />
              <strong>Live operations</strong>
              <span>Requests, assignments and activity in one place.</span>
            </div>
          </div>
        </div>

        <div className="auth-brand__foot">
          <span className="live-pill">
            <span className="live-pill__dot" aria-hidden="true" /> Pilot
            environment
          </span>
          <span>
            Live operations appear once the Convex deployment is connected.
          </span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">Administrator access</span>
          <h2>Admin sign in</h2>
          <p className="auth-card__lead">
            Restricted to pilot administrators. Developed by Daniel Akinwunmi (Frontend) and Daniel Aledare (Backend).
          </p>

          {!isLiveBackendConfigured() ? (
            <p className="inline-note">
              Preview mode: admin sign-in stays disabled until the Convex
              deployment is connected.
            </p>
          ) : null}

          <form onSubmit={submit} className="auth-form">
            <label className="field">
              <span>Email address</span>
              <div className="field__control">
                <Mail size={17} />
                <input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  required
                />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="field__control">
                <Lock size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="field__toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error ? (
              <p className="inline-alert" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="btn btn--navy btn--lg btn--full"
              disabled={pending}
            >
              {pending ? (
                <span className="btn__spinner" aria-hidden="true" />
              ) : null}
              {pending ? "Signing in…" : "Open admin dashboard"}
              {!pending ? <ArrowRight size={18} /> : null}
            </button>
          </form>

          <p className="auth-card__help">
            <ShieldCheck size={14} /> Admin actions are logged with a timestamp.
          </p>
        </div>
      </section>
    </main>
  );
}
