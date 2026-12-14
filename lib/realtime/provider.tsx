"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ToastHost } from "@/hooks/use-toast";
import { isLiveBackendConfigured } from "@/lib/api/client";
import type { RealtimeStatus } from "./channels";

interface RealtimeContextValue {
  revision: number;
  status: RealtimeStatus;
  isConfigured: boolean;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: "unconfigured",
  isConfigured: false,
  revision: 0,
});

import { ConvexClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const isConfigured = isLiveBackendConfigured();
  const [revision, bump] = useState(0);
  const [status, setStatus] = useState<RealtimeStatus>(
    isConfigured ? "connecting" : "unconfigured",
  );
  useEffect(() => {
    if (!isConfigured) return;
    const client = new ConvexClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
    const refresh = () => bump((n) => n + 1);
    const stop = client.onUpdate(
      api.read.revision,
      {},
      () => {
        setStatus("live");
        refresh();
      },
      () => setStatus("offline"),
    );
    const disconnect = client.subscribeToConnectionState((state) =>
      setStatus(state.isWebSocketConnected ? "live" : "reconnecting"),
    );
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      stop();
      disconnect();
      void client.close();
    };
  }, [isConfigured]);
  const value = { revision, isConfigured, status };
  return (
    <RealtimeContext.Provider value={value}>
      {!isConfigured ? <ConnectionBanner /> : null}
      {children}
      <ToastHost />
    </RealtimeContext.Provider>
  );
}

export function useRealtime(): RealtimeContextValue {
  return useContext(RealtimeContext);
}

function ConnectionBanner() {
  return (
    <div className="connection-banner" role="status">
      <span className="connection-banner__dot" aria-hidden="true" />
      <span>
        <strong>Preview mode</strong> — the live service is not connected.
        Screens show their empty default states until{" "}
        <code>NEXT_PUBLIC_CONVEX_URL</code> is configured.
      </span>
    </div>
  );
}
