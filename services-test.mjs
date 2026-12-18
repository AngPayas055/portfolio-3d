import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.GARAGE_URL || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let status = 429;
  let payload;
  await page.route("**/api/**", async (route) => {
    if (!route.request().url().endsWith("/api/contact")) return route.abort();
    payload = route.request().postDataJSON();
    await route.fulfill({ status, headers: { "Access-Control-Allow-Origin": "*" } });
  });

  await page.goto(base + "/services");
  assert.equal(await page.locator("canvas").count(), 0);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  assert.equal(new URL(image).pathname, "/services/opengraph-image");
  assert.ok((await page.request.get(base + new URL(image).pathname)).ok());
  for (const width of [1440, 820, 390, 320]) {
    await page.setViewportSize({ width, height: 780 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  const buttons = page.getByRole("button", { name: /Get a Quote/ });
  assert.equal(await buttons.count(), 6);
  for (const button of await buttons.all()) {
    await button.click();
    assert.equal("Get a Quote for " + await page.locator("select").inputValue(),
      await button.getAttribute("aria-label"));
  }
  const submit = page.getByRole("button", { name: "Send enquiry" });
  await submit.click();
  assert.equal(payload, undefined);
  for (const [field, value] of Object.entries({
    name: "Test User", company: "Example", email: "test@example.com",
    budget: "AU$500", timeline: "Next month", description: "Support an existing dashboard",
  })) await page.locator(`form [name="${field}"]`).first().fill(value);
  await submit.click();
  await page.getByText(/Too many messages/).waitFor();
  assert.match(payload.message, /Custom Application Support/);
  assert.match(payload.message, /Example[\s\S]*AU\$500[\s\S]*Next month[\s\S]*Support an existing dashboard/);
  assert.equal(payload.website, "");
  status = 204;
  await submit.click();
  await page.getByText(/Your enquiry is in my inbox/).waitFor();
  console.log("Services layout, metadata, six quotes, validation, rate limit and retry passed");

  await page.goto(base + "/portfolio");
  await page.getByRole("link", { name: "Services", exact: true }).click();
  assert.equal(await buttons.count(), 6);
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto(base);
  await page.getByRole("button", { name: "Services", exact: true }).click();
  await buttons.first().click();
  assert.equal(await page.locator("select").inputValue(), "Business Website");
  await page.getByRole("button", { name: "Back to garage" }).click();
  assert.deepEqual(errors, []);
  console.log("Standard portfolio and garage navigation passed");
} finally {
  await browser.close();
}
