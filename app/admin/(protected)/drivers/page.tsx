"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { toast } from "@/hooks/use-toast";
import { useAdminDrivers } from "@/hooks/use-api";
import { useHydrated, useNow } from "@/hooks/use-clock";
import {
  createDriver,
  resetDriverPassword,
  setDriverActive,
} from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";
import { formatDateTime, formatRelative, initials } from "@/lib/format";
import {
  Check,
  Lock,
  Mail,
  Phone,
  Plus,
  Refresh,
  User,
  Users,
} from "@/components/icons";

export default function AdminDriversPage() {
  const drivers = useAdminDrivers({});
  const hydrated = useHydrated();
  const now = useNow(10000);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  if (!hydrated || !now) {
    return (
      <div className="admin-skeleton">
        <span className="skeleton skeleton--block skeleton--tall" />
      </div>
    );
  }

  const rows = drivers.data.items;
  const targetDriver = rows.find((driver) => driver.id === target) ?? null;
  const activeCount = rows.filter((driver) => driver.active).length;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (form.name.trim().length < 2) {
      setError("Enter the driver's full name.");
      return;
    }
    if (!form.email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (form.password.length < 6) {
      setError("The password must be at least 6 characters.");
      return;
    }

    setPending(true);
    try {
      const driver = await createDriver({
        input: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          temporaryPassword: form.password,
        },
      });
      toast(`${driver.name} can now sign in with the new password.`, "success");
      setForm({ name: "", email: "", phone: "", password: "" });
      drivers.refresh();
    } catch (caught) {
      setError(toApiError(caught).message);
    } finally {
      setPending(false);
    }
  }

  async function toggle(id: string, active: boolean) {
    setPendingId(id);
    try {
      await setDriverActive(id, !active);
      toast("Driver access updated.", "success");
      drivers.refresh();
    } catch (caught) {
      toast(toApiError(caught).message, "error");
    } finally {
      setPendingId(null);
    }
  }

  async function resetPassword() {
    if (!target) return;
    setPendingId(target);
    try {
      const response = await resetDriverPassword(target);
      setTempPassword(response.temporaryPassword);
    } catch (caught) {
      toast(toApiError(caught).message, "error");
      setTarget(null);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="driver-admin-grid">
      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <span className="admin-panel__kicker">Driver accounts</span>
            <h2>
              {rows.length} drivers · {activeCount} active
            </h2>
          </div>
          <span className="admin-count-pill">
            <Users size={14} /> Access control
          </span>
        </div>

        <div>
          {rows.map((driver) => (
            <div key={driver.id} className="driver-row">
              <span className="driver-row__avatar">{initials(driver.name)}</span>
              <div className="driver-row__main">
                <strong>{driver.name}</strong>
                <span>{driver.email}</span>
              </div>
              {driver.onTrip ? (
                <span className="status-badge status-badge--info">
                  <span className="status-badge__dot" aria-hidden="true" />
                  On a trip
                </span>
              ) : null}
              <span
                className="status-badge status-badge--live"
                style={{ visibility: driver.active ? "visible" : "hidden" }}
              >
                <span className="status-badge__dot" aria-hidden="true" />
                Active
              </span>
              <div className="driver-row__meta">
                <span>{driver.phone}</span>
                <span>
                  {driver.lastLoginAt
                    ? `Last in ${formatRelative(driver.lastLoginAt, now)}`
                    : "Never signed in"}
                </span>
              </div>
              <div className="driver-row__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setTarget(driver.id);
                    setTempPassword(null);
                  }}
                  disabled={pendingId === driver.id}
                >
                  <Lock size={14} />
                  Reset
                </button>
                <button
                  type="button"
                  className={`btn btn--sm ${
                    driver.active ? "btn--ghost btn--danger-text" : "btn--navy"
                  }`}
                  onClick={() => toggle(driver.id, driver.active)}
                  disabled={pendingId === driver.id}
                >
                  {driver.active ? "Deactivate" : "Reactivate"}
                </button>
              </div>
            </div>
          ))}
          {rows.length === 0 ? (
            <p className="admin-empty">
              {drivers.error
                ? drivers.error.message
                : drivers.loading
                  ? "Loading drivers…"
                  : "No drivers yet. Create the first account."}
            </p>
          ) : null}
        </div>
      </section>

      <aside className="admin-side">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <span className="admin-panel__kicker">Create access</span>
              <h2>New driver</h2>
            </div>
            <span
              className="stat-tile__icon stat-tile__icon--orange"
              style={{ margin: 0 }}
            >
              <Plus size={17} />
            </span>
          </div>

          <form className="panel-form" onSubmit={submit}>
            <label className="field">
              <span>Full name</span>
              <div className="field__control">
                <User size={16} />
                <input
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="e.g. Amaka Okafor"
                />
              </div>
            </label>

            <label className="field">
              <span>Email address</span>
              <div className="field__control">
                <Mail size={16} />
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="driver.name@example.com"
                />
              </div>
            </label>

            <label className="field">
              <span>Phone number</span>
              <div className="field__control">
                <Phone size={16} />
                <input
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                  placeholder="+234 800 000 0000"
                />
              </div>
            </label>

            <label className="field">
              <span>Temporary password</span>
              <div className="field__control">
                <Lock size={16} />
                <input
                  type="text"
                  value={form.password}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                  placeholder="At least 6 characters"
                />
              </div>
            </label>

            {error ? (
              <p className="inline-alert" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn btn--navy btn--full" disabled={pending}>
              {pending ? <span className="btn__spinner" aria-hidden="true" /> : null}
              {pending ? "Creating…" : "Create driver account"}
            </button>
          </form>
        </section>

        <section className="admin-panel admin-panel--note">
          <span className="admin-panel__kicker">Pilot process</span>
          <p>
            Create an account before the driver&apos;s first shift. Deactivating a
            driver immediately blocks sign-in and removes them from the login
            list. Password resets are logged.
          </p>
        </section>
      </aside>

      <Modal
        open={Boolean(targetDriver)}
        onClose={() => setTarget(null)}
        title={tempPassword ? "Temporary password created" : "Reset driver password?"}
        description={
          tempPassword
            ? "Share this password with the driver. They should change it after signing in."
            : "A new temporary password will replace the current one immediately."
        }
        footer={
          tempPassword ? (
            <button
              type="button"
              className="btn btn--navy"
              onClick={() => setTarget(null)}
            >
              <Check size={16} /> Done
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--navy"
                onClick={resetPassword}
                disabled={pendingId === target}
              >
                {pendingId === target ? (
                  <span className="btn__spinner" aria-hidden="true" />
                ) : (
                  <Refresh size={15} />
                )}
                {pendingId === target ? "Resetting…" : "Reset password"}
              </button>
            </>
          )
        }
      >
        <div className="confirm-pickup">
          <span className="confirm-pickup__icon">
            <Lock size={21} />
          </span>
          <div>
            <strong>{targetDriver?.name}</strong>
            <span>{targetDriver?.email}</span>
          </div>
        </div>
        {tempPassword ? (
          <div className="temp-password">
            New temporary password
            <strong>{tempPassword}</strong>
          </div>
        ) : targetDriver?.lastLoginAt ? (
          <p className="inline-note" style={{ marginTop: 14 }}>
            Last signed in {formatDateTime(targetDriver.lastLoginAt)}.
          </p>
        ) : null}
      </Modal>
    </div>
  );
}
