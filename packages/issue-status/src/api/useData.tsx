import { useQuery } from "@tanstack/react-query";
import config, { buildSnapshot } from "../config";
import { loadSnapshot, parseSnapshot } from "./snapshot";
import type { StatusSnapshot } from "./types";

export const SNAPSHOT_QUERY_KEY = ["snapshot"];

/** Reads the `status.json` published next to a static page. */
const fetchPublished = async (
  current: StatusSnapshot | undefined,
  signal: AbortSignal,
): Promise<StatusSnapshot> => {
  const response = await fetch(
    config.statusUrl ?? `${import.meta.env.BASE_URL}status.json`,
    {
      cache: "no-cache",
      signal,
    },
  );
  if (!response.ok) {
    throw new Error(`Couldn't refresh the status: ${response.status}`);
  }

  const next = parseSnapshot(await response.json());
  // A CDN can still serve an older copy: never step back in time.
  return current &&
    Date.parse(next.generatedAt) < Date.parse(current.generatedAt)
    ? current
    : next;
};

export const useData = () => {
  const { provider, refreshInterval } = config;

  const { data, isLoading } = useQuery({
    queryKey: SNAPSHOT_QUERY_KEY,
    queryFn: ({ signal, client }) =>
      provider
        ? loadSnapshot(provider, { runtime: "browser", env: {}, signal })
        : fetchPublished(
            client.getQueryData<StatusSnapshot>(SNAPSHOT_QUERY_KEY) ??
              buildSnapshot,
            signal,
          ),
    // Static pages have no provider, and only fetch if they were told to refresh.
    enabled: Boolean(provider ?? refreshInterval),
    refetchInterval: refreshInterval,
  });

  if (isLoading) {
    return {
      loading: true as const,
      components: undefined,
      incidents: undefined,
      historicalIncidents: undefined,
      generatedAt: undefined,
    };
  }

  const incidents = data?.incidents ?? [];

  return {
    loading: false as const,
    components: data?.components ?? [],
    incidents: incidents.filter((incident) => incident.active),
    historicalIncidents: incidents.filter((incident) => !incident.active),
    /** When the data shown was read from the provider. */
    generatedAt: data?.generatedAt,
  };
};
