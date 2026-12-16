import Link from "next/link";
import type { ComponentProps } from "react";
import { isHiddenCaseStudyPath } from "@/lib/hidden";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

/** Internal pages use the Next.js router. Files such as /cv.pdf and other sites use a plain link. */
export function SmartLink({ href, ...props }: Props) {
  // A hidden case study would only 404: keep the words, drop the link.
  if (isHiddenCaseStudyPath(href)) return <span {...props} />;
  if (href.startsWith("/") && !/\.\w+$/.test(href.split(/[?#]/)[0] ?? "")) return <Link href={href} {...props} />;
  if (/^https?:/.test(href)) return <a href={href} target="_blank" rel="noopener" {...props} />;
  return <a href={href} {...props} />;
}
