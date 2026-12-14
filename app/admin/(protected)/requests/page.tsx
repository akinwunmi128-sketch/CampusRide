"use client";

import { useState } from "react";
import { ClipboardList, MapPin, Search } from "@/components/icons";
import { useAdminRequests } from "@/hooks/use-api";
import { useHydrated, useNow } from "@/hooks/use-clock";
import { PICKUP_POINTS, POINT_BY_ID } from "@/lib/constants";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { PickupPointId, RequestStatus } from "@/types/api";

const STATUS_FILTERS: Array<{ value: "all" | RequestStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "waiting", label: "Waiting" },
  { value: "reserved", label: "Reserved" },
  { value: "picked_up", label: "Picked up" },
  { value: "expired", label: "Expired" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_TONE: Record<RequestStatus, string> = {
  waiting: "orange",
  reserved: "navy",
  picked_up: "green",
  expired: "gray",
  cancelled: "gray",
};

const STATUS_LABEL: Record<RequestStatus, string> = {
  waiting: "Waiting",
  reserved: "Reserved",
  picked_up: "Picked up",
  expired: "Expired",
  cancelled: "Cancelled",
};

export default function AdminRequestsPage() {
  const hydrated = useHydrated();
  const now = useNow(5000);
  const [status, setStatus] = useState<"all" | RequestStatus>("all");
  const [point, setPoint] = useState<"all" | PickupPointId>("all");
  const [query, setQuery] = useState("");

  const requests = useAdminRequests({
    status: status === "all" ? undefined : status,
    pointId: point === "all" ? undefined : point,
    q: query.trim() ? query.trim() : undefined,
  });

  if (!hydrated || !now) {
    return (
      <div className="admin-skeleton">
        <span className="skeleton skeleton--block skeleton--tall" />
      </div>
    );
  }

  const rows = requests.data.items;

  return (
    <div className="admin-list-page">
      <div className="admin-section-head">
        <div>
          <p>
            Every request in the pilot, including reserved, picked up and expired
            trips.
          </p>
        </div>
        <span className="admin-count-pill">
          <ClipboardList size={15} /> {rows.length} in this view
        </span>
      </div>

      <div className="filter-bar">
        <div className="filter-group" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={`filter-chip ${status === item.value ? "is-active" : ""}`}
              onClick={() => setStatus(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="filter-group filter-group--right">
          <div className="select-wrap">
            <MapPin size={15} />
            <select
              value={point}
              onChange={(event) =>
                setPoint(event.target.value as "all" | PickupPointId)
              }
              aria-label="Filter by pickup point"
            >
              <option value="all">All points</option>
              {PICKUP_POINTS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.shortName}
                </option>
              ))}
            </select>
          </div>
          <div className="search-wrap">
            <Search size={15} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search request ID"
              aria-label="Search request ID"
            />
          </div>
        </div>
      </div>

      <div className="admin-panel">
        <div className="table-wrap">
          <table className="table table--wide">
            <thead>
              <tr>
                <th>Request</th>
                <th>Pickup point</th>
                <th>Status</th>
                <th>Created</th>
                <th>Expires</th>
                <th>Age</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((request) => (
                <tr key={request.id}>
                  <td className="mono">{request.id.slice(-8).toUpperCase()}</td>
                  <td>{POINT_BY_ID[request.pointId].name}</td>
                  <td>
                    <span className={`badge badge--${STATUS_TONE[request.status]}`}>
                      {STATUS_LABEL[request.status]}
                    </span>
                  </td>
                  <td>{formatDateTime(request.createdAt)}</td>
                  <td>{formatDateTime(request.expiresAt)}</td>
                  <td>{formatRelative(request.createdAt, now)}</td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty">
                    {requests.error
                      ? requests.error.message
                      : requests.loading
                        ? "Loading requests…"
                        : "No requests match these filters."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
