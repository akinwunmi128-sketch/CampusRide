"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Check as CheckIcon,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  SteeringWheel,
  Users,
} from "@/components/icons";
import { Modal } from "@/components/modal";
import { StatusBadge } from "@/components/status-bits";
import { toast } from "@/hooks/use-toast";
import { useDriverDashboard } from "@/hooks/use-api";
import { useHydrated, useNow } from "@/hooks/use-clock";
import {
  acceptAssignment,
  cancelAssignment,
  completePickup,
  markEnRoute,
} from "@/lib/api/driver";
import {
  newIdempotencyKey,
  serverNow,
  toApiError,
} from "@/lib/api/client";
import { readSessionHint } from "@/lib/auth/session";
import type { SessionHint } from "@/lib/auth/session";
import {
  PICKUP_POINTS,
  POINT_BY_ID,
  RECOMMENDATION_THRESHOLD,
} from "@/lib/constants";
import {
  formatDate,
  formatTime,
  plural,
  classNames,
} from "@/lib/format";

function DriverSkeleton() {
  return (
    <div className="driver-skeleton">
      <span className="skeleton skeleton--short" />
      <span className="skeleton skeleton--title" />
      <div className="kpi-grid">
        {[0, 1, 2].map((item) => (
          <span key={item} className="skeleton skeleton--block" />
        ))}
      </div>
      <span className="skeleton skeleton--block skeleton--tall" />
    </div>
  );
}

