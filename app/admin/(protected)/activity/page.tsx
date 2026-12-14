"use client";

import { useState } from "react";
import { Activity, ClipboardList } from "@/components/icons";
import { useAdminActivity } from "@/hooks/use-api";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { formatDateTime, formatRelative } from "@/lib/format";
import { POINT_BY_ID } from "@/lib/constants";
import type { ActivityActor } from "@/types/api";

const ACTORS = [
  { value: "all", label: "Everyone" },
  { value: "student", label: "Students" },
  { value: "driver", label: "Drivers" },
  { value: "admin", label: "Admin" },
  { value: "system", label: "System" },
] as const;

type ActorFilter = (typeof ACTORS)[number]["value"];

export default function AdminActivityPage() {
  const hydrated = useHydrated();
  const now = useNow(10000);
  const [actor, setActor] = useState<ActorFilter>("all");

  const activity = useAdminActivity({
    actor: actor === "all" ? undefined : (actor as ActivityActor),
  });

  if (!hydrated || !now) {
    return (
      <div className="admin-skeleton">
        <span className="skeleton skeleton--block skeleton--tall" />
      </div>
    );
  }

  const events = activity.data.items;

  return (
    <div className="admin-list-page">
      <div className="admin-section-head">
        <div>
          <p>
            Every request, reservation, pickup and administrative action is
            recorded here with a timestamp.
          </p>
        </div>
        <span className="admin-count-pill">
          <Activity size={14} /> {events.length} in this view
        </span>
      </div>

      <div className="filter-bar">
        <div className="filter-group" role="group" aria-label="Filter by actor">
          {ACTORS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`filter-chip ${actor === item.value ? "is-active" : ""}`}
              onClick={() => setActor(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="mini-stat-row">
          <span>
            <i className="dot dot--navy" /> Newest first
          </span>
        </span>
      </div>

      <section className="admin-panel">
        <div className="activity-list">
          {events.map((event) => (
            <div
              key={event.id}
              className="activity-item"
              style={{ padding: "13px 0" }}
            >
              <span
                className={`activity-item__dot activity-item__dot--${event.actor}`}
                aria-hidden="true"
              />
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: 13 }}>{event.message}</span>
                <small>
                  {formatDateTime(event.at)} · {formatRelative(event.at, now)}
                  {event.pointId
                    ? ` · ${POINT_BY_ID[event.pointId].shortName}`
                    : ""}
                </small>
              </div>
            </div>
          ))}
          {events.length === 0 ? (
            <div
              className="admin-empty"
              style={{ textAlign: "center", padding: "36px 0" }}
            >
              <ClipboardList
                size={22}
                style={{ margin: "0 auto 8px", color: "var(--muted-light)" }}
              />
              {activity.error
                ? activity.error.message
                : activity.loading
                  ? "Loading activity…"
                  : "No activity for this filter yet."}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
