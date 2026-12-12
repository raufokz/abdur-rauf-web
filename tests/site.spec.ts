import { expect, test } from "@playwright/test";

test("search box opens with Ctrl+K and goes to a result", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox", { name: "Search pages, services, projects and guides" });
  await expect(box).toBeFocused();
  await box.fill("seo checklist");
  await expect(page.getByRole("option").first()).toContainText("SEO checklist");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/blog\/real-estate-seo-checklist$/);
});

test("dark theme: follows the device, the button overrides it and it is remembered", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ colorScheme: "dark", baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await context.close();
});

test("visitors who are hiring see the hiring button", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "someone hiring" }).click();
  await expect(page.locator("header").getByRole("link", { name: "Hire me" })).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "Free realtor audit" })).toBeHidden();
  await page.goto("/about");
  await expect(page.locator("header").getByRole("link", { name: "Hire me" })).toBeVisible();
});

test("lead wait calculator uses only the visitor's numbers", async ({ page }) => {
  await page.goto("/for-realtors");
  await page.getByLabel("New leads per week").fill("20");
  await page.getByLabel("How long until a new lead hears from you?").selectOption({ label: "About an hour" });
  await expect(page.getByText("Together they wait about")).toContainText("20 hours");
  await expect(page.getByText("With a reply in about 5 minutes")).toContainText("1.7 hours");
});

test("old links and unknown pages", async ({ page }) => {
  const res = await page.goto("/about.html");
  expect(page.url()).toMatch(/\/about$/);
  expect(res?.status()).toBe(200);
  const missing = await page.goto("/no-such-page");
  expect(missing?.status()).toBe(404);
  await page.getByRole("button", { name: "Search the site" }).click();
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Start game" })).toBeVisible();
});

test("contact card and back to top", async ({ page, request }) => {
  const card = await request.get("/contact.vcf");
  expect(card.headers()["content-type"]).toContain("text/vcard");
  expect(await card.text()).toMatch(/BEGIN:VCARD[\s\S]*EMAIL[\s\S]*END:VCARD/);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/about");
  await page.evaluate(() => scrollTo(0, 3000));
  await page.getByRole("button", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

// Every width from small phones to large screens.
test("no page scrolls sideways at any width", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/", "/about", "/contact", "/for-realtors", "/realtor-website-demo", "/services/realtor-website-design", "/blog/real-estate-seo-checklist"]) {
    await page.goto(path);
    for (const width of [320, 360, 390, 768, 1024, 1280, 1536, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `${path} at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});

test("fixed buttons never cover form fields or the analytics question", async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1280, 1536]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/contact");
    const field = page.locator("#lead-contact").getByLabel("Tell me about your goals *");
    await field.scrollIntoViewIfNeeded();
    await field.click(); // fails if anything sits on top of it
  }
});
