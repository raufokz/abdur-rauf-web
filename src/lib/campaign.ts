// Remembers which ad or link a visitor came from, until they send a form or close the tab.
const NAMES = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
const KEY = "campaign";

export function saveCampaign() {
  const query = new URLSearchParams(location.search);
  const found = Object.fromEntries(NAMES.flatMap((n) => (query.get(n) ? [[n, query.get(n)]] : [])));
  try {
    if (Object.keys(found).length) sessionStorage.setItem(KEY, JSON.stringify(found));
  } catch {} // private browsing
}

export function getCampaign(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
