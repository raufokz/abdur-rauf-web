type Event = "lead_submit" | "whatsapp_click" | "email_copy" | "cv_download" | "cta_click" | "game_play" | "game_score" | "search_use";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

/** Does nothing until the visitor has allowed analytics. */
export const track = (event: Event, params: Record<string, string | number> = {}) => window.gtag?.("event", event, params);
