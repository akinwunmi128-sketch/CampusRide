"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  MapPin,
  Signal,
  Tricycle,
  Users,
} from "@/components/icons";
import { StudentHeader, AppFooterNote } from "@/components/app-header";
import { Countdown } from "@/components/countdown";
import { StatusBadge, RouteStrip } from "@/components/status-bits";
import { useLocationSummaries, useStudentMe } from "@/hooks/use-api";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { POINT_BY_ID, DEVICE_COOLDOWN_MINUTES, REQUEST_WINDOW_MINUTES } from "@/lib/constants";
import { formatDate, formatTime, classNames } from "@/lib/format";
import type {
  LocationSummary,
  MeResponse,
  PickupPointId,
} from "@/types/api";

function StatusSkeleton() {
  return (
    <div className="app-shell">
      <StudentHeader />
      <main className="container app-main">
        <div className="status-card status-card--skeleton">
          <span className="skeleton skeleton--short" />
          <span className="skeleton skeleton--title" />
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--block" />
        </div>
      </main>
    </div>
  );
}

type CooldownView = Extract<MeResponse, { state: "cooldown" }>;
type ActiveView = Extract<MeResponse, { state: "active" }>;

function cooldownHeadline(view: CooldownView) {
  if (view.lastRequest.status === "picked_up") {
    return {
      tone: "success" as const,
      badge: "Picked up",
      title: "You've been picked up.",
      body: "Hope the ride got you where you needed to go. Your request window will reset shortly.",
    };
  }

  if (view.lastRequest.status === "expired") {
    return {
      tone: "warning" as const,
      badge: "Request expired",
      title: "This request has expired.",
      body: `No driver picked it up within ${REQUEST_WINDOW_MINUTES} minutes. Check the timer before requesting again.`,
    };
  }

  return {
    tone: "neutral" as const,
    badge: "No active request",
    title: "No active request right now.",
    body: "Your last request is closed. You can join the queue again shortly.",
  };
}

function activeHeadline(view: ActiveView) {
  if (view.request.assignmentStatus === "en_route") {
    return {
      tone: "success" as const,
      badge: "Driver on the way",
      title: "Your driver is on the way.",
      body: "A driver is heading to your pickup point. Keep an eye out for a tricycle.",
    };
  }

  if (
    view.request.status === "reserved" ||
    view.request.assignmentStatus === "accepted"
  ) {
    return {
      tone: "info" as const,
      badge: "Driver assigned",
      title: "A driver is getting ready.",
      body: "Four passengers have been reserved at your pickup point. Your driver will mark themselves on the way.",
    };
  }

  return {
    tone: "waiting" as const,
    badge: "Waiting for a driver",
    title: "You're in the queue.",
    body: "Your request is live. Drivers can see the demand at your pickup point right now.",
  };
}

function activeStep(view: ActiveView): number {
  if (view.request.assignmentStatus === "en_route") return 2;
  if (
    view.request.status === "reserved" ||
    view.request.assignmentStatus === "accepted"
  ) {
    return 1;
  }
  return 0;
}

function summaryFor(
  summaries: LocationSummary[],
  pointId: PickupPointId,
): LocationSummary | null {
  return summaries.find((item) => item.pointId === pointId) ?? null;
}

