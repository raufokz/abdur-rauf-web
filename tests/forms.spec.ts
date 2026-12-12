import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

// Every test is a different visitor, so the spam limit does not stop them.
test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ "x-forwarded-for": `10.0.${randomInt(255)}.${randomInt(255)}` }));

async function mailFor(page: Page, email: string) {
  const all = (await (await page.request.get("http://localhost:3919/")).json()) as Record<string, string>[];
  return all.filter((m) => m.email === email);
}

async function fill(page: Page, email: string, message = "I need help with follow-ups and listing videos.") {
  const form = page.locator("#lead-contact");
  await form.getByLabel("I am a… *").selectOption({ index: 1 });
  await form.getByLabel("Tell me about your goals *").fill(message);
  await form.getByRole("button", { name: "Next: your contact details" }).click();
  await form.getByLabel("Your name *").fill("Test Person");
  await form.getByLabel("Email *").fill(email);
  await form.getByRole("checkbox").check();
  return form;
}

test("contact form sends the lead with campaign details and opens the thank-you page", async ({ page }) => {
  await page.goto("/pricing?utm_source=newsletter&utm_campaign=may");
  await page.getByRole("link", { name: "Claim the $100 trial" }).first().click();
  await expect(page).toHaveURL(/\/contact\?service=/);
  await expect(page.locator("#lead-contact").getByLabel("What do you need? *")).toHaveValue("1-month $100 starter trial");
  const form = await fill(page, "ok@example.com");
  await form.getByRole("button", { name: "Send my request" }).click();
  await expect(page).toHaveURL(/\/thank-you$/);
  const [mail, ...more] = await mailFor(page, "ok@example.com");
  expect(more).toEqual([]);
  expect(mail).toMatchObject({
    _subject: "Contact page enquiry", form_id: "lead-contact", name: "Test Person", service: "1-month $100 starter trial",
    utm_source: "newsletter", utm_campaign: "may", consent: "yes",
  });
  expect(mail!.page_url).toContain("/contact?service=");
  expect(mail).not.toHaveProperty("_gotcha");
});

test("form does not send until it is complete", async ({ page }) => {
  await page.goto("/contact");
  await page.locator("#lead-contact").getByLabel("What do you need? *").selectOption({ index: 1 });
  const form = await fill(page, "not-an-email");
  await form.getByRole("button", { name: "Send my request" }).click();
  expect(await form.getByLabel("Email *").evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
  await expect(page).toHaveURL(/\/contact$/);
});

test("when sending fails the visitor can still reach the owner", async ({ page }) => {
  await page.goto("/contact");
  await page.locator("#lead-contact").getByLabel("What do you need? *").selectOption({ index: 2 });
  const form = await fill(page, "down@example.com", "Pretend the mail server is down please.");
  await form.getByRole("button", { name: "Send my request" }).click();
  await expect(form.getByRole("link", { name: "Email me instead" })).toBeVisible();
  await expect(form.getByLabel("Your name *")).toHaveValue("Test Person");
});

test("form works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL, extraHTTPHeaders: { "x-forwarded-for": "10.9.9.9" } });
  const page = await context.newPage();
  await page.goto("/contact");
  const form = page.locator("#lead-contact");
  await expect(form.getByRole("button", { name: "Next: your contact details" })).toBeHidden();
  await form.getByLabel("What do you need? *").selectOption({ index: 2 });
  await form.getByLabel("I am a… *").selectOption({ index: 1 });
  await form.getByLabel("Tell me about your goals *").fill("Sent from a browser without JavaScript.");
  await form.getByLabel("Your name *").fill("No Script");
  await form.getByLabel("Email *").fill("nojs@example.com");
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Send my request" }).click();
  await expect(page).toHaveURL(/\/thank-you$/);
  expect(await mailFor(page, "nojs@example.com")).toHaveLength(1);
  await context.close();
});

test("step 1 must be complete, and typed text survives a reload", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator("#lead-contact");
  await form.getByRole("button", { name: "Next: your contact details" }).click();
  await expect(form.getByLabel("Your name *")).toBeHidden();
  await form.getByLabel("Tell me about your goals *").fill("Saved while I type this.");
  await page.reload();
  await expect(form.getByLabel("Tell me about your goals *")).toHaveValue("Saved while I type this.");
});

test("footer form sends and thanks in place", async ({ page }) => {
  await page.goto("/about");
  const form = page.locator("#footer-audit");
  await form.getByLabel("Your email for a free audit").fill("footer@example.com");
  await form.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Thanks, I've got your request.")).toBeVisible();
  expect(await mailFor(page, "footer@example.com")).toMatchObject([{ _subject: "Footer: free audit request" }]);
});

const good = {
  form_id: "x", name: "A", email: "api@example.com", role: "Realtor", service: "Other", message: "Long enough message", consent: "yes",
};
const json = { Accept: "application/json" };

test("the API rejects bad input, bots, other sites and floods", async ({ request }) => {
  const send = (multipart: Record<string, string>, headers = {}) => request.post("/api/lead", { multipart, headers: { ...json, "x-forwarded-for": "10.8.8.8", ...headers } });
  const bad = await send({ ...good, email: "nope", message: "short", consent: "" });
  expect(bad.status()).toBe(400);
  expect(Object.keys((await bad.json()).errors).sort()).toEqual(["consent", "email", "message"]);

  expect((await send(good, { Origin: "https://evil.example" })).status()).toBe(403);
  expect((await send({ ...good, email: "bot@example.com", _gotcha: "x" })).status()).toBe(200);
  const inbox = (await (await request.get("http://localhost:3919/")).json()) as { email: string }[];
  expect(inbox.some((m) => m.email === "bot@example.com")).toBe(false);

  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await send(good)).status());
  expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
});
