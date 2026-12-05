import { describe, expect, it } from "bun:test";
import { dehydrate, hydrate, QueryClient } from "@tanstack/react-query";
import {
  DEFAULT_GC_TIME_MS,
  DEFAULT_STALE_TIME_MS,
  invalidateRestoredQueries,
  shouldDehydrateGalleryQuery,
  shouldPersistQueryKey,
} from "./queryCachePolicy";

function createTestClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME_MS,
        gcTime: DEFAULT_GC_TIME_MS,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: false,
      },
    },
  });
}

describe("queryCachePolicy", () => {
  it("excludes static bundled filter lists from persistence while keeping Flickr queries", () => {
    expect(shouldPersistQueryKey(["events", "2026"])).toBe(false);
    expect(shouldPersistQueryKey(["people", "2026"])).toBe(false);
    expect(shouldPersistQueryKey(["teams", "2026"])).toBe(false);

    expect(shouldPersistQueryKey(["photos", "photoset", "123", "page1"])).toBe(
      true,
    );
    expect(shouldPersistQueryKey(["photos", "search", "albumWF", "bill"])).toBe(
      true,
    );
    expect(shouldPersistQueryKey(["photoInfo", "999"])).toBe(true);
  });

  it("dehydrates only successful non-static queries", async () => {
    const client = createTestClient();

    client.setQueryData(["events", "2026"], ["Opening Ceremony"]);
    client.setQueryData(["people", "2026"], ["Bill Poucher"]);
    client.setQueryData(["teams", "2026"], ["MIT"]);
    client.setQueryData(["photos", "photoset", "123", "page1"], {
      photos: [{ id: "1", tags: "" }],
      totalPages: 1,
    });
    client.setQueryData(["photoInfo", "1"], { stat: "ok" });

    try {
      await client.fetchQuery({
        queryKey: ["photos", "photoset", "broken", "page1"],
        queryFn: async () => {
          throw new Error("network failure");
        },
      });
    } catch {
      // Expected failure so the query remains in error status
    }

    const dehydrated = dehydrate(client, {
      shouldDehydrateQuery: shouldDehydrateGalleryQuery,
    });

    const persistedKeys = dehydrated.queries.map((q) => q.queryKey);
    expect(persistedKeys).toEqual([
      ["photos", "photoset", "123", "page1"],
      ["photoInfo", "1"],
    ]);
  });

  it("keeps restored data for instant paint, revalidates once on first access, then serves from session cache", async () => {
    const originalClient = createTestClient();
    const queryKey = ["photos", "photoset", "123", "page1"] as const;

    originalClient.setQueryData(queryKey, {
      photos: [{ id: "old", tags: "" }],
      totalPages: 1,
    });

    const snapshot = dehydrate(originalClient, {
      shouldDehydrateQuery: shouldDehydrateGalleryQuery,
    });

    const restoredClient = createTestClient();
    hydrate(restoredClient, snapshot);
    invalidateRestoredQueries(restoredClient);

    // Cached album is still immediately readable for 0-RTT render
    expect(restoredClient.getQueryData(queryKey)).toEqual({
      photos: [{ id: "old", tags: "" }],
      totalPages: 1,
    });

    const restoredQuery = restoredClient.getQueryCache().find({ queryKey });
    expect(restoredQuery?.isStaleByTime(DEFAULT_STALE_TIME_MS)).toBe(true);

    let fetchCount = 0;
    const fetchLatest = async () => {
      fetchCount += 1;
      return {
        photos: [
          { id: "old", tags: "" },
          { id: "new", tags: "" },
        ],
        totalPages: 1,
      };
    };

    // First access after reload fetches fresh album updates once
    const firstResult = await restoredClient.fetchQuery({
      queryKey,
      queryFn: fetchLatest,
    });
    expect(fetchCount).toBe(1);
    expect(firstResult.photos).toHaveLength(2);
    expect(restoredQuery?.isStaleByTime(DEFAULT_STALE_TIME_MS)).toBe(false);

    // Subsequent accesses within staleTime hit memory cache with zero API calls
    const secondResult = await restoredClient.fetchQuery({
      queryKey,
      queryFn: fetchLatest,
    });
    expect(fetchCount).toBe(1);
    expect(secondResult.photos).toHaveLength(2);
  });
});
