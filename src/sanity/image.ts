import { createImageUrlBuilder } from "@sanity/image-url";
import { dataset, projectId } from "./env";

const builder = createImageUrlBuilder({ projectId, dataset });

export type ImageValue = { asset?: { _ref?: string } | null; alt?: string | null } | null | undefined;

/** Null when the image has not been uploaded, so callers can leave it out. */
export function imageUrl(image: ImageValue, width: number): string | null {
  const ref = image?.asset?._ref;
  if (!ref) return null;
  if (ref.startsWith("local:")) return ref.slice("local:".length); // fixture mode
  return builder.image(image as { asset: { _ref: string } }).width(width).auto("format").url();
}

/** Sanity writes the size into the image id, for example image-abc-1200x800-webp. */
export function imageSize(image: ImageValue) {
  const [, width, height] = image?.asset?._ref?.match(/-(\d+)x(\d+)-/) ?? [];
  return width && height ? { width: Number(width), height: Number(height) } : null;
}
