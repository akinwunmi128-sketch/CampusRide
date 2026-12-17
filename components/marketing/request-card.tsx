"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Building,
  Clock,
  Compass,
  Lock,
  Sparkles,
  Tricycle,
} from "@/components/icons";
import { Modal } from "@/components/modal";
import { Countdown } from "@/components/countdown";
import { toast } from "@/hooks/use-toast";
import { useStudentMe } from "@/hooks/use-api";
import { useNow } from "@/hooks/use-clock";
import { POINT_BY_ID, PICKUP_POINTS, DEVICE_COOLDOWN_MINUTES, REQUEST_WINDOW_MINUTES } from "@/lib/constants";
import { formatTime } from "@/lib/format";
import { createRequest } from "@/lib/api/student";
import { newIdempotencyKey, toApiError } from "@/lib/api/client";
import { saveReceipt } from "@/lib/device/receipt";
import type { ApiError, PickupPointId } from "@/types/api";
import { classNames } from "@/lib/format";

const POINT_ICONS = {
  uphill: Building,
  downhill: Compass,
  agric: Sparkles,
};

export function RequestCard() {
  const router = useRouter();
  const me = useStudentMe();
  const now = useNow();
  const [selected, setSelected] = useState<PickupPointId | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (me.data.state === "active") {
      router.replace("/status");
    }
  }, [me.data.state, router]);

  function choose(pointId: PickupPointId) {
    setSelected(pointId);
    setError(null);
  }

  async function submit() {
    if (!selected || pending) return;
    setPending(true);
    setError(null);

    try {
      const response = await createRequest({
        pointId: selected,
        idempotencyKey: newIdempotencyKey(),
      });

      saveReceipt({
        requestId: response.request.id,
        pointId: response.request.pointId,
        submittedAt: response.request.createdAt,
        expiresAt: response.request.expiresAt,
      });

      setConfirmOpen(false);
      toast("Request sent. We're arranging your ride.", "success");
      router.push("/status");
    } catch (caught) {
      const apiError = toApiError(caught);
      setError(apiError);
      if (apiError.code === "ACTIVE_REQUEST_EXISTS") {
        setConfirmOpen(false);
        router.push("/status");
      }
      if (apiError.code === "DEVICE_COOLDOWN") {
        me.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  if (me.data.state === "active") {
    return (
      <div className="request-card request-card--redirect" id="request">
        <span className="request-card__spinner" aria-hidden="true" />
        <h2>Opening your request…</h2>
        <p>You already have a live request. Taking you to your status.</p>
        <Link href="/status" className="btn btn--navy">
          View request status
          <ArrowRight size={17} />
        </Link>
      </div>
    );
  }

  if (me.data.state === "cooldown") {
    const point = POINT_BY_ID[me.data.lastRequest.pointId];
    return (
      <div className="request-card" id="request">
        <div className="request-card__head">
          <span className="request-card__icon request-card__icon--amber">
            <Clock size={20} />
          </span>
          <div>
            <span className="request-card__kicker">One request per device</span>
            <h2>You can request again soon</h2>
          </div>
        </div>
        <p className="request-card__cooldown-copy">
          Your last request from <strong>{point.shortName}</strong> was submitted
          recently. The {DEVICE_COOLDOWN_MINUTES}-minute window keeps the queue fair for everyone.
        </p>
        <div className="cooldown-block">
          <Countdown
            to={me.data.retryAt}
            className="cooldown-block__time"
          />
          <span>until you can request again</span>
        </div>
        <div className="request-card__meta">
          <span>
            Requested at {formatTime(me.data.lastRequest.createdAt)}
          </span>
          <Link href="/status">View last request</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="request-card" id="request">
      <div className="request-card__head">
        <span className="request-card__icon">
          <Tricycle size={21} />
        </span>
        <div>
          <span className="request-card__kicker">Request a ride</span>
          <h2>Where are you waiting?</h2>
        </div>
        <span className="request-card__live">
          <span aria-hidden="true" /> Queue
        </span>
      </div>
      <p className="request-card__sub">
        No account needed. Pick your point and we&apos;ll add you to the live queue.
      </p>

      {me.loading && !now ? (
        <p className="inline-note">Checking this device&apos;s request…</p>
      ) : null}

      {me.error ? (
        <p className="inline-alert" role="alert">
          {me.error.message}
        </p>
      ) : null}

      <fieldset className="pickup-fieldset">
        <legend>Choose a pickup point</legend>
        {PICKUP_POINTS.map((point) => {
          const PointIcon = POINT_ICONS[point.id];
          const isSelected = selected === point.id;
          return (
            <label
              key={point.id}
              className={classNames("pickup-option", isSelected && "is-selected")}
            >
              <input
                type="radio"
                name="pickup-point"
                value={point.id}
                checked={isSelected}
                onChange={() => choose(point.id)}
              />
              <span className="pickup-option__icon" aria-hidden="true">
                <PointIcon size={20} />
              </span>
              <span className="pickup-option__text">
                <strong>{point.name}</strong>
                <small>{point.landmark}</small>
              </span>
              <span className="pickup-option__radio" aria-hidden="true" />
            </label>
          );
        })}
      </fieldset>

      {error ? (
        <p className="inline-alert" role="alert">
          {error.message}
          {error.code === "DEVICE_COOLDOWN" && error.retryAt
            ? ` Try again after ${formatTime(error.retryAt)}.`
            : null}
        </p>
      ) : null}

      <button
        type="button"
        className="btn btn--primary btn--lg request-card__submit"
        disabled={!selected || pending}
        onClick={() => {
          setError(null);
          setConfirmOpen(true);
        }}
      >
        {selected
          ? `Request from ${POINT_BY_ID[selected].shortName}`
          : "Choose a pickup point"}
        <ArrowRight size={18} />
      </button>

      <p className="request-card__foot">
        <Lock size={13} />
        One request per device every {DEVICE_COOLDOWN_MINUTES} minutes. Requests expire after {REQUEST_WINDOW_MINUTES} minutes.
      </p>

      <div className="request-card__meta">
        <span>Shared live queue</span>
        <Link href="/status">Already requested?</Link>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !pending && setConfirmOpen(false)}
        title={
          selected
            ? `Request from ${POINT_BY_ID[selected].name}?`
            : "Confirm request"
        }
        description={`Your request expires after ${REQUEST_WINDOW_MINUTES} minutes. You can request again ${DEVICE_COOLDOWN_MINUTES} minutes after submission.`}
        footer={
          <>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setConfirmOpen(false)}
              disabled={pending}
            >
              Change point
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={submit}
              disabled={pending}
            >
              {pending ? (
                <span className="btn__spinner" aria-hidden="true" />
              ) : null}
              {pending ? "Sending request…" : "Yes, request a ride"}
            </button>
          </>
        }
      >
        <div className="confirm-summary">
          <span className="confirm-summary__icon">
            {selected
              ? (() => {
                  const PointIcon = POINT_ICONS[selected];
                  return <PointIcon size={22} />;
                })()
              : null}
          </span>
          <div>
            <strong>{selected ? POINT_BY_ID[selected].name : ""}</strong>
            <span>{selected ? POINT_BY_ID[selected].landmark : ""}</span>
          </div>
          <span className="confirm-summary__time">
            <Clock size={14} />
            {REQUEST_WINDOW_MINUTES} min
          </span>
        </div>
      </Modal>
    </div>
  );
}
