import { Box } from "@mui/material";
import { useLayoutEffect, useRef } from "react";
import { buildCandidateUrls } from "@/features/viewer/utils/imageSources";
import { presentSlide } from "@/features/viewer/utils/presentSlide";
import type { Photo } from "@/types/gallery";

export function SlideshowFrames({
  photo,
  onReadyChange,
}: {
  photo: Photo;
  onReadyChange: (ready: boolean) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    onReadyChange(false);
    const controller = new AbortController();
    const image = new Image();
    image.alt = `Gallery item ${photo.id}`;
    image.draggable = false;
    image.decoding = "async";

    void presentSlide(
      stage,
      image,
      buildCandidateUrls(photo),
      controller.signal,
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    ).then(() => {
      if (!controller.signal.aborted) onReadyChange(true);
    });
    return () => controller.abort();
  }, [photo, onReadyChange]);

  return (
    <Box
      ref={stageRef}
      sx={{
        position: "absolute",
        inset: 0,
        "& > img": {
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          backgroundColor: "black",
        },
      }}
    />
  );
}
