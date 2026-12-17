import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";

/** A Sanity image, or a plain address (demo mode's built-in artwork). */
export type ImageRef = SanityImageSource | { url: string };

const builder = projectId ? createImageUrlBuilder({ projectId, dataset }) : null;

/** Cropped to exactly width × height, or undefined if there is no usable image. */
export function imageUrl(
  source: ImageRef | null | undefined,
  width: number,
  height: number
): string | undefined {
  if (!source) return undefined;
  if (typeof source === "object" && "url" in source && typeof source.url === "string") {
    return source.url;
  }
  try {
    return builder
      ?.image(source as SanityImageSource)
      .width(width)
      .height(height)
      .fit("crop")
      .auto("format")
      .url();
  } catch {
    return undefined; // image field exists but nothing was uploaded to it
  }
}