export default function DriverDashboardPage() {
  const dashboard = useDriverDashboard();
  const hydrated = useHydrated();
  const now = useNow();
  const [hint, setHint] = useState<SessionHint | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"pickup" | "cancel" | null>(null);
  const [ignored, setIgnored] = useState<{
    pointId: string;
    available: number;
    until: number;
  } | null>(null);

  useEffect(() => {
    setHint(readSessionHint());
  }, []);

  if (!hydrated || !now) {
    return <DriverSkeleton />;
  }

  const { summaries, assignment, recommendation: serverRecommendation } =
    dashboard.data;

  const liveReserved = assignment?.reservedCount ?? 0;

  const eligible = summaries
    .filter((summary) => summary.recommendationEligible)
    .filter((summary) => {
      if (!ignored) return true;
      if (now >= ignored.until) return true;
      return !(
        summary.pointId === ignored.pointId && summary.available === ignored.available
      );
    })
    .sort((a, b) => {
      if (b.available !== a.available) return b.available - a.available;
      return (b.oldestWaitSeconds ?? 0) - (a.oldestWaitSeconds ?? 0);
    });

  const recommendation =
    eligible[0] ??
    (serverRecommendation &&
    eligible.some((item) => item.pointId === serverRecommendation.pointId)
      ? serverRecommendation
      : null);

  const totalAvailable = summaries.reduce((sum, item) => sum + item.available, 0);
  const totalReserved = summaries.reduce((sum, item) => sum + item.reserved, 0);
  const totalEnRoute = summaries.reduce(
    (sum, item) => sum + item.enRouteDrivers,
    0,
  );

  const firstName = hint?.name?.split(" ")[0] ?? "Driver";
  const hour = new Date(now).getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  async function run(
    key: string,
    action: () => Promise<unknown>,
    successMessage: string,
  ) {
    setPending(key);
    try {
      await action();
      toast(successMessage, "success");
      dashboard.refresh();
    } catch (error) {
      toast(toApiError(error).message, "error");
    } finally {
      setPending(null);
    }
  }

  function accept() {
    if (!recommendation) return;
    const point = POINT_BY_ID[recommendation.pointId];
    void run(
      "accept",
      () =>
        acceptAssignment({
          pointId: recommendation.pointId,
          idempotencyKey: newIdempotencyKey(),
        }),
      `4 passengers reserved at ${point.shortName}.`,
    );
  }

  function enRoute() {
    if (!assignment) return;
    void run(
      "enroute",
      () =>
        markEnRoute({
          assignmentId: assignment.id,
          idempotencyKey: newIdempotencyKey(),
        }),
      `Students at ${POINT_BY_ID[assignment.pointId].shortName} can see you're on the way.`,
    );
  }

  function pickup() {
    if (!assignment) return;
    void run(
      "pickup",
      () =>
        completePickup({
          assignmentId: assignment.id,
          expectedReservedCount: liveReserved,
          idempotencyKey: newIdempotencyKey(),
        }),
      `Pickup confirmed for ${liveReserved} passengers.`,
    );
    setConfirm(null);
  }

  function cancel() {
    if (!assignment) return;
    void run(
      "cancel",
      () =>
        cancelAssignment({
          assignmentId: assignment.id,
          idempotencyKey: newIdempotencyKey(),
        }),
      "Passengers released back to the queue.",
    );
    setConfirm(null);
  }

  const recommendationPoint = recommendation
    ? POINT_BY_ID[recommendation.pointId]
    : null;

  return (
    <div className="driver-page">
      <div className="driver-welcome">
        <div>
          <span className="eyebrow">Live demand · {formatDate(now)}</span>
          <h1>
            {greeting}, {firstName}.
          </h1>
          <p>Here is where the campus is waiting right now.</p>
        </div>
        <div className="driver-welcome__meta">
          <span>
            <Clock size={15} /> Updated live
          </span>
          <span>
            <MapPin size={15} /> LASU Epe Campus
          </span>
        </div>
      </div>

      {dashboard.error ? (
        <div className="inline-alert" role="alert" style={{ marginBottom: 18 }}>
          {dashboard.error.message}
          <button
            type="button"
            className="table-action"
            onClick={dashboard.refresh}
          >
            Refresh
          </button>
        </div>
      ) : null}

      <div className="kpi-grid">
        <div className="kpi">
          <span className="kpi__icon kpi__icon--orange">
            <Users size={19} />
          </span>
          <span className="kpi__label">Waiting now</span>
          <strong>{totalAvailable}</strong>
          <span className="kpi__hint">Across all three points</span>
        </div>
        <div className="kpi">
          <span className="kpi__icon kpi__icon--navy">
            <ShieldCheck size={19} />
          </span>
          <span className="kpi__label">Reserved</span>
          <strong>{totalReserved}</strong>
          <span className="kpi__hint">Held for accepted trips</span>
        </div>
        <div className="kpi">
          <span className="kpi__icon kpi__icon--green">
            <SteeringWheel size={19} />
          </span>
          <span className="kpi__label">On the way</span>
          <strong>{totalEnRoute}</strong>
          <span className="kpi__hint">Drivers heading to a point</span>
        </div>
      </div>

      <div className="driver-columns">
        <div className="driver-col-main">
          {!assignment ? (
            recommendation && recommendationPoint ? (
              <section className="recommend-card" aria-labelledby="recommend-title">
                <div className="recommend-card__copy">
                  <span className="recommend-card__kicker">
                    <Sparkles size={15} /> Recommended for you
                  </span>
                  <h2 id="recommend-title">
                    {recommendationPoint.shortName} has {recommendation.available}{" "}
                    passengers waiting.
                  </h2>
                  <p>
                    Accepting reserves {RECOMMENDATION_THRESHOLD} passengers for
                    this trip. The oldest has been waiting{" "}
                    {Math.max(1, Math.round((recommendation.oldestWaitSeconds ?? 0) / 60))}{" "}
                    min.
                  </p>
                </div>
                <div className="recommend-card__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--lg"
                    onClick={accept}
                    disabled={pending === "accept"}
                  >
                    {pending === "accept" ? (
                      <span className="btn__spinner" aria-hidden="true" />
                    ) : null}
                    {pending === "accept" ? "Reserving…" : "Accept trip"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost-light"
                    onClick={() => {
                      setIgnored({
                        pointId: recommendation.pointId,
                        available: recommendation.available,
                        until: serverNow() + 2 * 60 * 1000,
                      });
                      toast("Recommendation dismissed for now.", "info");
                    }}
                  >
                    Ignore
                  </button>
                </div>
              </section>
            ) : (
              <section className="recommend-card recommend-card--quiet">
                <div className="recommend-card__copy">
                  <span className="recommend-card__kicker">
                    No recommendation right now
                  </span>
                  <h2>
                    No point has {RECOMMENDATION_THRESHOLD} waiting passengers yet.
                  </h2>
                  <p>
                    Counts update automatically. Stay on the dashboard and keep an
                    eye on the queue.
                  </p>
                </div>
              </section>
            )
          ) : null}

          {assignment ? (
            <section className="assignment-card" aria-labelledby="assignment-title">
              <div className="assignment-card__head">
                <div>
                  <span className="assignment-card__kicker">Active assignment</span>
                  <h2 id="assignment-title">
                    {POINT_BY_ID[assignment.pointId].name}
                  </h2>
                </div>
                <StatusBadge
                  tone={assignment.status === "en_route" ? "success" : "info"}
                  pulse={assignment.status === "en_route"}
                >
                  {assignment.status === "en_route"
                    ? "On the way"
                    : "Passengers reserved"}
                </StatusBadge>
              </div>

              <div className="assignment-card__passengers">
                <div className="passenger-count">
                  <span>Reserved passengers</span>
                  <strong>
                    {liveReserved}
                    <small> / {assignment.initialReservedCount}</small>
                  </strong>
                </div>
                <div
                  className="passenger-chits"
                  aria-label={`${liveReserved} passengers reserved`}
                >
                  {Array.from({ length: assignment.initialReservedCount }).map(
                    (_, index) => (
                      <span
                        key={index}
                        className={classNames(
                          "passenger-chit",
                          index < liveReserved ? "is-filled" : "is-empty",
                        )}
                      >
                        {index < liveReserved ? <Users size={15} /> : "–"}
                      </span>
                    ),
                  )}
                </div>
              </div>

              <div className="assignment-card__meta">
                <span>
                  <Clock size={14} /> Accepted at{" "}
                  {formatTime(assignment.acceptedAt)}
                </span>
                <span>
                  <MapPin size={14} /> {POINT_BY_ID[assignment.pointId].landmark}
                </span>
              </div>

              {liveReserved < assignment.initialReservedCount ? (
                <p className="assignment-card__warning">
                  <AlertTriangle size={15} />
                  {liveReserved === 0
                    ? "All reserved requests expired. This assignment is closing."
                    : `${liveReserved} of ${assignment.initialReservedCount} passengers remain. Confirm pickup for the current count.`}
                </p>
              ) : null}

              <div className="assignment-timeline">
                <div className="assignment-timeline__step is-done">
                  <span>
                    <Check size={11} />
                  </span>{" "}
                  Accepted
                </div>
                <div
                  className={classNames(
                    "assignment-timeline__step",
                    assignment.status === "en_route" ? "is-done" : "is-current",
                  )}
                >
                  <span>
                    {assignment.status === "en_route" ? (
                      <Check size={11} />
                    ) : (
                      "2"
                    )}
                  </span>
                  On the way
                </div>
                <div className="assignment-timeline__step is-current">
                  <span>3</span> Picked up
                </div>
              </div>

              <div className="assignment-card__actions">
                {assignment.status === "accepted" ? (
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={enRoute}
                    disabled={pending !== null}
                  >
                    {pending === "enroute" ? (
                      <span className="btn__spinner" aria-hidden="true" />
                    ) : null}
                    {pending === "enroute" ? "Updating…" : "Mark on the way"}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn--navy"
                  onClick={() => setConfirm("pickup")}
                  disabled={pending !== null || liveReserved === 0}
                >
                  Confirm pickup
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--danger-text"
                  onClick={() => setConfirm("cancel")}
                  disabled={pending !== null}
                >
                  Cancel assignment
                </button>
              </div>
            </section>
          ) : null}

          <section className="location-section" aria-labelledby="demand-title">
            <div className="location-section__head">
              <div>
                <span className="eyebrow">Demand right now</span>
                <h2 id="demand-title">Pickup points</h2>
              </div>
              <span className="location-section__legend">
                A point qualifies at {RECOMMENDATION_THRESHOLD} waiting passengers.
              </span>
            </div>

            <div className="location-grid">
              {PICKUP_POINTS.map((point) => {
                const summary = summaries.find(
                  (item) => item.pointId === point.id,
                );
                const available = summary?.available ?? 0;
                const progress = Math.min(
                  100,
                  (available / RECOMMENDATION_THRESHOLD) * 100,
                );
                const isRecommended = summary?.recommendationEligible ?? false;
                const isMine = assignment?.pointId === point.id;
                return (
                  <article
                    key={point.id}
                    className={classNames(
                      "location-card",
                      isRecommended && "is-recommended",
                      isMine && "is-mine",
                    )}
                  >
                    <div className="location-card__head">
                      <span className="location-card__pin">
                        <MapPin size={17} />
                      </span>
                      <div>
                        <strong>{point.shortName}</strong>
                        <span>{point.landmark}</span>
                      </div>
                      {isMine ? (
                        <span className="location-card__tag">Yours</span>
                      ) : null}
                      {isRecommended && !isMine ? (
                        <span className="location-card__tag location-card__tag--hot">
                          Ready
                        </span>
                      ) : null}
                    </div>

                    <div className="location-card__count">
                      <strong>{available}</strong>
                      <span>waiting</span>
                    </div>

                    <div className="threshold">
                      <div className="threshold__track">
                        <span style={{ width: `${progress}%` }} />
                      </div>
                      <span className="threshold__label">
                        {available >= RECOMMENDATION_THRESHOLD
                          ? "Ready for pickup"
                          : `${RECOMMENDATION_THRESHOLD - available} more to qualify`}
                      </span>
                    </div>

                    <div className="location-card__meta">
                      <span>
                        <ShieldCheck size={14} /> {summary?.reserved ?? 0}{" "}
                        reserved
                      </span>
                      <span>
                        <SteeringWheel size={14} />{" "}
                        {summary?.enRouteDrivers ?? 0} on the way
                      </span>
                    </div>

                    <div className="location-card__foot">
                      <Clock size={13} />
                      {summary?.oldestWaitSeconds
                        ? `Oldest waiting ${Math.max(
                            1,
                            Math.round(summary.oldestWaitSeconds / 60),
                          )} min`
                        : "No one waiting"}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="driver-col-side">
          <section className="side-card">
            <span className="side-card__kicker">Shift at a glance</span>
            <div className="side-stat">
              <span>Active assignment</span>
              <strong>
                {assignment ? POINT_BY_ID[assignment.pointId].shortName : "None"}
              </strong>
            </div>
            <div className="side-stat">
              <span>Total waiting</span>
              <strong>{totalAvailable}</strong>
            </div>
            <div className="side-stat">
              <span>Drivers on the way</span>
              <strong>{totalEnRoute}</strong>
            </div>
            <div className="side-card__foot">
              <span className="live-pill">
                <span className="live-pill__dot" aria-hidden="true" /> Live
              </span>
              <span>Updates automatically</span>
            </div>
          </section>

          <section className="side-card side-card--navy">
            <span className="side-card__kicker">How reservations work</span>
            <h3>Four passengers, held only for you.</h3>
            <ul>
              <li>
                <CheckIcon size={14} /> Accepting reserves the four oldest
                requests.
              </li>
              <li>
                <CheckIcon size={14} /> Other drivers cannot take them.
              </li>
              <li>
                <CheckIcon size={14} /> Cancel and they return to the queue.
              </li>
              <li>
                <CheckIcon size={14} /> Confirm pickup only after collecting them.
              </li>
            </ul>
          </section>

          <section className="side-card side-card--help">
            <span className="side-card__kicker">Pilot support</span>
            <p>
              Something not working? Contact the Builder Circle team before
              cancelling a live trip.
            </p>
            <Link href="/help" className="side-link">
              Open student help
            </Link>
          </section>
        </aside>
      </div>

      <Modal
        open={confirm === "pickup"}
        onClose={() => setConfirm(null)}
        title={`Confirm pickup at ${
          assignment ? POINT_BY_ID[assignment.pointId].shortName : ""
        }?`}
        description={`This removes ${plural(
          liveReserved,
          "passenger",
        )} from the active queue. Only confirm after they are in your tricycle.`}
        footer={
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setConfirm(null)}
            >
              Not yet
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={pickup}
              disabled={pending === "pickup"}
            >
              {pending === "pickup" ? (
                <span className="btn__spinner" aria-hidden="true" />
              ) : null}
              {pending === "pickup" ? "Confirming…" : "Yes, confirm pickup"}
            </button>
          </>
        }
      >
        <div className="confirm-pickup">
          <span className="confirm-pickup__icon">
            <Check size={22} />
          </span>
          <div>
            <strong>{liveReserved} passengers</strong>
            <span>{assignment ? POINT_BY_ID[assignment.pointId].name : ""}</span>
          </div>
        </div>
      </Modal>

      <Modal
        open={confirm === "cancel"}
        onClose={() => setConfirm(null)}
        title="Release these passengers?"
        description="The reserved requests will return to the queue and another driver can accept them."
        tone="danger"
        footer={
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setConfirm(null)}
            >
              Keep assignment
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={cancel}
              disabled={pending === "cancel"}
            >
              {pending === "cancel" ? (
                <span className="btn__spinner" aria-hidden="true" />
              ) : null}
              {pending === "cancel" ? "Releasing…" : "Yes, release"}
            </button>
          </>
        }
      >
        <div className="confirm-pickup">
          <span className="confirm-pickup__icon confirm-pickup__icon--danger">
            <AlertTriangle size={22} />
          </span>
          <div>
            <strong>{liveReserved} passengers will be released</strong>
            <span>{assignment ? POINT_BY_ID[assignment.pointId].name : ""}</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
