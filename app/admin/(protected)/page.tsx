"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  ListOrdered,
  MapPin,
  ShieldCheck,
  SteeringWheel,
  Users,
} from "@/components/icons";
import { StatusBadge } from "@/components/status-bits";
import {
  useAdminOverview,
  useAdminRequests,
} from "@/hooks/use-api";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { emptySummaries, POINT_BY_ID, REQUEST_WINDOW_MINUTES } from "@/lib/constants";
import { formatRelative, formatTime, plural } from "@/lib/format";

function AdminSkeleton() {
  return (
    <div className="admin-skeleton">
      <div className="stat-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <span key={index} className="skeleton skeleton--block" />
        ))}
      </div>
      <span className="skeleton skeleton--block skeleton--tall" />
    </div>
  );
}

export default function AdminOverviewPage() {
  const overview = useAdminOverview();
  const waiting = useAdminRequests({ status: "waiting" });
  const hydrated = useHydrated();
  const now = useNow(3000);

  if (!hydrated || !now) {
    return <AdminSkeleton />;
  }

  if (overview.error) {
    return (
      <div className="empty-card">
        <span className="empty-card__icon">
          <AlertTriangle size={28} />
        </span>
        <span className="eyebrow">Connection problem</span>
        <h1>The overview is not available.</h1>
        <p>{overview.error.message}</p>
        <button type="button" className="btn btn--navy" onClick={overview.refresh}>
          Try again
        </button>
      </div>
    );
  }

  const { stats, liveAssignments, recentActivity } = overview.data;
  const summaries =
    overview.data.summaries.length > 0
      ? overview.data.summaries
      : emptySummaries();
  const active = waiting.data.items.slice(0, 6);

  return (
    <div className="admin-overview">
      <div className="admin-section-head">
        <div>
          <p>
            Live view of the campus queue. Counts refresh automatically and every
            admin action is logged.
          </p>
        </div>
        <span className="admin-count-pill">
          <Activity size={15} /> {overview.loading ? "Refreshing…" : "Up to date"}
        </span>
      </div>

      <div className="stat-grid">
        <article className="stat-tile">
          <span className="stat-tile__icon stat-tile__icon--orange">
            <Users size={18} />
          </span>
          <span className="stat-tile__label">Waiting now</span>
          <strong>{stats.waiting}</strong>
          <span className="stat-tile__hint">Unassigned, unexpired requests</span>
        </article>
        <article className="stat-tile">
          <span className="stat-tile__icon stat-tile__icon--navy">
            <ShieldCheck size={18} />
          </span>
          <span className="stat-tile__label">Reserved</span>
          <strong>{stats.reserved}</strong>
          <span className="stat-tile__hint">Held by active assignments</span>
        </article>
        <article className="stat-tile">
          <span className="stat-tile__icon stat-tile__icon--green">
            <SteeringWheel size={18} />
          </span>
          <span className="stat-tile__label">On the way</span>
          <strong>{stats.enRoute}</strong>
          <span className="stat-tile__hint">Drivers heading to a pickup point</span>
        </article>
        <article className="stat-tile">
          <span className="stat-tile__icon stat-tile__icon--green">
            <Check size={18} />
          </span>
          <span className="stat-tile__label">Pickups today</span>
          <strong>{stats.pickupsToday}</strong>
          <span className="stat-tile__hint">Confirmed by drivers</span>
        </article>
        <article className="stat-tile">
          <span className="stat-tile__icon stat-tile__icon--amber">
            <Clock size={18} />
          </span>
          <span className="stat-tile__label">Expired today</span>
          <strong>{stats.expiredToday}</strong>
          <span className="stat-tile__hint">Not served within {REQUEST_WINDOW_MINUTES} minutes</span>
        </article>
        <article className="stat-tile">
          <span className="stat-tile__icon stat-tile__icon--navy">
            <Users size={18} />
          </span>
          <span className="stat-tile__label">Active drivers</span>
          <strong>{stats.activeDrivers}</strong>
          <span className="stat-tile__hint">Accounts able to sign in</span>
        </article>
      </div>

      <div className="admin-split">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <div>
              <span className="admin-panel__kicker">Live queue</span>
              <h2>Requests by point</h2>
            </div>
            <Link href="/admin/requests" className="admin-panel__link">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          <div className="point-summary-grid">
            {summaries.map((summary) => {
              const point = POINT_BY_ID[summary.pointId];
              return (
                <div key={summary.pointId} className="point-summary">
                  <span className="point-summary__name">
                    <MapPin size={14} /> {point.shortName}
                  </span>
                  <strong>{summary.available}</strong>
                  <span>waiting</span>
                  <div className="point-summary__meta">
                    <span>{summary.reserved} reserved</span>
                    <span>{summary.enRouteDrivers} on the way</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Point</th>
                  <th>Status</th>
                  <th>Age</th>
                  <th>Expires</th>
                </tr>
              </thead>
              <tbody>
                {active.map((request) => (
                  <tr key={request.id}>
                    <td className="mono">{request.id.slice(-8).toUpperCase()}</td>
                    <td>{POINT_BY_ID[request.pointId].shortName}</td>
                    <td>
                      <span className="badge badge--orange">Waiting</span>
                    </td>
                    <td>{formatRelative(request.createdAt, now)}</td>
                    <td>{formatTime(request.expiresAt)}</td>
                  </tr>
                ))}
                {active.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="table-empty">
                      {waiting.error
                        ? waiting.error.message
                        : "No active requests right now."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="admin-side">
          <section className="admin-panel">
            <div className="admin-panel__head">
              <div>
                <span className="admin-panel__kicker">Assignments</span>
                <h2>Live trips</h2>
              </div>
              <Link href="/admin/assignments" className="admin-panel__link">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="live-trip-list">
              {liveAssignments.map((assignment) => (
                <div key={assignment.id} className="live-trip">
                  <span className="live-trip__icon">
                    <ListOrdered size={17} />
                  </span>
                  <div>
                    <strong>{assignment.driverName}</strong>
                    <span>
                      {POINT_BY_ID[assignment.pointId].shortName} ·{" "}
                      {plural(assignment.reservedCount, "passenger")}
                    </span>
                  </div>
                  <StatusBadge
                    tone={assignment.status === "en_route" ? "success" : "info"}
                  >
                    {assignment.status === "en_route" ? "On the way" : "Reserved"}
                  </StatusBadge>
                </div>
              ))}
              {liveAssignments.length === 0 ? (
                <p className="admin-empty">No live assignments.</p>
              ) : null}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel__head">
              <div>
                <span className="admin-panel__kicker">Recent activity</span>
                <h2>What happened</h2>
              </div>
              <Link href="/admin/activity" className="admin-panel__link">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="activity-list">
              {recentActivity.slice(0, 5).map((event) => (
                <div key={event.id} className="activity-item">
                  <span
                    className={`activity-item__dot activity-item__dot--${event.actor}`}
                    aria-hidden="true"
                  />
                  <div>
                    <span>{event.message}</span>
                    <small>{formatRelative(event.at, now)}</small>
                  </div>
                </div>
              ))}
              {recentActivity.length === 0 ? (
                <p className="admin-empty">No activity yet.</p>
              ) : null}
            </div>
          </section>

          <section className="admin-panel admin-panel--note">
            <span className="admin-panel__kicker">Pilot reminder</span>
            <p>
              During testing, Builder Circle developers act as administrators.
              Use driver management to create accounts before the first session.
            </p>
            <Link href="/admin/drivers" className="side-link">
              <Users size={15} /> Manage drivers
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
