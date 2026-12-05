import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { QueryClient } from "@tanstack/react-query";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import { apiKey, UNIQUE_CONTEST_KEY } from "@/config/gallery";
import {
  DEFAULT_GC_TIME_MS,
  DEFAULT_STALE_TIME_MS,
  shouldDehydrateGalleryQuery,
} from "./queryCachePolicy";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: DEFAULT_STALE_TIME_MS,
      gcTime: DEFAULT_GC_TIME_MS,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

export const queryPersister = createSyncStoragePersister({
  storage: window.localStorage,
  key: `icpc-gallery-query+${apiKey}+${UNIQUE_CONTEST_KEY}`,
});

export const queryPersistOptions: PersistQueryClientProviderProps["persistOptions"] =
  {
    persister: queryPersister,
    buster: __BUILD_ID__,
    dehydrateOptions: {
      shouldDehydrateQuery: shouldDehydrateGalleryQuery,
    },
  };
