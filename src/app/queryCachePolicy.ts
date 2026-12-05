import {
  defaultShouldDehydrateQuery,
  type Query,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";

/**
 * Within a single page session, cached Flickr responses stay fresh for 30
 * minutes so switching filters, tabs, or years does not burn Flickr API quota.
 */
export const DEFAULT_STALE_TIME_MS = 30 * 60 * 1000;

/**
 * Keep persisted albums in localStorage for up to 7 days for instant 0-RTT
 * initial paint on return visits before background revalidation completes.
 */
export const DEFAULT_GC_TIME_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Static bundled filter lists loaded from local Vite chunks (`@data/*.event`,
 * `@data/*.people`, `@data/*.team`). Persisting them in localStorage gives no
 * speed benefit and would serve stale filter lists after a new deploy.
 */
const STATIC_QUERY_PREFIXES = new Set<string>(["events", "people", "teams"]);

export function shouldPersistQueryKey(queryKey: QueryKey): boolean {
  const prefix = queryKey[0];
  return typeof prefix !== "string" || !STATIC_QUERY_PREFIXES.has(prefix);
}

export function shouldDehydrateGalleryQuery(query: Query): boolean {
  return (
    defaultShouldDehydrateQuery(query) && shouldPersistQueryKey(query.queryKey)
  );
}

/**
 * Marks all queries restored from localStorage as invalidated without
 * immediately triggering refetches for inactive queries. This preserves instant
 * 0-RTT rendering from cache while ensuring the active album revalidates once
 * in the background on every page load / reload (and any other visited album
 * revalidates once when first opened in the session).
 */
export function invalidateRestoredQueries(client: QueryClient): void {
  void client.invalidateQueries({ refetchType: "none" });
}
