import { POINT_BY_ID, RECEIPT_KEY } from "@/lib/constants";
import type { PickupPointId, RequestReceipt } from "@/types/api";

/**
 * Non-sensitive student receipt — PRD 15.1 item 3.
 *
 * `campusride.activeRequest.v1` is the only value this frontend persists. It
 * is a hint for instant reload UI, never the source of truth: `getMeRequest()`
 * always wins, and the receipt is cleared when the server reports no request.
 *
 * Value shape: { requestId, pointId, submittedAt, expiresAt }
 */

const listeners = new Set<() => void>();
let cache: RequestReceipt | null | undefined;
const SERVER_SNAPSHOT = null;

function isPointId(value: unknown): value is PickupPointId {
  return typeof value === "string" && value in POINT_BY_ID;
}

function isValidReceipt(value: unknown): value is RequestReceipt {
  if (!value || typeof value !== "object") return false;
  const receipt = value as Partial<RequestReceipt>;

  return (
    typeof receipt.requestId === "string" &&
    receipt.requestId.length > 0 &&
    isPointId(receipt.pointId) &&
    typeof receipt.submittedAt === "string" &&
    !Number.isNaN(Date.parse(receipt.submittedAt)) &&
    typeof receipt.expiresAt === "string" &&
    !Number.isNaN(Date.parse(receipt.expiresAt))
  );
}

function parse(raw: string | null): RequestReceipt | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidReceipt(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function readReceipt(): RequestReceipt | null {
  if (typeof window === "undefined") return null;

  if (cache === undefined) {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(RECEIPT_KEY);
    } catch {
      raw = null;
    }
    cache = parse(raw);
  }

  return cache;
}

export function getReceiptServerSnapshot(): null {
  return SERVER_SNAPSHOT;
}

export function saveReceipt(receipt: RequestReceipt): void {
  cache = receipt;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECEIPT_KEY, JSON.stringify(receipt));
    } catch {
      // Storage can be unavailable in private modes; the server remains truth.
    }
  }
  listeners.forEach((listener) => listener());
}

export function clearReceipt(): void {
  cache = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(RECEIPT_KEY);
    } catch {
      // ignore
    }
  }
  listeners.forEach((listener) => listener());
}

export function subscribeReceipt(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== RECEIPT_KEY) return;
    cache = parse(event.newValue);
    listeners.forEach((listener) => listener());
  });
}
