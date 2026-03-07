import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/no-sky-critters-check");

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
await page.waitForTimeout(300);
await page.locator("#start-btn").click({ force: true });
await page.waitForTimeout(180);

const readState = async () => page.evaluate(() => JSON.parse(window.render_game_to_text?.() || "{}"));

const checkpoints = [0, 12000, 26000];
const timeline = [];
let elapsed = 0;

for (const checkpoint of checkpoints) {
  if (checkpoint > elapsed) {
    await page.evaluate((advanceBy) => {
      window.advanceTime?.(advanceBy);
    }, checkpoint - elapsed);
    await page.waitForTimeout(60);
    elapsed = checkpoint;
  }

  timeline.push({
    ms: checkpoint,
    state: await readState(),
  });
}

const finalState = timeline[timeline.length - 1]?.state || (await readState());
const pixelArt = finalState.ambient?.pixelArt || {};

const summary = {
  skyCrittersRemoved: (pixelArt.skyCritters?.total || 0) === 0 && (pixelArt.skyCritters?.visible || 0) === 0,
  frostWispsStillPresent: (pixelArt.frostWisps?.total || 0) > 0,
  frostWispsVisible: (pixelArt.frostWisps?.visible || 0) > 0,
  anchorKindsSeen: pixelArt.frostWisps?.anchorKinds || [],
  errors,
};

await page.screenshot({ path: path.join(outputDir, "no-sky-critters-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "no-sky-critters-check.json"),
  JSON.stringify(
    {
      timeline,
      finalState,
      summary,
      errors,
    },
    null,
    2
  )
);

await browser.close();
