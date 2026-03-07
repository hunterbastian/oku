import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/pixel-ambience-check");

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

const checkpoints = [0, 7000, 18000, 32000];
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
while (
  retries < 4 &&
  (((finalState.ambient?.pixelArt?.skyCritters?.visible || 0) === 0) || ((finalState.ambient?.pixelArt?.frostWisps?.visible || 0) === 0))
) {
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

const skySamples = timeline
  .map((entry) => entry.state?.ambient?.pixelArt?.skyCritters?.samples?.[0])
  .filter(Boolean);
const wispSamples = timeline
  .map((entry) => entry.state?.ambient?.pixelArt?.frostWisps?.samples?.[0])
  .filter(Boolean);

const uniqueAnchorKinds = [
  ...new Set(
    timeline.flatMap((entry) => entry.state?.ambient?.pixelArt?.frostWisps?.anchorKinds || [])
  ),
];

const summary = {
  skyCrittersPresent: (finalState.ambient?.pixelArt?.skyCritters?.total || 0) > 0,
  skyCrittersVisible: timeline.some((entry) => (entry.state?.ambient?.pixelArt?.skyCritters?.visible || 0) > 0),
  skyCrittersMoved:
    skySamples.length >= 2 &&
    Math.abs((skySamples[skySamples.length - 1]?.x || 0) - (skySamples[0]?.x || 0)) > 2,
  frostWispsPresent: (finalState.ambient?.pixelArt?.frostWisps?.total || 0) > 0,
  frostWispsVisible: timeline.some((entry) => (entry.state?.ambient?.pixelArt?.frostWisps?.visible || 0) > 0),
  frostWispsMoved:
    wispSamples.length >= 2 &&
    (Math.abs((wispSamples[wispSamples.length - 1]?.x || 0) - (wispSamples[0]?.x || 0)) > 0.05 ||
      Math.abs((wispSamples[wispSamples.length - 1]?.y || 0) - (wispSamples[0]?.y || 0)) > 0.05),
  multipleAnchorKinds: uniqueAnchorKinds.length >= 2,
  anchorKindsSeen: uniqueAnchorKinds,
  errors,
};

await page.screenshot({ path: path.join(outputDir, "pixel-ambience-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "pixel-ambience-check.json"),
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
