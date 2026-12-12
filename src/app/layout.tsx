import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Caveat, Inter, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { FloatingActions } from "@/components/FloatingActions";
import { FloatingExtras } from "@/components/fun/FloatingExtras";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getSettings } from "@/components/settings";
import { SiteEffects } from "@/components/SiteEffects";
import { siteUrl } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", preload: false });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", preload: false });

const NAME = "Abdur Rauf";
const ROLE = "Web Developer & Designer";
// Only the real production site may be indexed: preview links and the local site must not be.
const INDEXABLE = process.env.VERCEL_ENV === "production";
const FALLBACK_DESCRIPTION =
  "Portfolio of Abdur Rauf, a web developer and designer building fast, accessible websites and web apps with Next.js, TypeScript and modern tooling.";

/** Browser chrome colours, matching the light and dark page backgrounds. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const name = settings?.name || NAME;
  const title = settings?.seo?.title ?? `${NAME} — ${ROLE}`;
  const description = settings?.seo?.description ?? FALLBACK_DESCRIPTION;
  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    applicationName: name,
    authors: [{ name, url: siteUrl }],
    creator: name,
    publisher: name,
    category: "technology",
    referrer: "strict-origin-when-cross-origin",
    formatDetection: { email: false, address: false, telephone: false },
    alternates: { canonical: siteUrl },
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
    robots: INDEXABLE
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        }
      : { index: false, follow: false },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The theme script changes data-theme before React loads, which React would otherwise report.
  return (
    <html lang="en" suppressHydrationWarning className={`${bricolage.variable} ${inter.variable} ${jetbrains.variable} ${caveat.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:rounded-lg focus:bg-night focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
        <FloatingActions />
        <FloatingExtras />
        <SiteEffects />
        <Analytics />
      </body>
    </html>
  );
}
