"use client";

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { ToastHost } from "@/hooks/use-toast";
import { isLiveBackendConfigured } from "@/lib/api/client";
import type {
  ChannelName,
  ChannelPayloads,
  RealtimeClient,
  RealtimeStatus,
} from "./channels";

interface RealtimeContextValue {
  client: RealtimeClient;
  status: RealtimeStatus;
  isConfigured: boolean;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  status: "unconfigured",
  isConfigured: false,
  client: {
    status: "unconfigured",
    subscribe: () => () => {},
  },
});

/**
 * Convex provider boundary.
 *
 * While NEXT_PUBLIC_CONVEX_URL is unset (the current handoff state) this
 * renders children untouched and exposes an `unconfigured` realtime status.
 * Once the deployment exists, wrap the tree in `<ConvexProvider client={...}>`
 * inside this component and implement `RealtimeClient` on top of
 * `useQuery`/`useMutation`. No page or component imports `convex/react`.
 */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const isConfigured = isLiveBackendConfigured();

  const value = useMemo<RealtimeContextValue>(() => {
    const status: RealtimeStatus = isConfigured
      ? "connecting"
      : "unconfigured";

    return {
      status,
      isConfigured,
      client: {
        status,
        // INTEGRATION POINT: register Convex query watchers and return their
        // unsubscribe handles.
        subscribe: <K extends ChannelName>(
          _channel: K,
          _handler: (payload: ChannelPayloads[K]) => void,
        ) => () => {},
      },
    };
  }, [isConfigured]);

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
        <strong>Preview mode</strong> — the live service is not connected. Screens
        show their empty default states until <code>NEXT_PUBLIC_CONVEX_URL</code>{" "}
        is configured.
      </span>
    </div>
  );
}
