import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { type ReactNode } from "react";
import config, { buildSnapshot } from "../config";
import { SNAPSHOT_QUERY_KEY } from "./useData";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: config.provider?.cacheTime,
      // Static pages were just handed their data, so wait an interval before checking again.
      staleTime: config.provider
        ? config.provider.cacheTime
        : config.refreshInterval,
    },
  },
});

// Static pages start from the snapshot in the HTML.
if (buildSnapshot) {
  queryClient.setQueryData(SNAPSHOT_QUERY_KEY, buildSnapshot);
}

const persister = config.provider
  ? createSyncStoragePersister({ storage: window.localStorage })
  : undefined;

export const DataProvider: React.FC<{
  children: ReactNode | ReactNode[] | null;
}> = ({ children }) => {
  // Static pages always arrive with data, so there is nothing worth persisting.
  if (!persister) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        // Drops caches written in an older data shape.
        buster: "snapshot-v1",
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
};
