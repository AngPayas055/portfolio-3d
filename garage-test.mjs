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
  await p.goto(process.env.GARAGE_URL || "http://127.0.0.1:3026", {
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
    if (n === "Projects") await shot("projects");
  }
  await click("Home");
  await p.setViewportSize({ width: 390, height: 820 });
  await shot("mobile");
  await click("Skip 3D Experience");
  await p.waitForSelector(".sidebar");
  console.log("fallback");
  await p.setViewportSize({ width: 900, height: 620 });
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await click("Enter garage");
  await p.waitForSelector(".identity");
  await click("Projects");
  await p.getByRole("region", { name: "Projects" }).waitFor({ timeout: 60000 });
  console.log("animated transition");
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await p.reload();
  await p.waitForSelector(".sidebar");
  console.log("WebGL unavailable");
  if (errors.length) throw new Error(errors.join(" "));
} finally {
  await browser.close();
}
