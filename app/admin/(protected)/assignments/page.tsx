"use client";

import { useState } from "react";
import { ListOrdered, MapPin } from "@/components/icons";
import { Modal } from "@/components/modal";
import { toast } from "@/hooks/use-toast";
import { useAdminAssignments } from "@/hooks/use-api";
import { useHydrated } from "@/hooks/use-clock";
import { toApiError } from "@/lib/api/client";
import { forceCancelAssignment } from "@/lib/api/admin";
import { PICKUP_POINTS, POINT_BY_ID } from "@/lib/constants";
import { formatDateTime, formatTime } from "@/lib/format";
import type {
  AdminAssignmentRow,
  AssignmentStatus,
  PickupPointId,
} from "@/types/api";

const STATUS_FILTERS: Array<{ value: "all" | AssignmentStatus; label: string }> = [
  { value: "all", label: "All" },
  { value: "accepted", label: "Accepted" },
  { value: "en_route", label: "On the way" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "auto_cancelled", label: "Auto-cancelled" },
];

const STATUS_TONE: Record<AssignmentStatus, string> = {
  accepted: "navy",
  en_route: "green",
  completed: "green",
  cancelled: "gray",
  auto_cancelled: "gray",
};

const STATUS_LABEL: Record<AssignmentStatus, string> = {
  accepted: "Reserved",
  en_route: "On the way",
  completed: "Completed",
  cancelled: "Cancelled",
  auto_cancelled: "Auto-cancelled",
};

export default function AdminAssignmentsPage() {
  const hydrated = useHydrated();
  const [status, setStatus] = useState<"all" | AssignmentStatus>("all");
  const [point, setPoint] = useState<"all" | PickupPointId>("all");
  const [target, setTarget] = useState<AdminAssignmentRow | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  const assignments = useAdminAssignments({
    status: status === "all" ? undefined : status,
    pointId: point === "all" ? undefined : point,
  });

  if (!hydrated) {
    return (
      <div className="admin-skeleton">
        <span className="skeleton skeleton--block skeleton--tall" />
      </div>
    );
  }

  const rows = assignments.data.items;

  function close() {
    if (pending) return;
    setTarget(null);
    setReason("");
  }

  async function submitCancel() {
    if (!target || reason.trim().length < 4 || pending) return;
    setPending(true);
    try {
      await forceCancelAssignment(target.id, reason.trim());
      toast("Assignment cancelled and passengers released.", "success");
      setTarget(null);
      setReason("");
      assignments.refresh();
    } catch (error) {
      toast(toApiError(error).message, "error");
    } finally {
      setPending(false);
    }
  }

  const activeCount = rows.filter(
    (assignment) =>
      assignment.status === "accepted" || assignment.status === "en_route",
  ).length;

  return (
    <div className="admin-list-page">
      <div className="admin-section-head">
        <div>
          <p>
            Reservations hold four requests per trip. Force-cancel only when a
            driver cannot complete the pickup.
          </p>
        </div>
        <span className="admin-count-pill">
          <ListOrdered size={15} /> {activeCount} active in this view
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
        </div>
      </div>

      <div className="admin-panel">
        <div className="table-wrap">
          <table className="table table--wide">
            <thead>
              <tr>
                <th>Assignment</th>
                <th>Driver</th>
                <th>Point</th>
                <th>Passengers</th>
                <th>Status</th>
                <th>Accepted</th>
                <th>Closed</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((assignment) => {
                const live =
                  assignment.status === "accepted" ||
                  assignment.status === "en_route";
                return (
                  <tr key={assignment.id}>
                    <td className="mono">{assignment.id.slice(-8).toUpperCase()}</td>
                    <td>
                      <span className="table-person">
                        <strong>{assignment.driverName}</strong>
                        <small>{assignment.driverPhone || "—"}</small>
                      </span>
                    </td>
                    <td>{POINT_BY_ID[assignment.pointId].shortName}</td>
                    <td>
                      {assignment.reservedCount} / {assignment.initialReservedCount}
                    </td>
                    <td>
                      <span
                        className={`badge badge--${STATUS_TONE[assignment.status]}`}
                      >
                        {STATUS_LABEL[assignment.status]}
                      </span>
                    </td>
                    <td>{formatTime(assignment.acceptedAt)}</td>
                    <td>
                      {assignment.closedAt
                        ? formatDateTime(assignment.closedAt)
                        : "—"}
                    </td>
                    <td>
                      {live ? (
                        <button
                          type="button"
                          className="table-action table-action--danger"
                          onClick={() => {
                            setTarget(assignment);
                            setReason("");
                          }}
                        >
                          Force cancel
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-empty">
                    {assignments.error
                      ? assignments.error.message
                      : assignments.loading
                        ? "Loading assignments…"
                        : "No assignments match these filters."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(target)}
        onClose={close}
        title="Force-cancel this assignment?"
        description="The reserved requests will return to the queue. This action requires a reason and is recorded in the activity log."
        tone="danger"
        footer={
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={close}
              disabled={pending}
            >
              Keep assignment
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={submitCancel}
              disabled={pending || reason.trim().length < 4}
            >
              {pending ? <span className="btn__spinner" aria-hidden="true" /> : null}
              {pending ? "Cancelling…" : "Force cancel"}
            </button>
          </>
        }
      >
        <div className="confirm-pickup">
          <span className="confirm-pickup__icon confirm-pickup__icon--danger">
            <ListOrdered size={22} />
          </span>
          <div>
            <strong>
              {target ? `${target.reservedCount} passengers` : ""}
            </strong>
            <span>{target ? POINT_BY_ID[target.pointId].name : ""}</span>
          </div>
        </div>
        <label className="field">
          <span>Reason for cancellation</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Driver reported a breakdown and cannot complete the pickup."
            rows={3}
          />
        </label>
      </Modal>
    </div>
  );
}
