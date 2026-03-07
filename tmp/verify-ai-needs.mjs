import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/ai-needs-check");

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

const checkpoints = [0, 1200, 2800, 5200, 8600, 12200, 17000, 22000, 28000, 34000];
const timeline = [];
let lastMs = 0;

for (const ms of checkpoints) {
  if (ms > lastMs) {
    const delta = ms - lastMs;
    await page.evaluate(async (advanceBy) => {
      await window.advanceTime?.(advanceBy);
    }, delta);
    await page.waitForTimeout(40);
    lastMs = ms;
  }

  const state = await readState();
  const player = state.player || {};
  const wanderer = state.wanderer || {};
  timeline.push({
    ms,
    player: {
      goal: player.goal,
      goalReason: player.goalReason,
      relationship: player.relationship,
      intent: player.intent,
      needs: player.needs,
      interest: player.interest,
      memory: player.memory,
      surface: player.surface,
    },
    wanderer: {
      goal: wanderer.goal,
      goalReason: wanderer.goalReason,
      relationship: wanderer.relationship,
      intent: wanderer.intent,
      needs: wanderer.needs,
      interest: wanderer.interest,
      memory: wanderer.memory,
      surface: wanderer.surface,
    },
    camera: state.camera,
    nearby: state.nearby,
    slimes: state.slimes,
  });
}

const summary = {
  playerGoals: [...new Set(timeline.map((entry) => entry.player.goal))],
  wandererGoals: [...new Set(timeline.map((entry) => entry.wanderer.goal))],
  playerRelationships: [...new Set(timeline.map((entry) => entry.player.relationship))],
  wandererRelationships: [...new Set(timeline.map((entry) => entry.wanderer.relationship))],
  apexSlimeSeen: timeline.some((entry) => (entry.slimes || []).some((slime) => slime.rank === "apex")),
  highestSnowSlimePower: Math.max(0, ...timeline.flatMap((entry) => (entry.slimes || []).map((slime) => slime.power || 0))),
  playerThreatMemorySeen: timeline.some((entry) => entry.player.memory?.threat),
  wandererThreatMemorySeen: timeline.some((entry) => entry.wanderer.memory?.threat),
  sharedWarningSeen: timeline.some(
    (entry) => entry.player.memory?.threat?.source === "partner-warning" || entry.wanderer.memory?.threat?.source === "partner-warning"
  ),
  evadeSeen: timeline.some((entry) => entry.player.goal === "evade" || entry.wanderer.goal === "evade"),
  supportSeen: timeline.some((entry) => entry.player.goal === "support-partner" || entry.wanderer.goal === "support-partner"),
  rememberedVisitKinds: [
    ...new Set(
      timeline.flatMap((entry) => [
        ...(entry.player.memory?.recentVisits || []).map((visit) => visit.kind),
        ...(entry.wanderer.memory?.recentVisits || []).map((visit) => visit.kind),
      ])
    ),
  ],
};

await page.screenshot({ path: path.join(outputDir, "ai-needs-check.png"), scale: "css", type: "png" });
fs.writeFileSync(path.join(outputDir, "ai-needs-check.json"), JSON.stringify({ timeline, summary, errors }, null, 2));

await browser.close();
