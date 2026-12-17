import type { ConvexClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

import type {
  RealtimeClient,
  RealtimeStatus,
  ChannelName,
  ChannelPayloads,
} from "./channels";
export function watch(
  client: ConvexClient,
  key: string,
  update: (v: unknown) => void,
  fail: (e: Error) => void,
) {
  const receive = (data: { serverTime: string }) => {
    update(data);
  };
  if (key === "locations")
    return client.onUpdate(
      api.student.getLocationSummaries,
      {},
      (data) => {
        update(data.summaries);
      },
      fail,
    );
  if (key.startsWith("student:me"))
    return client.onUpdate(api.student.getMeRequest, {}, receive, fail);
  if (key === "driver:me")
    return client.onUpdate(api.driver.dashboard, {}, receive, fail);
  if (key === "admin:overview")
    return client.onUpdate(api.admin.overview, {}, receive, fail);
  const [, name, ...filters] = key.split(":");
  const lists = {
    requests: api.admin.requests,
    drivers: api.admin.drivers,
    assignments: api.admin.assignments,
    activity: api.admin.activity,
  };
  if (!key.startsWith("admin:") || !Object.hasOwn(lists, name)) {
    fail(new Error("Unsupported live query"));
    return () => {};
  }
  return client.onUpdate(
    lists[name as keyof typeof lists],
    { filters: JSON.parse(filters.join(":")) },
    receive,
    fail,
  );
}
export function channels(
  client: ConvexClient | null,
  status: RealtimeStatus,
): RealtimeClient {
  return {
    status,
    subscribe<K extends ChannelName>(
      channel: K,
      handler: (value: ChannelPayloads[K]) => void,
    ) {
      if (!client) return () => {};
      const send = (data: unknown) => handler(data as ChannelPayloads[K]);
      if (channel === "student:me")
        return client.onUpdate(api.student.getMeRequest, {}, (x) =>
          send({
            serverTime: x.serverTime,
            request: x.state === "active" ? x.request : null,
            summary: x.state === "active" ? x.summary : null,
          }),
        );
      if (channel === "driver:me")
        return client.onUpdate(api.driver.dashboard, {}, send);
      if (channel === "admin:live")
        return client.onUpdate(api.admin.overview, {}, (overview) =>
          send({ overview }),
        );
      return client.onUpdate(api.student.getLocationSummaries, {}, (x) =>
        send(x.summaries.find((r) => channel === "location:" + r.pointId)),
      );
    },
  };
}
