import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/", "/about", "/contact", "/pricing", "/projects", "/services", "/for-realtors", "/hire-me", "/realtor-website-demo",
  "/services/realtor-website-design", "/blog", "/privacy", "/no-such-page", "/blog/real-estate-seo-checklist", "/for/houston-realtors",
];

// Hidden case studies (src/lib/hidden-case-studies.json) must not be reachable.
const HIDDEN = ["/case-studies/omnireferral", "/case-studies/iproply", "/case-studies/domestic-real-estate"];

test("hidden case studies are gone", async ({ page }) => {
  for (const path of HIDDEN) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
});

for (const path of PAGES) for (const theme of ["light", "dark"] as const) {
  test(`${path} (${theme}): accessible, no errors, no sideways scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // The 404 page reports its own status in the console; that is expected.
    page.on("console", (m) => m.type() === "error" && !(path === "/no-such-page" && m.text().includes("404")) && errors.push(m.text()));
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
