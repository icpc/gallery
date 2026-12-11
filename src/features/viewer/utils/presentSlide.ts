// Keep the decoded element on screen until the next element fully covers it.
export async function presentSlide(
  stage: HTMLElement,
  image: HTMLImageElement,
  urls: readonly string[],
  signal: AbortSignal,
  reduceMotion: boolean,
): Promise<void> {
  for (const url of urls) {
    if (signal.aborted) return;
    image.src = url;
    try {
      await image.decode();
    } catch {
      continue;
    }
    if (signal.aborted) return;

    const previous = stage.lastElementChild;
    stage.append(image);
    if (previous && !reduceMotion) {
      const fade = image.animate([{ opacity: 0 }, { opacity: 1 }], 500);
      await fade.finished;
    }
    previous?.remove();
    return;
  }
}
