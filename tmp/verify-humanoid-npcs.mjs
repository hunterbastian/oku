import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/humanoid-npc-check");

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

const checkpoints = [0, 8000, 18000, 30000];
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
  (((finalState.world?.npcs || 0) < 4) ||
    !finalState.world?.npcRoster?.some((npc) => npc.npcId === "pale-wanderer") ||
    !timeline.some((entry) => (entry.state?.tracks?.humanoid || 0) > 0) ||
    !timeline.some((entry) => (entry.state?.npcs || []).length > 0))
) {
  await page.evaluate(() => {
    window.advanceTime?.(6000);
  });
  await page.waitForTimeout(60);
  elapsed += 6000;
  finalState = await readState();
  timeline.push({
    ms: elapsed,
    state: finalState,
  });
  retries += 1;
}

const nearbyNpcIdsSeen = [
  ...new Set(
    timeline.flatMap((entry) => (entry.state?.npcs || []).map((npc) => npc.npcId))
  ),
];
const npcRoster = finalState.world?.npcRoster || [];

const summary = {
  humanoidNpcCount: finalState.world?.npcs || 0,
  humanoidNpcRoster: npcRoster.map((npc) => npc.npcId),
  originalNpcRestored: npcRoster.some((npc) => npc.npcId === "pale-wanderer" && npc.featured),
  supportingNpcsRestored: npcRoster.filter((npc) => npc.npcId !== "pale-wanderer").length >= 3,
  nearbyHumanoidNpcSeen: timeline.some((entry) => (entry.state?.npcs || []).length > 0),
  paleWandererSeenNearby: nearbyNpcIdsSeen.includes("pale-wanderer"),
  humanoidTracksPresent: timeline.some((entry) => (entry.state?.tracks?.humanoid || 0) > 0),
  nearbyNpcIdsSeen,
  errors,
};

await page.screenshot({ path: path.join(outputDir, "humanoid-npc-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "humanoid-npc-check.json"),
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
