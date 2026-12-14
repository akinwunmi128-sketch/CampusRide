"use client";

import { PICKUP_POINTS } from "@/lib/constants";
import { useRealtime } from "@/lib/realtime/provider";
import { classNames } from "@/lib/format";
import type { PickupPointId } from "@/types/api";

export function StatusBadge({
  tone,
  children,
  pulse = false,
}: {
  tone: "live" | "waiting" | "success" | "warning" | "neutral" | "info";
  children: React.ReactNode;
  pulse?: boolean;
}) {
  return (
    <span className={`status-badge status-badge--${tone}`}>
      <span
        className={classNames("status-badge__dot", pulse && "is-pulsing")}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export function RouteStrip({
  active,
  enRoute = false,
}: {
  active: PickupPointId;
  enRoute?: boolean;
}) {
  return (
    <div className="route-strip" aria-label="Campus pickup points">
      <span className="route-strip__line" aria-hidden="true" />
      {PICKUP_POINTS.map((point) => {
        const isActive = point.id === active;
        return (
          <div
            key={point.id}
            className={classNames(
              "route-stop",
              isActive && "is-active",
              isActive && enRoute && "is-enroute",
            )}
          >
            <span className="route-stop__dot" aria-hidden="true">
              {isActive && enRoute ? "→" : ""}
            </span>
            <span className="route-stop__label">{point.shortName}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Live indicator driven by the realtime provider. With no Convex deployment it
 * reads "Preview" instead of claiming a live connection.
 */
export function LivePill({ label }: { label?: string }) {
  const { status } = useRealtime();
  const muted = status !== "live";

  const text =
    label ??
    (status === "unconfigured"
      ? "Preview"
      : status === "offline"
        ? "Offline"
        : status === "live"
          ? "Live"
          : "Connecting");

  return (
    <span className={classNames("live-pill", muted && "live-pill--muted")}>
      <span className="live-pill__dot" aria-hidden="true" />
      {text}
    </span>
  );
}
