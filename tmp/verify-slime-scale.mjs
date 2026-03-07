import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/slime-scale-check");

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

const checkpoints = [0, 10000, 22000];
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

let finalState = timeline[timeline.length - 1]?.state || (await readState());
let retries = 0;
while (retries < 4 && !(finalState.slimes || []).length) {
  await page.evaluate(() => {
    window.advanceTime?.(5000);
  });
  await page.waitForTimeout(60);
  elapsed += 5000;
  finalState = await readState();
  timeline.push({
    ms: elapsed,
    state: finalState,
  });
  retries += 1;
}

const nearbySizes = (finalState.slimes || []).map((slime) => slime.size);

const summary = {
  playerScaleApplied: finalState.player?.visualScale === 0.67,
  wandererScaleApplied: finalState.wanderer?.visualScale === 0.67,
  worldScaleApplied: finalState.world?.slimeVisualScale === 0.67,
  nearbyWildSlimesSeen: nearbySizes.length > 0,
  nearbyWildSlimesScaled: nearbySizes.length > 0 && nearbySizes.every((size) => size < 1),
  nearbyWildSizes: nearbySizes,
  errors,
};

await page.locator("#game-canvas").screenshot({ path: path.join(outputDir, "slime-scale-check.png"), type: "png" });
fs.writeFileSync(
  path.join(outputDir, "slime-scale-check.json"),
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
