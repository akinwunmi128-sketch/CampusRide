"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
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
  useAdminUserAnalytics,
} from "@/hooks/use-api";
import { isLiveBackendConfigured } from "@/lib/api/client";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { emptySummaries, POINT_BY_ID, REQUEST_WINDOW_MINUTES } from "@/lib/constants";
import { formatDayLabel, formatPercent } from "@/lib/analytics";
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

type RangeDays = 7 | 14 | 30;

function AnalyticsSection() {
  const [range, setRange] = useState<RangeDays>(14);
  const analytics = useAdminUserAnalytics(range);
  const [hovered, setHovered] = useState<number | null>(null);

  const { data } = analytics;
  const days = data.days;
  const maxValue = useMemo(() => {
    let max = 0;
    for (const day of days) {
      max = Math.max(max, day.activeUsers, day.rideRequests);
    }
    return Math.max(1, max);
  }, [days]);

  const chart = useMemo(() => {
    const width = 920;
    const height = 280;
    const pad = { top: 18, right: 18, bottom: 34, left: 36 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const groupW = days.length > 0 ? innerW / days.length : innerW;
    const barW = Math.min(18, Math.max(4, groupW * 0.22));
    const gap = Math.min(6, barW * 0.35);
    const y = (value: number) => pad.top + innerH - (value / maxValue) * innerH;
    const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const value = Math.round(maxValue * t);
      return { value, y: y(value) };
    });
    return { width, height, pad, innerW, innerH, groupW, barW, gap, y, grid };
  }, [days, maxValue]);

  return (
    <section className="admin-panel analytics-panel" aria-labelledby="analytics-title">
      <div className="admin-panel__head analytics-head">
        <div>
          <span className="admin-panel__kicker">Daily user statistics & analytics</span>
          <h2 id="analytics-title">Campus usage over time</h2>
          <p className="analytics-sub">
            Daily active users and ride requests across the LASU Epe pilot.
          </p>
        </div>
        <div className="analytics-controls">
          <span className="admin-count-pill">
            <Calendar size={14} /> {range}D view
          </span>
          <div className="range-switch" role="group" aria-label="Select range">
            {([7, 14, 30] as RangeDays[]).map((value) => (
              <button
                key={value}
                type="button"
                className={`range-switch__btn ${range === value ? "is-active" : ""}`}
                onClick={() => setRange(value)}
                aria-pressed={range === value}
              >
                {value}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {analytics.error ? (
        <div className="inline-alert" role="alert" style={{ marginBottom: 16 }}>
          {analytics.error.message}
          <button type="button" className="table-action" onClick={analytics.refresh}>
            Retry
          </button>
        </div>
      ) : null}

      <div className="analytics-kpis">
        <article className="stat-tile stat-tile--compact">
          <span className="stat-tile__icon stat-tile__icon--orange">
            <Users size={17} />
          </span>
          <span className="stat-tile__label">Today&apos;s users</span>
          <strong>{analytics.loading && days.length === 0 ? "—" : data.todayUsers}</strong>
          <span className="stat-tile__hint">Active users today</span>
        </article>
        <article className="stat-tile stat-tile--compact">
          <span className="stat-tile__icon stat-tile__icon--navy">
            <Activity size={17} />
          </span>
          <span className="stat-tile__label">7-day daily avg</span>
          <strong>
            {analytics.loading && days.length === 0 ? "—" : data.sevenDayAverage.toFixed(1)}
          </strong>
          <span className="stat-tile__hint">Average active users (7 days)</span>
        </article>
        <article className="stat-tile stat-tile--compact">
          <span className="stat-tile__icon stat-tile__icon--green">
            <Check size={17} />
          </span>
          <span className="stat-tile__label">Peak day</span>
          <strong>
            {analytics.loading && days.length === 0
              ? "—"
              : data.peakDay
                ? data.peakDay.activeUsers
                : "—"}
          </strong>
          <span className="stat-tile__hint">
            {data.peakDay ? formatDayLabel(data.peakDay.date) : "No data yet"}
          </span>
        </article>
        <article className="stat-tile stat-tile--compact">
          <span className="stat-tile__icon stat-tile__icon--amber">
            <Clock size={17} />
          </span>
          <span className="stat-tile__label">Day-over-day change</span>
          <strong
            className={
              data.dayOverDayChangePct > 0
                ? "stat-positive"
                : data.dayOverDayChangePct < 0
                  ? "stat-negative"
                  : undefined
            }
          >
            {analytics.loading && days.length === 0 ? "—" : formatPercent(data.dayOverDayChangePct)}
          </strong>
          <span className="stat-tile__hint">Vs previous day</span>
        </article>
      </div>

      <div className="analytics-chart-wrap">
        <div className="analytics-legend">
          <span className="legend-item"><i className="legend-swatch legend-swatch--navy" /> Active users</span>
          <span className="legend-item"><i className="legend-swatch legend-swatch--orange" /> Ride requests</span>
        </div>

        {analytics.loading && days.length === 0 ? (
          <div className="analytics-skeleton" aria-hidden="true">
            <span className="skeleton skeleton--block skeleton--chart" />
          </div>
        ) : days.length === 0 ? (
          <div className="analytics-empty">
            <p className="admin-empty">No daily usage data yet. Stats will appear once the live service records activity.</p>
          </div>
        ) : (
          <div className="analytics-chart" onMouseLeave={() => setHovered(null)}>
            <svg
              className="analytics-svg"
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              role="img"
              aria-label={`Daily active users and ride requests for the last ${range} days`}
              preserveAspectRatio="none"
            >
              {chart.grid.map((line) => (
                <g key={line.value}>
                  <line
                    x1={chart.pad.left}
                    x2={chart.width - chart.pad.right}
                    y1={line.y}
                    y2={line.y}
                    className="chart-grid-line"
                  />
                  <text x={chart.pad.left - 8} y={line.y + 4} className="chart-axis-label" textAnchor="end">
                    {line.value}
                  </text>
                </g>
              ))}

              {days.map((day, index) => {
                const groupX = chart.pad.left + index * chart.groupW;
                const centerX = groupX + chart.groupW / 2;
                const usersH = (day.activeUsers / maxValue) * chart.innerH;
                const requestsH = (day.rideRequests / maxValue) * chart.innerH;
                const usersX = centerX - chart.barW - chart.gap / 2;
                const requestsX = centerX + chart.gap / 2;
                const usersY = chart.pad.top + chart.innerH - usersH;
                const requestsY = chart.pad.top + chart.innerH - requestsH;
                const isHovered = hovered === index;
                const showLabel = days.length <= 14 || index % Math.ceil(days.length / 10) === 0 || index === days.length - 1;

                return (
                  <g
                    key={day.date}
                    className={`chart-group ${isHovered ? "is-hovered" : ""}`}
                    onMouseEnter={() => setHovered(index)}
                    onFocus={() => setHovered(index)}
                    onBlur={() => setHovered(null)}
                    tabIndex={0}
                    role="listitem"
                    aria-label={`${formatDayLabel(day.date)}: ${day.activeUsers} active users, ${day.rideRequests} ride requests, ${day.completedTrips} completed trips`}
                  >
                    <rect
                      x={groupX}
                      y={chart.pad.top}
                      width={chart.groupW}
                      height={chart.innerH}
                      fill="transparent"
                    />
                    <rect
                      x={usersX}
                      y={usersY}
                      width={chart.barW}
                      height={Math.max(0, usersH)}
                      rx="3"
                      className="chart-bar chart-bar--navy"
                    />
                    <rect
                      x={requestsX}
                      y={requestsY}
                      width={chart.barW}
                      height={Math.max(0, requestsH)}
                      rx="3"
                      className="chart-bar chart-bar--orange"
                    />
                    {showLabel ? (
                      <text x={centerX} y={chart.height - 8} className="chart-date-label" textAnchor="middle">
                        {formatDayLabel(day.date)}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>

            {hovered !== null && days[hovered] ? (
              <div
                className="chart-tooltip"
                style={{
                  left: `${((hovered + 0.5) / days.length) * 100}%`,
                }}
                role="status"
                aria-live="polite"
              >
                <strong>{formatDayLabel(days[hovered].date)}</strong>
                <span><i className="legend-swatch legend-swatch--navy" /> Active users: {days[hovered].activeUsers}</span>
                <span><i className="legend-swatch legend-swatch--orange" /> Ride requests: {days[hovered].rideRequests}</span>
                <span className="chart-tooltip__muted">Completed trips: {days[hovered].completedTrips}</span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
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
          <Activity size={15} /> {overview.loading ? "Refreshing..." : "Up to date"}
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

      {isLiveBackendConfigured() ? (
        <p className="analytics-sub">Daily user analytics are unavailable.</p>
      ) : (
        <AnalyticsSection />
      )}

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
              This pilot is developed by Daniel Akinwunmi (Frontend) and Daniel Aledare (Backend). Use driver management to create accounts before the first session.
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
