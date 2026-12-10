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
      staleTime: config.provider?.cacheTime,
    },
  },
});

// Seed the build-time snapshot, dated when it was fetched. Hybrid pages render it
// immediately and refetch only once it is older than the provider's cacheTime.
// A newer copy in localStorage still wins when it is restored.
if (buildSnapshot) {
  queryClient.setQueryData(SNAPSHOT_QUERY_KEY, buildSnapshot, {
    updatedAt: Date.parse(buildSnapshot.generatedAt),
  });
}

const persister = config.provider
  ? createSyncStoragePersister({ storage: window.localStorage })
  : undefined;

export const DataProvider: React.FC<{
  children: ReactNode | ReactNode[] | null;
}> = ({ children }) => {
  // Static pages never fetch, so there is nothing worth persisting.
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
