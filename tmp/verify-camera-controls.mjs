import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4181";
const outputDir = process.argv[3] || path.resolve("output/camera-controls-check");

fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader"],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];

page.on("console", (msg) => {
  if (msg.type() === "error") {
    errors.push({ type: "console.error", text: msg.text() });
  }
});

page.on("pageerror", (error) => {
  errors.push({ type: "pageerror", text: String(error) });
});

await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
await page.keyboard.press("Enter");
await page.waitForTimeout(150);

const readState = async () =>
  page.evaluate(() => JSON.parse(window.render_game_to_text?.() || "{}"));

const states = {};
states.start = await readState();

await page.keyboard.press("Tab");
await page.waitForTimeout(60);
states.followRed = await readState();

await page.keyboard.press("Tab");
await page.waitForTimeout(60);
states.freeCamera = await readState();

await page.keyboard.down("ArrowRight");
await page.evaluate(async () => {
  await window.advanceTime?.(520);
});
await page.keyboard.up("ArrowRight");
states.freePan = await readState();

await page.keyboard.press("Space");
await page.waitForTimeout(40);
states.recenter = await readState();

await page.keyboard.press("Tab");
await page.waitForTimeout(60);
states.followBlueAgain = await readState();

await page.screenshot({ path: path.join(outputDir, "camera-controls-check.png"), scale: "css", type: "png" });
fs.writeFileSync(path.join(outputDir, "camera-controls-check.json"), JSON.stringify({ states, errors }, null, 2));

await browser.close();
