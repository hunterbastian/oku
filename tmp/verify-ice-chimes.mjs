import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/ice-chime-check");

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

const checkpoints = [0, 6000, 14000, 26000, 42000, 62000];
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
if ((finalState.audio?.echoes || 0) === 0) {
  const waitMs = Math.max(500, Math.round(((finalState.audio?.nextChimeIn || 0.8) + 0.25) * 1000));
  await page.evaluate((advanceBy) => {
    window.advanceTime?.(advanceBy);
  }, waitMs);
  await page.waitForTimeout(60);
  finalState = await readState();
}

const audioUi = await page.evaluate(() => ({
  hint: document.getElementById("hud-hint")?.textContent?.trim() || "",
  status: document.getElementById("status-line")?.textContent?.trim() || "",
}));

const chimeEvents = timeline.flatMap((entry) => entry.state?.audio?.recentChimes || []);
const uniqueKinds = [...new Set(chimeEvents.map((event) => event.kind))];

const summary = {
  audioStatePresent: Boolean(finalState.audio),
  chimesTriggered: chimeEvents.length > 0 || (finalState.audio?.recentChimes || []).length > 0,
  audioFocusPresent: Boolean(finalState.audio?.focus),
  echoesVisibleInState: (finalState.audio?.echoes || 0) > 0,
  sourceKindsSeen: uniqueKinds,
  expectedSourceSeen: uniqueKinds.some((kind) => ["crystal", "iceglass", "wind-ice", "shrine"].includes(kind)),
  nextChimeTracked: typeof finalState.audio?.nextChimeIn === "number",
  playbackModeKnown: ["web-audio", "simulation"].includes(finalState.audio?.playback),
  recentChimeHasPitch: (finalState.audio?.recentChimes || []).some((event) => typeof event.note === "number"),
  errors,
};

await page.screenshot({ path: path.join(outputDir, "ice-chime-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "ice-chime-check.json"),
  JSON.stringify(
    {
      timeline,
      finalState,
      audioUi,
      summary,
      errors,
    },
    null,
    2
  )
);

await browser.close();
