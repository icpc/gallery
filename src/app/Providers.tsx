import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import type { FC, ReactNode } from "react";
import { BrowserRouter } from "react-router";
import { invalidateRestoredQueries } from "@/app/queryCachePolicy";
import { queryClient, queryPersistOptions } from "@/app/queryClient";
import { GalleryProvider } from "@/features/gallery/state/GalleryContext";
import { GalleryPhotosProvider } from "@/features/gallery/state/GalleryPhotosContext";
import { PhotoInfoProvider } from "@/features/viewer/state/PhotoInfoContext";
import { ErrorBoundary } from "@/shared/components/ErrorBoundary";
import { NotificationProvider } from "@/shared/components/NotificationProvider";

function handlePersistRestoreSuccess(): void {
  invalidateRestoredQueries(queryClient);
}

export const Providers: FC<{ children: ReactNode }> = ({ children }) => (
  <ErrorBoundary>
    <BrowserRouter>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={queryPersistOptions}
        onSuccess={handlePersistRestoreSuccess}
      >
        <NotificationProvider>
          <GalleryProvider>
            <GalleryPhotosProvider>
              <PhotoInfoProvider>{children}</PhotoInfoProvider>
            </GalleryPhotosProvider>
          </GalleryProvider>
        </NotificationProvider>
      </PersistQueryClientProvider>
    </BrowserRouter>
  </ErrorBoundary>
);
