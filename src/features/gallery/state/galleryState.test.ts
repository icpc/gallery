import { describe, expect, it } from "bun:test";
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

describe("galleryState", () => {
  it("parses default album, event, photo, and slideshow params directly from URLSearchParams", () => {
    const parsed = parseGallerySearchParams(
      new URLSearchParams(
        "album=2025&photo=42&slideshow=true&slideshowSpeed=3.5",
      ),
      "2026",
      "Photo Tour",
    );
    expect(parsed).toEqual({
      year: "2025",
      event: "Photo Tour",
      team: null,
      person: null,
      text: null,
      fullscreenPhotoId: "42",
      slideShow: true,
      albumSlideshowEnabled: true,
      slideshowSeed: null,
      slideshowSpeed: 3.5,
    });
  });

  it("falls back to lastYear and defaultEvent when URL has no params", () => {
    const parsed = parseGallerySearchParams(
      new URLSearchParams(),
      "2026",
      "Photo Tour",
    );
    expect(parsed.year).toBe("2026");
    expect(parsed.event).toBe("Photo Tour");
    expect(parsed.albumSlideshowEnabled).toBe(false);
  });

  it("clears year when query param is present", () => {
    const parsed = parseGallerySearchParams(
      new URLSearchParams("query=MIT"),
      "2026",
      "Photo Tour",
    );
    expect(parsed.text).toBe("MIT");
    expect(parsed.year).toBeNull();
    expect(parsed.event).toBeNull();
  });

  it("serializes state and preserves suggest/settings params", () => {
    const base = {
      ...parseGallerySearchParams(new URLSearchParams(), "2025", "Photo Tour"),
      event: "Opening Ceremony",
      fullscreenPhotoId: "99",
      slideshowSpeed: 4,
    };
    const serialized = serializeGallerySearchParams(
      base,
      new URLSearchParams("suggest=abc123&settings=true"),
    );
    expect(Object.fromEntries(serialized.entries())).toEqual({
      album: "2025",
      event: "Opening Ceremony",
      photo: "99",
      slideshowSpeed: "4",
      suggest: "abc123",
      settings: "true",
    });
  });

  it("reattaches default year when selecting event/team/person from search mode", () => {
    const initial = parseGallerySearchParams(
      new URLSearchParams(),
      "2025",
      "Photo Tour",
    );
    const searchState = selectText(initial, "baku");
    expect(searchState.year).toBeNull();

    expect(selectEvent(searchState, "Awards", "2025")).toMatchObject({
      year: "2025",
      event: "Awards",
      text: null,
    });
    expect(selectTeam(searchState, "MIT", "2025")).toMatchObject({
      year: "2025",
      team: "MIT",
      text: null,
    });
    expect(selectPerson(searchState, "Jane", "2025")).toMatchObject({
      year: "2025",
      person: "Jane",
      text: null,
    });
    expect(selectYear(searchState, "2024")).toMatchObject({
      year: "2024",
      event: null,
      text: null,
    });
  });

  it.each(["slideshow", "slideshow=false", "slideshow=true"])(
    "keeps the shuffle button available after changing years with %s",
    (query) => {
      const params = new URLSearchParams(query);
      const state = parseGallerySearchParams(params, "2025", "Photo Tour");
      expect(state.albumSlideshowEnabled).toBe(true);
      const next = serializeGallerySearchParams(selectYear(state, "2024"));
      expect(next.has("slideshow")).toBe(true);
      expect(next.get("slideshow")).not.toBe("true");
    },
  );

  it("preserves the shuffle order in the URL when pausing the slideshow", () => {
    const playing = parseGallerySearchParams(
      new URLSearchParams(
        "album=2025&team=MIT&photo=42&slideshow=true&slideshowSeed=0",
      ),
      "2026",
      "Photo Tour",
    );
    expect(playing.event).toBeNull();
    expect(playing.slideShow).toBe(true);
    expect(playing.slideshowSeed).toBe(0);

    const paused = serializeGallerySearchParams({
      ...playing,
      slideShow: false,
    });
    expect(paused.get("team")).toBe("MIT");
    expect(paused.get("slideshow")).toBe("");
    expect(paused.get("slideshowSeed")).toBe("0");
    expect(
      parseGallerySearchParams(paused, "2026", "Photo Tour").slideshowSeed,
    ).toBe(0);
  });

  it("ignores a shuffle seed without an album photo or outside the seed range", () => {
    for (const query of [
      "slideshowSeed=42",
      "query=Awards&photo=42&slideshowSeed=42",
      "event=Awards&photo=42&slideshowSeed=4294967296",
      "event=Awards&photo=42&slideshowSeed=-1",
    ]) {
      expect(
        parseGallerySearchParams(
          new URLSearchParams(query),
          "2026",
          "Photo Tour",
        ).slideshowSeed,
      ).toBeNull();
    }
  });

  it("opens a grid photo in gallery order even from a stale shuffled link", () => {
    const staleLink = parseGallerySearchParams(
      new URLSearchParams("photo=missing&slideshow=true&slideshowSeed=42"),
      "2025",
      "Photo Tour",
    );
    const next = serializeGallerySearchParams(
      selectGalleryPhoto(staleLink, "tile"),
    );
    expect(next.get("photo")).toBe("tile");
    expect(next.has("slideshowSeed")).toBe(false);
    expect(next.get("slideshow")).toBe("");
  });

  it("resets shuffle when closing the viewer or selecting any filter", () => {
    const viewingPhoto = {
      ...parseGallerySearchParams(new URLSearchParams(), "2025", "Photo Tour"),
      fullscreenPhotoId: "12345",
      slideShow: true,
      slideshowSeed: 42,
    };

    for (const next of [
      selectGalleryPhoto(viewingPhoto, null),
      selectYear(viewingPhoto, "2024"),
      selectEvent(viewingPhoto, "Awards", "2025"),
      selectTeam(viewingPhoto, "MIT", "2025"),
      selectPerson(viewingPhoto, "Bill Poucher", "2025"),
      selectText(viewingPhoto, "baku"),
    ]) {
      expect(next.fullscreenPhotoId).toBeNull();
      expect(next.slideShow).toBe(false);
      expect(next.slideshowSeed).toBeNull();
    }
  });
});
