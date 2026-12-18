import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 810 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const content = { revision: 0 };
  const report = { expiresAt: Date.now() + 600000, total: 0, visits: [] };
  // Never send dashboard writes or analytics during the browser test.
  await page.route("**/admin/session**", route => {
    const request = route.request();
    if (request.method() === "PUT") {
      const { section, items, revision } = request.postDataJSON();
      if (revision !== content.revision) return route.fulfill({ status: 409 });
      content[section] = items;
      content.revision++;
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ json: request.url().includes("view=portfolio") ? content : report });
  });
  await page.goto((process.env.GARAGE_URL || "http://localhost:3000") + "/admin");
  const button = name => page.getByRole("button", { name, exact: true });
  await button("Website").click();
  const cases = {
    about: { value: "New story" },
    experiences: { company: "My Company", role: "Developer", period: "2026", description: "Work", tech: "JS" },
    projects: { title: "Demo", link: "https://example.com", description: "Demo description" },
    skills: { name: "Demo skill" },
    services: { name: "Demo service", price: "US$150", features: "Development\nDeployment" },
    contact: { label: "Demo contact", value: "https://example.com" },
  };
  for (const [section, fields] of Object.entries(cases)) {
    await page.getByRole("combobox", { name: "Section" }).selectOption(section);
    await button("Add item").click();
    for (const [name, value] of Object.entries(fields)) {
      await page.locator(`dialog [name="${name}"]`).fill(value);
    }
    await button("Save changes").click();
    await page.getByText("Changes published.").waitFor();
    const key = Object.keys(fields)[0];
    const name = fields[key] + " updated";
    await button("Edit").last().click();
    await page.locator(`dialog [name="${key}"]`).fill(name);
    await button("Save changes").click();
    await page.getByText("Changes published.").waitFor();
    assert.equal(content[section].at(-1)[key], name);
    const before = content.revision;
    page.once("dialog", dialog => dialog.dismiss());
    await button("Delete").last().click();
    assert.equal(content.revision, before);
    page.once("dialog", dialog => dialog.accept());
    await button("Delete").last().click();
    await page.getByText("Item deleted.").waitFor();
    assert.ok(content[section].every(item => item[key] !== name));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    console.log(section, "create, edit, cancel and delete passed");
  }
  await button("Move up").last().click();
  await page.getByText("Order updated.").waitFor();
  content.revision++;
  await button("Move up").last().click();
  await page.getByText(/Another edit was saved/).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
