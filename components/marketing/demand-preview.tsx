"use client";

import { useLocationSummaries } from "@/hooks/use-api";
import { PICKUP_POINTS, RECOMMENDATION_THRESHOLD } from "@/lib/constants";
import { LivePill } from "@/components/status-bits";
import { ArrowUpRight, Sparkles } from "@/components/icons";
import type { LocationSummary } from "@/types/api";

function bestRecommendation(
  summaries: LocationSummary[],
): LocationSummary | null {
  return (
    summaries
      .filter((summary) => summary.recommendationEligible)
      .sort((a, b) => {
        if (b.available !== a.available) return b.available - a.available;
        return (b.oldestWaitSeconds ?? 0) - (a.oldestWaitSeconds ?? 0);
      })[0] ?? null
  );
}

export function DemandPreview() {
  const { data: summaries, loading, error } = useLocationSummaries();
  const recommendation = bestRecommendation(summaries);

  return (
    <div
      className="demand-preview"
      aria-label="Live demand preview"
      aria-busy={loading}
    >
      <div className="demand-preview__head">
        <div>
          <span className="demand-preview__kicker">Campus demand</span>
          <strong>Right now</strong>
        </div>
        <LivePill />
      </div>

      <div className="demand-preview__rows">
        {PICKUP_POINTS.map((point) => {
          const summary = summaries.find((item) => item.pointId === point.id);
          const count = summary?.available ?? 0;
          const width = Math.min(100, (count / 10) * 100);
          return (
            <div key={point.id} className="demand-row">
              <div className="demand-row__label">
                <span>{point.shortName}</span>
                <span className="demand-row__count">{count}</span>
              </div>
              <div className="demand-row__track">
                <span
                  className={summary?.recommendationEligible ? "is-eligible" : ""}
                  style={{ width: `${Math.max(4, width)}%` }}
                />
              </div>
              <span className="demand-row__meta">
                {count >= RECOMMENDATION_THRESHOLD
                  ? "Ride can form"
                  : `${RECOMMENDATION_THRESHOLD - count} more students to form a ride`}
              </span>
            </div>
          );
        })}
      </div>

      <div
        className={`demand-preview__rec ${recommendation ? "is-active" : ""}`}
      >
        <span className="demand-preview__rec-icon">
          <Sparkles size={17} />
        </span>
        {recommendation ? (
          <div>
            <strong>
              {
                PICKUP_POINTS.find((p) => p.id === recommendation.pointId)
                  ?.shortName
              }{" "}
              is ready for a ride
            </strong>
            <span>
              {recommendation.available} students waiting — one ride can form
            </span>
          </div>
        ) : (
          <div>
            <strong>No ride forming yet</strong>
            <span>
              {error
                ? error.message
                : "A point needs 4 waiting students before a ride can form."}
            </span>
          </div>
        )}
        <ArrowUpRight size={17} className="demand-preview__rec-arrow" />
      </div>
    </div>
  );
}
