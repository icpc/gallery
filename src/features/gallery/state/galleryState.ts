import type { GalleryFilterState } from "@/types/gallery";

export function parseGallerySearchParams(
  searchParams: URLSearchParams,
  lastYear: string,
  defaultEvent: string,
): GalleryFilterState {
  const fullscreenPhotoId = searchParams.get("photo");
  const albumSlideshowEnabled = searchParams.has("slideshow");
  const slideShow =
    fullscreenPhotoId !== null && searchParams.get("slideshow") === "true";

  const rawSpeed = searchParams.get("slideshowSpeed");
  const parsedSpeed = rawSpeed ? Number.parseFloat(rawSpeed) : Number.NaN;
  const slideshowSpeed =
    !Number.isNaN(parsedSpeed) && parsedSpeed > 0 ? parsedSpeed : undefined;

  if (searchParams.has("query")) {
    return {
      year: null,
      event: null,
      team: null,
      person: null,
      text: searchParams.get("query") || "",
      fullscreenPhotoId,
      slideShow,
      albumSlideshowEnabled,
      slideshowSeed: null,
      slideshowSpeed,
    };
  }

  const year = searchParams.get("album") || lastYear;
  const eventParam = searchParams.get("event");
  const team = eventParam === null ? searchParams.get("team") : null;
  const person =
    eventParam === null && team === null ? searchParams.get("person") : null;
  const event =
    eventParam ?? (team === null && person === null ? defaultEvent : null);

  const rawSeed = searchParams.get("slideshowSeed");
  const seed =
    rawSeed !== null && /^\d{1,10}$/.test(rawSeed)
      ? Number(rawSeed)
      : Number.NaN;

  return {
    year,
    event,
    team,
    person,
    text: null,
    fullscreenPhotoId,
    slideShow,
    albumSlideshowEnabled,
    slideshowSeed:
      fullscreenPhotoId !== null && seed <= 0xffffffff ? seed : null,
    slideshowSpeed,
  };
}

export function serializeGallerySearchParams(
  data: GalleryFilterState,
  extraParams?: URLSearchParams,
): URLSearchParams {
  const params = new URLSearchParams();

  if (data.year != null) params.set("album", data.year);
  if (data.event != null) params.set("event", data.event);
  if (data.person != null) params.set("person", data.person);
  if (data.team != null) params.set("team", data.team);
  if (data.text != null) params.set("query", data.text);
  if (data.fullscreenPhotoId != null && data.slideShow) {
    params.set("slideshow", "true");
  } else if (data.albumSlideshowEnabled) {
    params.set("slideshow", "");
  }
  if (data.fullscreenPhotoId != null) {
    params.set("photo", data.fullscreenPhotoId);
    if (data.year !== null && data.slideshowSeed !== null) {
      params.set("slideshowSeed", String(data.slideshowSeed));
    }
  }
  if (data.slideshowSpeed != null && data.slideshowSpeed > 0) {
    params.set("slideshowSpeed", String(data.slideshowSpeed));
  }

  if (extraParams) {
    for (const preservedKey of ["suggest", "settings"]) {
      const value = extraParams.get(preservedKey);
      if (value !== null) {
        params.set(preservedKey, value);
      }
    }
  }

  return params;
}

export function selectGalleryPhoto(
  state: GalleryFilterState,
  fullscreenPhotoId: string | null,
): GalleryFilterState {
  return {
    ...state,
    fullscreenPhotoId,
    slideShow: false,
    slideshowSeed: null,
  };
}

function attachYearIfNull(
  state: GalleryFilterState,
  lastYear: string,
): GalleryFilterState {
  return state.year === null ? { ...state, year: lastYear } : state;
}

export function selectYear(
  prev: GalleryFilterState,
  year: string,
): GalleryFilterState {
  return {
    ...selectGalleryPhoto(prev, null),
    year,
    event: null,
    text: null,
    person: null,
    team: null,
  };
}

export function selectText(
  prev: GalleryFilterState,
  text: string,
): GalleryFilterState {
  return {
    ...selectGalleryPhoto(prev, null),
    year: null,
    event: null,
    text,
    person: null,
    team: null,
  };
}

export function selectEvent(
  prev: GalleryFilterState,
  event: string,
  lastYear: string,
): GalleryFilterState {
  return attachYearIfNull(
    {
      ...selectGalleryPhoto(prev, null),
      event,
      text: null,
      person: null,
      team: null,
    },
    lastYear,
  );
}

export function selectTeam(
  prev: GalleryFilterState,
  team: string,
  lastYear: string,
): GalleryFilterState {
  return attachYearIfNull(
    {
      ...selectGalleryPhoto(prev, null),
      event: null,
      text: null,
      person: null,
      team,
    },
    lastYear,
  );
}

export function selectPerson(
  prev: GalleryFilterState,
  person: string,
  lastYear: string,
): GalleryFilterState {
  return attachYearIfNull(
    {
      ...selectGalleryPhoto(prev, null),
      event: null,
      text: null,
      person,
      team: null,
    },
    lastYear,
  );
}
