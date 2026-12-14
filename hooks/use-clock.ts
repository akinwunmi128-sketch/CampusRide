"use client";

import { useEffect, useState } from "react";
import { serverNow } from "@/lib/api/client";

/**
 * A ticking clock aligned to the server offset recorded by API responses, so
 * countdowns never go negative because the device clock is wrong.
 */
export function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(serverNow());
    const timer = window.setInterval(() => setNow(serverNow()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return now;
}

export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
