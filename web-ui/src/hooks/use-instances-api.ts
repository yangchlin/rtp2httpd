import { useCallback } from "react";
import { buildStatusPath } from "../lib/url";
import type { ManagedInstance, ManagedInstancesResponse } from "../types";

export function useInstancesApi() {
  const fetchInstances = useCallback(async () => {
    const response = await fetch(buildStatusPath("/api/instances"), { cache: "no-store" });
    const data = (await response.json().catch(() => undefined)) as ManagedInstancesResponse | undefined;
    if (!response.ok || !data?.success) {
      throw new Error(data?.error ?? `Request failed with status ${response.status}`);
    }
    return data;
  }, []);

  const saveInstance = useCallback(async (instance: ManagedInstance) => {
    const body = new URLSearchParams({
      enabled: instance.enabled ? "1" : "0",
      listen_host: instance.listenHost,
      listen_port: String(instance.listenPort),
      upstream_interface: instance.upstreamInterface,
      external_m3u: instance.externalM3u,
      external_m3u_update_interval: String(instance.externalM3uUpdateInterval),
      r2h_token: instance.r2hToken,
      verbosity: String(instance.verbosity),
      maxclients: String(instance.maxclients),
      workers: String(instance.workers),
      buffer_pool_max_size: String(instance.bufferPoolMaxSize),
      udp_rcvbuf_size: String(instance.udpRcvbufSize),
      mcast_rejoin_interval: String(instance.mcastRejoinInterval),
    });
    const response = await fetch(buildStatusPath(`/api/instances/${instance.slot}`), {
      method: "PUT",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      // http_parse_query_param URL-decodes values but does not treat '+' as a space.
      body: body.toString().replace(/\+/g, "%20"),
    });
    const data = await response.json().catch(() => undefined);
    if (!response.ok) {
      throw new Error(data?.error ?? `Request failed with status ${response.status}`);
    }
  }, []);

  return { fetchInstances, saveInstance };
}
