import { expect, test } from "@playwright/test";

test("photo viewer works with the keyboard", async ({ page }) => {
  await page.goto("/");
  const photos = page.locator(".polaroids button");
  await photos.nth(1).click();
  const viewer = page.getByRole("dialog", { name: "Photo viewer" });
  await expect(viewer).toContainText("(2/5)");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("(3/5)");
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog"))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(photos.nth(1)).toBeFocused();
});

test("cards turn over by keyboard", async ({ page }) => {
  await page.goto("/about");
  const card = page.locator(".flip").first();
  await card.focus();
  await page.keyboard.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");
});

test("hold to deploy: early release rolls back, holding ships", async ({ page }) => {
  await page.goto("/");
  const button = page.locator(".hold");
  await button.focus();
  await page.keyboard.down("Space");
  await page.keyboard.up("Space");
  await expect(page.getByText("rolled back. nothing broke.")).toBeVisible();
  await page.keyboard.down("Space");
  await expect(button).toHaveText("Shipped ✓");
  await page.keyboard.up("Space");
  await expect(button).toHaveText("Shipped ✓");
});

test("catch the leads can be played, ends, and keeps the best score", async ({ page }) => {
  await page.clock.install();
  await page.goto("/about");
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.getByRole("button", { name: "Go!" })).toBeVisible();
  const score = page.locator('[data-stat="Score"]');
  await expect(async () => {
    await page.clock.runFor(500);
    await page.keyboard.press("Space");
    expect(Number(await score.textContent())).toBeGreaterThan(2);
  }).toPass();
  await page.clock.runFor(31_000);
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
  const best = await page.evaluate(() => Number(localStorage.getItem("ar_leadgame_best")));
  expect(best).toBeGreaterThan(2);
  await expect(page.locator('[data-stat="Best"]')).toHaveText(String(best));
});

test("desk: mess, tidy, drag and arrow keys", async ({ page }) => {
  await page.goto("/about");
  const chip = page.locator(".desk-chip").first();
  await expect(chip).toHaveCSS("translate", "0px");
  await page.getByRole("button", { name: "Make a mess" }).click();
  await expect(chip).not.toHaveCSS("translate", "0px");
  await page.getByRole("button", { name: "Tidy up" }).click();
  await expect(chip).toHaveCSS("translate", "0px");
  await chip.focus();
  await page.keyboard.press("ArrowRight");
  await expect(chip).toHaveCSS("translate", "16px");
  await page.waitForTimeout(400);
  const box = (await chip.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 70, { steps: 4 });
  await page.mouse.up();
  await expect(chip).toHaveCSS("translate", "116px 50px");
});

test("go-live checklist, locked box and process tabs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Go live" }).click();
  await expect(page.getByText("Live. Backup saved, forms tested, speed checked.")).toBeVisible();

  await page.getByLabel("Password").fill("1234");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("Nice try. That is not it.")).toBeVisible();

  await page.getByRole("tab", { name: "Listen" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Plan" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Plan" })).toBeVisible();
  await expect(page.getByRole("tabpanel", { name: "Listen" })).toBeHidden();
});

test("realtor demo: search, save, compare, tour, calculator", async ({ page }) => {
  await page.goto("/realtor-website-demo");
  await expect(page.getByText("3 sample homes")).toBeVisible();
  await page.getByLabel("City or neighborhood").fill("katy");
  await expect(page.getByText("1 sample home ·")).toBeVisible();
  await page.getByLabel("City or neighborhood").fill("");
  await page.getByRole("button", { name: "Save Modern family home" }).click();
  await expect(page.getByText("Saved 1")).toBeVisible();
  await page.getByLabel("Compare Modern family home").check();
  await page.getByLabel("Compare Craftsman bungalow").check();
  await expect(page.getByRole("region", { name: "Compare homes" }).getByRole("columnheader")).toHaveCount(2);
  await page.getByRole("button", { name: "Request a tour of Craftsman bungalow" }).click();
  await expect(page.getByRole("dialog", { name: "Request a tour" })).toContainText("Craftsman bungalow");
  await page.keyboard.press("Escape");
  // 485,000 with 20% down at 6.5% over 30 years.
  await expect(page.locator("output")).toHaveText("$2,452");
});

test("project slider arrows move the row", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByRole("region", { name: "Selected projects" });
  await expect(slider.getByRole("button", { name: "Previous" })).toBeDisabled();
  await slider.getByRole("button", { name: "Next" }).click();
  await expect(slider.getByRole("button", { name: "Previous" })).toBeEnabled();
});

test("copy email and clock", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact");
  await page.locator("main").getByRole("button", { name: "Copy email" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("@");
  await expect(page.locator("main")).toContainText(/It is \d{1,2}:\d\d\s?[AP]M/);
});

test("pause animations stops everything and is remembered", async ({ page }) => {
  await page.goto("/");
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).length);
  await expect.poll(moving).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Pause animations" }).click();
  await expect.poll(moving).toBe(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Play animations" })).toBeVisible();
});

test("reduced motion: nothing moves", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
  const page = await context.newPage();
  for (const path of ["/", "/about", "/projects", "/for-realtors"]) {
    await page.goto(path);
    await expect(page.locator(".dot-portrait[data-ready='true'], h1").first()).toBeVisible();
    await page.waitForTimeout(2500); // long enough for the idle effects to load
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
    const frames = await page.evaluate(
      () => new Promise<number>((done) => {
        let calls = 0;
        const real = window.requestAnimationFrame;
        window.requestAnimationFrame = (f) => { calls++; return real(f); };
        setTimeout(() => done(calls), 1000);
      }),
    );
    expect(frames).toBe(0);
  }
  await context.close();
});
