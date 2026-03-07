import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/slimepedia-check");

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
states.playing = await readState();

await page.keyboard.press("KeyB");
await page.waitForTimeout(220);
states.open = await readState();

await page.evaluate(() => {
  document.querySelector('[data-entry-id="apex-snow-slime"]')?.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
});
await page.waitForTimeout(220);
states.apexSelected = await readState();

const detailTitle = await page.textContent(".slimepedia-title");
const detailMeta = await page.locator(".slimepedia-chip").allTextContents();
const overlayDebug = await page.evaluate(() => {
  const overlay = document.getElementById("slimepedia");
  const book = overlay?.querySelector(".slimepedia-book");
  const overlayStyle = overlay ? getComputedStyle(overlay) : null;
  const bookStyle = book ? getComputedStyle(book) : null;
  const overlayRect = overlay?.getBoundingClientRect();
  const bookRect = book?.getBoundingClientRect();

  return {
    overlayClass: overlay?.className || null,
    overlayOpacity: overlayStyle?.opacity || null,
    overlayDisplay: overlayStyle?.display || null,
    overlayRect: overlayRect
      ? { width: overlayRect.width, height: overlayRect.height, top: overlayRect.top, left: overlayRect.left }
      : null,
    bookDisplay: bookStyle?.display || null,
    bookOpacity: bookStyle?.opacity || null,
    bookRect: bookRect ? { width: bookRect.width, height: bookRect.height, top: bookRect.top, left: bookRect.left } : null,
  };
});

await page.screenshot({ path: path.join(outputDir, "slimepedia-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "slimepedia-check.json"),
  JSON.stringify(
    {
      states,
      detailTitle,
      detailMeta,
      overlayDebug,
      errors,
    },
    null,
    2
  )
);

await browser.close();