export default function StatusPage() {
  const me = useStudentMe();
  const locations = useLocationSummaries();
  const hydrated = useHydrated();
  const now = useNow();

  if (!hydrated || !now) return <StatusSkeleton />;

  if (me.error) {
    return (
      <div className="app-shell">
        <StudentHeader />
        <main className="container app-main app-main--narrow">
          <div className="empty-card">
            <span className="empty-card__icon">
              <AlertTriangle size={28} />
            </span>
            <span className="eyebrow">Connection problem</span>
            <h1>We cannot reach the live queue.</h1>
            <p>{me.error.message}</p>
            <button
              type="button"
              className="btn btn--navy"
              onClick={me.refresh}
            >
              Try again
            </button>
            <span className="empty-card__note">
              Your request is unchanged on the server.
            </span>
          </div>
          <AppFooterNote />
        </main>
      </div>
    );
  }

  if (me.loading && me.data.state === "none") {
    return <StatusSkeleton />;
  }

  const view = me.data;

  if (view.state === "none") {
    return (
      <div className="app-shell">
        <StudentHeader />
        <main className="container app-main app-main--narrow">
          <div className="empty-card">
            <span className="empty-card__icon">
              <Tricycle size={28} />
            </span>
            <span className="eyebrow">Request status</span>
            <h1>No active request on this device.</h1>
            <p>
              Choose where you are waiting and we will add you to the live
              queue. No account is needed.
            </p>
            <Link href="/" className="btn btn--primary btn--lg">
              Request a ride
              <ArrowRight size={18} />
            </Link>
            <span className="empty-card__note">
              One request per device every {DEVICE_COOLDOWN_MINUTES} minutes.
            </span>
          </div>
          <AppFooterNote />
        </main>
      </div>
    );
  }

  const isActive = view.state === "active";
  const point = POINT_BY_ID[
    isActive ? view.request.pointId : view.lastRequest.pointId
  ];
  const headline = isActive ? activeHeadline(view) : cooldownHeadline(view);
  const step = isActive ? activeStep(view) : 0;
  const pickedUp =
    (!isActive && view.lastRequest.status === "picked_up") ||
    (isActive && view.request.assignmentStatus === "completed");

  const summary = isActive
    ? view.summary
    : summaryFor(locations.data, view.lastRequest.pointId);

  const retryAt = isActive ? view.request.retryAt : view.retryAt;
  const retryLeft = Math.max(0, new Date(retryAt).getTime() - now);
  const createdAt = isActive
    ? view.request.createdAt
    : view.lastRequest.createdAt;
  const expiresAt = isActive ? view.request.expiresAt : retryAt;

  const startedAt = new Date(createdAt).getTime();
  const total = Math.max(1, new Date(expiresAt).getTime() - startedAt);
  const remaining = Math.max(0, new Date(expiresAt).getTime() - now);
  const progress = isActive ? Math.min(100, (remaining / total) * 100) : 0;
  const isExpired = !isActive && view.lastRequest.status === "expired";

  return (
    <div className="app-shell">
      <StudentHeader />
      <main className="container app-main app-main--narrow">
        <div className="status-topline">
          <RouteStrip
            active={point.id}
            enRoute={
              isActive && view.request.assignmentStatus === "en_route"
            }
          />
          <StatusBadge
            tone={headline.tone}
            pulse={isActive && headline.tone !== "success"}
          >
            {headline.badge}
          </StatusBadge>
        </div>

        <section className={`status-card status-card--${headline.tone}`}>
          <div className="status-card__head">
            <div>
              <span className="status-card__kicker">{point.landmark}</span>
              <h1>{headline.title}</h1>
              <p>{headline.body}</p>
            </div>
            <span className="status-card__mark" aria-hidden="true">
              {pickedUp ? <Check size={26} /> : <Tricycle size={28} />}
            </span>
          </div>

          {isActive && view.request.assignmentStatus === "en_route" ? (
            <div className="driver-coming">
              <span className="driver-coming__pulse" aria-hidden="true">
                <Signal size={18} />
              </span>
              <div>
                <strong>A driver is on the way to {point.shortName}.</strong>
                <span>
                  Watch for a tricycle at {point.landmark.toLowerCase()}.
                </span>
              </div>
            </div>
          ) : null}

          <div className="status-count">
            <div>
              <span className="status-count__label">Students waiting here</span>
              <strong>{summary?.available ?? 0}</strong>
            </div>
            <div className="status-count__side">
              <span>
                <Users size={15} /> Live queue at {point.shortName}
              </span>
              <span>
                <Signal size={15} /> {summary?.enRouteDrivers ?? 0} driver
                {(summary?.enRouteDrivers ?? 0) === 1 ? "" : "s"} on the way
              </span>
            </div>
          </div>

          {isActive ? (
            <div className="expiry-block">
              <div className="expiry-block__row">
                <span>
                  <Clock size={15} /> Request expires in
                </span>
                <Countdown
                  to={view.request.expiresAt}
                  className="expiry-block__time"
                />
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
              >
                <span style={{ width: `${progress}%` }} />
              </div>
              <span className="expiry-block__hint">
                Requests are valid for {Math.round(total / 60_000)} minutes from
                submission.
              </span>
            </div>
          ) : (
            <div className="result-block">
              {retryLeft > 0 ? (
                <>
                  <span className="result-block__label">
                    You can request again in
                  </span>
                  <Countdown to={retryAt} className="result-block__time" />
                  <span className="result-block__hint">
                    The {DEVICE_COOLDOWN_MINUTES}-minute cooldown starts when you submit, even if the ride
                    expires or you are picked up early.
                  </span>
                </>
              ) : (
                <>
                  <span className="result-block__label">
                    Your request window is open
                  </span>
                  <Link href="/" className="btn btn--primary">
                    Request another ride
                    <ArrowRight size={17} />
                  </Link>
                </>
              )}
            </div>
          )}

          <div className="timeline" aria-label="Request progress">
            {["Request sent", "Driver assigned", "On the way", "Picked up"].map(
              (label, index) => {
                const done = pickedUp ? true : index <= step;
                const current = isActive ? index === step + 1 : false;
                return (
                  <div
                    key={label}
                    className={classNames(
                      "timeline__step",
                      done && "is-done",
                      current && "is-current",
                    )}
                  >
                    <span className="timeline__dot" aria-hidden="true">
                      {done ? <Check size={12} /> : null}
                    </span>
                    <span>{label}</span>
                  </div>
                );
              },
            )}
            {isExpired ? (
              <div className="timeline__step is-expired">
                <span className="timeline__dot" aria-hidden="true">
                  ×
                </span>
                <span>Expired</span>
              </div>
            ) : null}
          </div>
        </section>

        <section className="details-card">
          <h2>Request details</h2>
          <dl className="detail-grid">
            <div>
              <dt>Pickup point</dt>
              <dd>
                <MapPin size={15} /> {point.name}
              </dd>
            </div>
            <div>
              <dt>Requested</dt>
              <dd>
                {formatDate(createdAt)} · {formatTime(createdAt)}
              </dd>
            </div>
            <div>
              <dt>{isActive ? "Expires" : "Request window"}</dt>
              <dd>
                {formatDate(expiresAt)} · {formatTime(expiresAt)}
              </dd>
            </div>
            <div>
              <dt>Request reference</dt>
              <dd className="mono">
                {isActive
                  ? view.request.id.slice(-8).toUpperCase()
                  : "Restoring…"}
              </dd>
            </div>
          </dl>
          <div className="details-card__foot">
            <span>Keep this page open for live updates.</span>
            <Link href="/help">What happens next?</Link>
          </div>
        </section>

        <AppFooterNote />
      </main>
    </div>
  );
}
