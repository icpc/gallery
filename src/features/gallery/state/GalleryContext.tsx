import useMediaQuery from "@mui/material/useMediaQuery";
import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  type FC,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "react-router";
import {
  DEFAULT_EVENT,
  getEventData,
  getPeopleData,
  getTeamData,
  LAST_YEAR,
} from "@/config/gallery";
import type { GalleryContextValue, GalleryFilterState } from "@/types/gallery";
import {
  parseGallerySearchParams,
  selectEvent,
  selectGalleryPhoto,
  selectPerson,
  selectTeam,
  selectText,
  selectYear,
  serializeGallerySearchParams,
} from "./galleryState";

const GalleryContext = createContext<GalleryContextValue | null>(null);

export const GalleryProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const desktop = useMediaQuery("(min-width:900px)");
  const mobile = !desktop;

  const [isOpenMenu, setIsOpenMenu] = useState(desktop);

  // URL searchParams is the single source of truth so browser Back/Forward works natively.
  const data = useMemo(
    () => parseGallerySearchParams(searchParams, LAST_YEAR, DEFAULT_EVENT),
    [searchParams],
  );

  useEffect(() => {
    setIsOpenMenu(desktop);
  }, [desktop]);

  const updateState = useCallback(
    (
      updater: (prev: GalleryFilterState) => GalleryFilterState,
      replace = false,
    ) => {
      setSearchParams(
        (prevParams) => {
          const prevState = parseGallerySearchParams(
            prevParams,
            LAST_YEAR,
            DEFAULT_EVENT,
          );
          return serializeGallerySearchParams(updater(prevState), prevParams);
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  const { data: events = [] } = useQuery({
    queryKey: ["events", data.year],
    queryFn: () => getEventData(data.year),
    enabled: Boolean(data.year),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const { data: people = [] } = useQuery({
    queryKey: ["people", data.year],
    queryFn: () => getPeopleData(data.year),
    enabled: Boolean(data.year),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["teams", data.year],
    queryFn: () => getTeamData(data.year),
    enabled: Boolean(data.year),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const setYear = useCallback(
    (newYear: string) => updateState((prev) => selectYear(prev, newYear)),
    [updateState],
  );

  const setText = useCallback(
    (newText: string) => updateState((prev) => selectText(prev, newText)),
    [updateState],
  );

  const setEvent = useCallback(
    (newEvent: string) =>
      updateState((prev) => selectEvent(prev, newEvent, LAST_YEAR)),
    [updateState],
  );

  const setPerson = useCallback(
    (newPerson: string) =>
      updateState((prev) => selectPerson(prev, newPerson, LAST_YEAR)),
    [updateState],
  );

  const setTeam = useCallback(
    (newTeam: string) =>
      updateState((prev) => selectTeam(prev, newTeam, LAST_YEAR)),
    [updateState],
  );

  const selectPhoto = useCallback(
    (id: string | null) => updateState((prev) => selectGalleryPhoto(prev, id)),
    [updateState],
  );

  const navigateToPhoto = useCallback(
    (id: string) =>
      updateState((prev) => ({ ...prev, fullscreenPhotoId: id }), true),
    [updateState],
  );

  const setIsSlideShow = useCallback(
    (enabled: boolean) => {
      updateState((prev) => ({ ...prev, slideShow: enabled }), true);
    },
    [updateState],
  );

  const startShuffledSlideshow = useCallback(
    (photoId: string, seed: number) => {
      updateState((prev) => ({
        ...prev,
        fullscreenPhotoId: photoId,
        slideShow: true,
        slideshowSeed: seed,
      }));
      if (mobile) setIsOpenMenu(false);
    },
    [updateState, mobile],
  );

  const value = useMemo<GalleryContextValue>(
    () => ({
      data,
      setYear,
      setEvent,
      setText,
      setPerson,
      setTeam,
      selectPhoto,
      navigateToPhoto,
      isSlideShow: data.slideShow,
      setIsSlideShow,
      startShuffledSlideshow,
      isOpenMenu,
      setIsOpenMenu,
      desktop,
      mobile,
      events,
      people,
      teams,
    }),
    [
      data,
      setYear,
      setEvent,
      setText,
      setPerson,
      setTeam,
      selectPhoto,
      navigateToPhoto,
      setIsSlideShow,
      startShuffledSlideshow,
      isOpenMenu,
      desktop,
      mobile,
      events,
      people,
      teams,
    ],
  );

  return (
    <GalleryContext.Provider value={value}>{children}</GalleryContext.Provider>
  );
};

export function useGallery(): GalleryContextValue {
  const context = useContext(GalleryContext);
  if (!context) {
    throw new Error("useGallery must be called within GalleryProvider");
  }
  return context;
}
