import { tmpdir } from "node:os";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const errors = [];
  const p = await browser.newPage({
    viewport: { width: 1050, height: 690 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  const base = process.env.GARAGE_URL || "http://localhost:3000";
  await p.route("**/api/visits", (route) => route.fulfill({ status: 204 }));
  await p.goto(base + "/admin");
  await p.waitForSelector("input[type=email]");
  console.log("Admin login");
  const content = p.waitForResponse(
    (r) => r.url().endsWith("/api/portfolio") && r.ok(),
  );
  await p.goto(base, {
    timeout: 90000,
  });
  await p
    .waitForSelector(".identity", { timeout: 60000 })
    .catch(async () =>
      console.log((await p.locator("body").innerText()).slice(0, 300)),
    );
  const shot = async (name) => {
    await p.waitForTimeout(900);
    await p.screenshot({
      path: tmpdir() + "/" + name + ".jpg",
      quality: 89,
      timeout: 30000,
    });
  };
  const data = await (await content).json();
  await p.getByRole("button", { name: "Graphics settings" }).click();
  if (
    (await p.locator(".graphics button[aria-pressed=true]").textContent()) !==
    "High"
  )
    throw Error("Unexpected default");
  await p.getByRole("button", { name: "Graphics settings" }).click();
  await shot("car");
  await p.mouse.move(510, 380);
  await p.mouse.down();
  await p.mouse.move(315, 380);
  await p.mouse.up();
  await shot("rear");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 8000 });
  await click("Car controls");
  for (const n of [
    "Headlights",
    "Fog lights",
    "Taillights",
    "Doors",
    "Hood",
    "Trunk",
    "Dashboard",
    "Workshop lights",
  ])
    await click(n);
  await click("Car controls");
  await shot("open");
  for (const n of [
    "About",
    "Experience",
    "Projects",
    "Skills",
    "Services",
    "Contact",
  ]) {
    await click(n);
    await p.getByRole("region", { name: n }).waitFor({ timeout: 8000 });
    console.log(n);
    if (n === "Projects") {
      for (const item of data.projects)
        await p
          .getByRole("heading", { name: item.title, exact: true })
          .first()
          .waitFor();
      await shot("projects");
    }
    if (n === "Experience")
      for (const job of data.experiences)
        await p
          .locator(".timeline")
          .getByText(job.company, { exact: true })
          .first()
          .waitFor();
    if (n === "Contact") {
      await p.fill("input[name=name]", "Form test");
      await p.fill("input[name=email]", "visitor@example.test");
      await p.fill("textarea[name=message]", "   ");
      const response = p.waitForResponse(
        (r) =>
          r.url().endsWith("/api/contact") && r.request().method() === "POST",
      );
      await click("Send message");
      if ((await response).status() !== 400)
        throw Error("Expected invalid message to be rejected");
      await p.locator(".contact-box [role=alert]").waitFor();
      console.log("Contact validation");
    }
  }
  await click("Home");
  await p.setViewportSize({ width: 390, height: 820 });
  await shot("mobile");
  await p.setViewportSize({ width: 900, height: 620 });
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.reload();
  await p.waitForSelector(".identity");
  await click("Projects");
  await p.getByRole("region", { name: "Projects" }).waitFor({ timeout: 60000 });
  console.log("animated transition");
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await p.reload();
  await p.getByRole("button", { name: "Retry" }).waitFor();
  console.log("WebGL unavailable");
  if (errors.length) throw new Error(errors.join(" "));
} finally {
  await browser.close();
}
