import type { MetadataRoute } from "next";
import { absolute } from "@/lib/site";

// Social networks must be able to fetch the share pictures.
const rules = { allow: ["/", "/api/og"], disallow: ["/studio", "/api/"] };

/** AI search and answer engines are welcome to read and cite public pages. */
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended", "Applebot-Extended"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", ...rules }, { userAgent: AI_BOTS, ...rules }],
    sitemap: absolute("/sitemap.xml"),
  };
}
