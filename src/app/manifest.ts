import type { MetadataRoute } from "next";

/** Web app manifest: how the site appears when saved to a phone home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Abdur Rauf — Web Developer & Designer",
    short_name: "Abdur Rauf",
    description: "Portfolio of Abdur Rauf: fast, accessible websites and web apps built with Next.js, TypeScript and modern tooling.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#fbfaf7",
    theme_color: "#ff5b24",
    lang: "en",
    dir: "ltr",
    categories: ["portfolio", "business", "design", "development"],
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any", purpose: "any" },
      { src: "/avatar-cartoon-96.webp", type: "image/webp", sizes: "96x96", purpose: "any" },
    ],
  };
}
