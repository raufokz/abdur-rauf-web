import type { NextConfig } from "next";

const studioUrl = process.env.SANITY_STUDIO_URL;
// Only the real production site may be indexed: preview links and the local site must not be.
const indexable = process.env.VERCEL_ENV === "production";

/** Every address of the old GitHub Pages site, with and without the /Abdur-Rauf folder. */
function oldAddresses() {
  const to = (source: string, destination: string) => ({ source, destination, statusCode: 301 as const });
  return [
    ...["/Abdur-Rauf", ""].flatMap((base) => [
      to(`${base}/index.html`, "/"),
      to(`${base}/index-classic.html`, "/"),
      to(`${base}/style-directions.html`, "/"),
      to(`${base}/404.html`, "/"),
      to(`${base}/assets/doc/pdf/AbdurRauf.pdf`, "/cv.pdf"),
      to(`${base}/:path+/index.html`, "/:path+"),
      // The Search Console file must be served as-is, not redirected to an extension-less address.
      to(`${base}/:file((?!google156a72109c699b4f)[^/]+)\\.html`, `${base}/:file`),
      to(`${base}/:path+/:file([^/]+)\\.html`, "/:path+/:file"),
    ]),
    to("/Abdur-Rauf", "/"),
    to("/Abdur-Rauf/", "/"),
    to("/Abdur-Rauf/:path+/", "/:path+"),
    to("/Abdur-Rauf/:path+", "/:path+"),
    to("/:path+/", "/:path+"),
  ];
}

/**
 * Content Security Policy. 'unsafe-inline' scripts are needed for the theme script in the page head
 * and the data Next.js writes into the page; everything else may only come from the listed hosts.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://www.google-analytics.com https://www.clarity.ms https://scripts.clarity.ms https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cdn.sanity.io https://www.googletagmanager.com https://*.google-analytics.com https://*.clarity.ms https://c.bing.com",
  "media-src 'self' https://cdn.sanity.io",
  "font-src 'self' data:",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.g.doubleclick.net https://stats.g.doubleclick.net https://*.clarity.ms https://c.bing.com",
  "frame-src https://challenges.cloudflare.com https://www.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const config: NextConfig = {
  trailingSlash: false,
  // Our own list below removes the last slash, so that old links need only one hop.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  images: {
    // Vercel's image optimizer answers 402 (OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED) on this plan,
    // which left every picture broken. Sanity already serves right-sized, auto-format images,
    // so serve those URLs directly and skip the optimizer.
    unoptimized: true,
    // Kept so `next/image` still accepts the Sanity hostname if the optimizer is ever turned back on.
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  async redirects() {
    return [...oldAddresses(), ...(studioUrl ? [{ source: "/studio", destination: studioUrl, permanent: false }] : [])];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(indexable ? [] : [{ key: "X-Robots-Tag", value: "noindex" }]),
        ],
      },
    ];
  },
};

export default config;
