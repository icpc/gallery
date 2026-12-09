import { Typography } from "@mui/material";
import { type FC, lazy, Suspense, useEffect, useRef } from "react";
import { useGalleryNavigation } from "@/features/gallery/hooks/useGalleryNavigation";
import { useImagePreload } from "@/features/gallery/hooks/useImagePreload";
import { useGallery } from "@/features/gallery/state/GalleryContext";
import { useGalleryPhotos } from "@/features/gallery/state/GalleryPhotosContext";
import { PhotoGallery } from "./PhotoGallery";

import "../styles/GalleryBody.css";

const LazyPhotoViewer = lazy(() =>
  import("@/features/viewer/components/PhotoViewer").then((mod) => ({
    default: mod.PhotoViewer,
  })),
);

export const GalleryBody: FC = () => {
  const { data, desktop, mobile, setIsOpenMenu } = useGallery();
  const { sequence, viewerItems, isLoading, error } = useGalleryPhotos();
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const {
    activeIndex,
    activePhoto,
    prevPhoto,
    nextPhoto,
    totalCount,
    hasPrev,
    hasNext,
    openItem,
    closeViewer,
    goNext,
    goPrev,
  } = useGalleryNavigation(viewerItems);

  useImagePreload(viewerItems, activeIndex);

  useEffect(() => {
    if (!mobile) return;
    const bodyElement = bodyRef.current;
    if (!bodyElement) return;
    const handleScroll = () => setIsOpenMenu(false);
    bodyElement.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      bodyElement.removeEventListener("scroll", handleScroll);
    };
  }, [mobile, setIsOpenMenu]);

  if (isLoading) {
    return (
      <div className="body" ref={bodyRef}>
        <Typography variant="h1">Loading...</Typography>
      </div>
    );
  }

  if (error && sequence.items.length === 0) {
    return (
      <div className="body" ref={bodyRef}>
        <Typography variant="h1" color="error">
          Error: {error.message}
        </Typography>
      </div>
    );
  }

  return (
    <div className="body" ref={bodyRef}>
      {desktop && data.text && <h1 style={{ width: "100%" }}>{data.text}</h1>}
      <PhotoGallery sections={sequence.sections} onSelect={openItem} />
      {activePhoto != null && (
        <Suspense fallback={null}>
          <LazyPhotoViewer
            photo={activePhoto}
            prevPhoto={prevPhoto}
            nextPhoto={nextPhoto}
            activeIndex={activeIndex}
            totalItems={totalCount}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={goPrev}
            onNext={goNext}
            onClose={closeViewer}
          />
        </Suspense>
      )}
    </div>
  );
};
