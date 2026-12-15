"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  SteeringWheel,
  Tricycle,
} from "@/components/icons";
import { driverLogin } from "@/lib/api/driver";
import {
  isLiveBackendConfigured,
  toApiError,
} from "@/lib/api/client";
import { writeSessionHint } from "@/lib/auth/session";

export default function DriverLoginPage() {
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
      const result = await driverLogin({ email, password });
      writeSessionHint({
        role: "driver",
        name: result.driver.name,
        email: result.driver.email,
      });
      router.replace("/driver");
    } catch (caught) {
      setError(toApiError(caught).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="auth-brand__top">
          <Logo variant="light" />
          <Link href="/" className="auth-brand__back">
            Back to student site
          </Link>
        </div>

        <div className="auth-brand__copy">
          <span className="eyebrow eyebrow--orange">Driver access</span>
          <h1>Know where the next four are waiting.</h1>
          <p>
            Live demand across Uphill, Downhill and Agric. Accept a trip, reserve
            four passengers, and get moving.
          </p>
          <ul className="auth-brand__list">
            <li>
              <span>
                <SteeringWheel size={16} />
              </span>
              One active assignment at a time.
            </li>
            <li>
              <span>
                <ShieldCheck size={16} />
              </span>
              Four passengers are reserved when you accept.
            </li>
            <li>
              <span>
                <Tricycle size={16} />
              </span>
              Cancel any time and release them back to the queue.
            </li>
          </ul>
        </div>

        <div className="auth-brand__foot">
          <span className="live-pill">
            <span className="live-pill__dot" aria-hidden="true" /> Live network
          </span>
          <span>LASU Epe Campus</span>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">Welcome back</span>
          <h2>Driver sign in</h2>
          <p className="auth-card__lead">
            Use the account created for you by the pilot administrator.
          </p>

          {!isLiveBackendConfigured() ? (
            <p className="inline-note">
              Preview mode: driver sign-in stays disabled until the Convex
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
                  placeholder="your.name@example.com"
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
              {pending ? "Signing in…" : "Sign in to dashboard"}
              {!pending ? <ArrowRight size={18} /> : null}
            </button>
          </form>

          <p className="auth-card__help">
            Account problems? Contact the pilot administrator (Daniel Akinwunmi / Daniel Aledare).
          </p>
        </div>

        <p className="auth-legal">
          <ShieldCheck size={14} /> Driver access is protected. Sessions expire
          after inactivity.
        </p>
      </section>
    </main>
  );
}
