"use client";

import { useCallback, useEffect, useState } from "react";

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

const EVENT = "campusride:toast";

function nextId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function toast(message: string, tone: ToastTone = "info") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, tone } }));
}

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; tone: ToastTone }>)
        .detail;
      const item: ToastItem = {
        id: nextId(),
        message: detail.message,
        tone: detail.tone,
      };
      setItems((current) => [...current.slice(-2), item]);
      window.setTimeout(() => dismiss(item.id), 4200);
    };

    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, [dismiss]);

  if (items.length === 0) return null;

  return (
    <div className="toast-host" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div key={item.id} className={`toast toast--${item.tone}`}>
          <span className="toast__dot" aria-hidden="true" />
          <span>{item.message}</span>
          <button
            type="button"
            className="toast__close"
            onClick={() => dismiss(item.id)}
            aria-label="Dismiss notification"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );
}
