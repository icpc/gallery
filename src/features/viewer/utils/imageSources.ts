import type { Photo } from "@/types/gallery";

export function buildCandidateUrls(photo: Photo): string[] {
  const urls: string[] = [];
  if (photo.src.url) {
    urls.push(photo.src.url);
  }
  for (let i = photo.sources.length - 1; i >= 0; i -= 1) {
    const candidate = photo.sources[i]?.url;
    if (candidate && !urls.includes(candidate)) {
      urls.push(candidate);
    }
  }
  return urls;
}
