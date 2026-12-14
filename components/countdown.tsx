"use client";

import { useEffect, useState } from "react";
import { serverNow } from "@/lib/api/client";
import { formatDuration } from "@/lib/format";
import { classNames } from "@/lib/format";

export function Countdown({
  to,
  className,
  label = "Time left",
}: {
  to: string | number;
  className?: string;
  label?: string;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(serverNow());
    const timer = window.setInterval(() => setNow(serverNow()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const target = new Date(to).getTime();
  const remaining = now === null ? 0 : Math.max(0, target - now);
  const urgent = now !== null && remaining > 0 && remaining <= 5 * 60 * 1000;

  return (
    <span className={classNames("countdown", urgent && "countdown--urgent", className)}>
      <span className="sr-only">{label}: </span>
      {now === null ? "--:--" : formatDuration(remaining)}
    </span>
  );
}
