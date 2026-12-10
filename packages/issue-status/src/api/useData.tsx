import { useQuery } from "@tanstack/react-query";
import config from "../config";
import { loadSnapshot } from "./snapshot";

export const SNAPSHOT_QUERY_KEY = ["snapshot"];

export const useData = () => {
  const { provider } = config;

  const { data, isLoading } = useQuery({
    queryKey: SNAPSHOT_QUERY_KEY,
    queryFn: ({ signal }) =>
      loadSnapshot(provider!, { runtime: "browser", env: {}, signal }),
    // In static mode there is no provider: the build-time snapshot is all there is.
    enabled: Boolean(provider),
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
