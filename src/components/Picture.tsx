import Image from "next/image";
import { imageSize, imageUrl, type ImageValue } from "@/sanity/image";

type Props = { image: ImageValue; width: number; sizes: string; className?: string; preload?: boolean };

/** A picture from Sanity. Shows nothing until one is uploaded. */
export function Picture({ image, width, sizes, className, preload }: Props) {
  const src = imageUrl(image, width);
  if (!src) return null;
  const size = imageSize(image) ?? { width, height: Math.round(width * 0.75) };
  return <Image src={src} alt={image?.alt ?? ""} {...size} sizes={sizes} className={className} preload={preload} fetchPriority={preload ? "high" : undefined} />;
}
