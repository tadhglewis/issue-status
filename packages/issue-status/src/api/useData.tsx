import { useQuery } from "@tanstack/react-query";
import config, { buildSnapshot } from "../config";
import { loadSnapshot } from "./snapshot";

export const SNAPSHOT_QUERY_KEY = ["snapshot"];

export const useData = () => {
  const { provider } = config;

  const query = useQuery({
    queryKey: SNAPSHOT_QUERY_KEY,
    queryFn: ({ signal }) =>
      loadSnapshot(provider!, { runtime: "browser", env: {}, signal }),
    // In static mode there is no provider: the build-time snapshot is all there is.
    enabled: Boolean(provider),
    // With build-time data to fall back on, don't keep visitors waiting on retries.
    retry: buildSnapshot ? 1 : 3,
  });

  // Hybrid pages show build-time data that is older than the cache time only when
  // the live fetch fails, and say so.
  const fallback = query.isError && !query.data ? buildSnapshot : undefined;
  const snapshot = query.data ?? fallback;

  if (query.isLoading && !snapshot) {
    return {
      loading: true as const,
      components: undefined,
      incidents: undefined,
      historicalIncidents: undefined,
      generatedAt: undefined,
      fallback: false,
    };
  }

  const incidents = snapshot?.incidents ?? [];

  return {
    loading: false as const,
    components: snapshot?.components ?? [],
    incidents: incidents.filter((incident) => incident.active),
    historicalIncidents: incidents.filter((incident) => !incident.active),
    /** When the data shown was read from the provider. */
    generatedAt: snapshot?.generatedAt,
    /** Whether the live fetch failed and build-time data is shown instead. */
    fallback: Boolean(fallback),
  };
};
