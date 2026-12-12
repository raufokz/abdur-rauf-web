export type Theme = "light" | "dark";
export const THEME_KEY = "theme";
export const THEME_EVENT = "themechange";
export const AUDIENCE_KEY = "audience";
export const AUDIENCE_EVENT = "audiencechange";

/**
 * Runs in <head> before the page is drawn, so a dark page never flashes white.
 * A saved choice wins; otherwise the device setting, followed live.
 * Also restores the homepage "I'm here as" choice, so the right buttons show at once.
 */
export const themeScript = `(()=>{const k="${THEME_KEY}",m=matchMedia("(prefers-color-scheme: dark)"),s=()=>{let t;try{t=localStorage.getItem(k)}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:m.matches?"dark":"light";dispatchEvent(new Event("${THEME_EVENT}"))};s();m.addEventListener("change",s);addEventListener("storage",e=>e.key===k&&s());try{const a=localStorage.getItem("${AUDIENCE_KEY}");if(a)document.documentElement.dataset.audience=a}catch(e){}})()`;

/** Saves a choice in this browser and tells the page. */
export function choose(key: typeof THEME_KEY | typeof AUDIENCE_KEY, value: string) {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(key, value);
  } catch {} // private browsing
  window.dispatchEvent(new Event(key === THEME_KEY ? THEME_EVENT : AUDIENCE_EVENT));
}
