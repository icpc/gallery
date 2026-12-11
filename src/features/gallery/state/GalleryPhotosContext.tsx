import { createContext, type ReactNode, useContext, useMemo } from "react";
import { usePhotoLoader } from "@/features/gallery/hooks/usePhotoLoader";
import type {
  GalleryPhotoItem,
  GallerySequence,
} from "@/features/gallery/utils/gallerySections";
import { shufflePhotoItems } from "@/features/gallery/utils/navigationHelpers";
import { useGallery } from "./GalleryContext";

interface GalleryPhotos {
  sequence: GallerySequence;
  viewerItems: readonly GalleryPhotoItem[];
  isLoading: boolean;
  error: Error | null;
  startAlbumSlideshow?: () => void;
}

const GalleryPhotosContext = createContext<GalleryPhotos | null>(null);

export function GalleryPhotosProvider({ children }: { children: ReactNode }) {
  const { data, startShuffledSlideshow } = useGallery();
  const { sequence, albumSlideshowItems, isLoading, error } = usePhotoLoader();
  const { slideshowSeed } = data;
  const viewerItems = useMemo(
    () =>
      slideshowSeed === null
        ? sequence.items
        : shufflePhotoItems(albumSlideshowItems, slideshowSeed),
    [sequence.items, albumSlideshowItems, slideshowSeed],
  );
  const value = useMemo<GalleryPhotos>(() => {
    function startAlbumSlideshow() {
      const seed = Math.floor(Math.random() * 2 ** 32);
      const first = shufflePhotoItems(albumSlideshowItems, seed)[0];
      if (first) startShuffledSlideshow(first.photo.id, seed);
    }
    return {
      sequence,
      viewerItems,
      isLoading,
      error,
      startAlbumSlideshow: albumSlideshowItems.length
        ? startAlbumSlideshow
        : undefined,
    };
  }, [
    sequence,
    viewerItems,
    isLoading,
    error,
    albumSlideshowItems,
    startShuffledSlideshow,
  ]);

  return (
    <GalleryPhotosContext.Provider value={value}>
      {children}
    </GalleryPhotosContext.Provider>
  );
}

export function useGalleryPhotos(): GalleryPhotos {
  const photos = useContext(GalleryPhotosContext);
  if (!photos)
    throw new Error(
      "useGalleryPhotos must be called within GalleryPhotosProvider",
    );
  return photos;
}
