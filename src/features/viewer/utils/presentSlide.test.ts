import { describe, expect, it, mock } from "bun:test";
import { presentSlide } from "./presentSlide";

function setup() {
  const decoded = Promise.withResolvers<void>();
  const faded = Promise.withResolvers<void>();
  const previous = { remove: mock() };
  const stage = { lastElementChild: previous, append: mock() };
  const image = {
    src: "",
    decode: mock(() => decoded.promise),
    animate: mock(() => ({ finished: faded.promise })),
  };
  const controller = new AbortController();
  const present = (reduceMotion = false) =>
    presentSlide(
      stage as unknown as HTMLElement,
      image as unknown as HTMLImageElement,
      ["full", "smaller"],
      controller.signal,
      reduceMotion,
    );
  return { present, decoded, faded, previous, stage, image, controller };
}

describe("slideshow dissolve", () => {
  it("keeps the previous frame through decoding and the 500ms fade", async () => {
    const { present, decoded, faded, previous, stage, image } = setup();
    const done = present();
    expect(stage.append).not.toHaveBeenCalled();
    expect(previous.remove).not.toHaveBeenCalled();

    decoded.resolve();
    await Promise.resolve();
    expect(stage.append).toHaveBeenCalledWith(image);
    expect(image.animate).toHaveBeenCalledWith(
      [{ opacity: 0 }, { opacity: 1 }],
      500,
    );
    expect(previous.remove).not.toHaveBeenCalled();

    faded.resolve();
    await done;
    expect(previous.remove).toHaveBeenCalledTimes(1);
  });

  it("ignores a late decode after navigation", async () => {
    const { present, decoded, controller, stage, previous } = setup();
    const done = present();
    controller.abort();
    decoded.resolve();
    await done;
    expect(stage.append).not.toHaveBeenCalled();
    expect(previous.remove).not.toHaveBeenCalled();
  });

  it("replaces the decoded frame immediately with reduced motion", async () => {
    const { present, decoded, faded, stage, image, previous } = setup();
    const done = present(true);
    decoded.resolve();
    faded.resolve();
    await done;
    expect(stage.append).toHaveBeenCalledWith(image);
    expect(image.animate).not.toHaveBeenCalled();
    expect(previous.remove).toHaveBeenCalledTimes(1);
  });

  it("tries the smaller source and keeps the previous frame if both fail", async () => {
    const { present, decoded, image, stage, previous } = setup();
    const done = present();
    decoded.reject(new Error("unavailable"));
    await done;
    expect(image.src).toBe("smaller");
    expect(image.decode).toHaveBeenCalledTimes(2);
    expect(stage.append).not.toHaveBeenCalled();
    expect(previous.remove).not.toHaveBeenCalled();
  });
});
