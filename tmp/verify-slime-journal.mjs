import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/slime-journal-check");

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
await page.waitForTimeout(160);

const readState = async () => page.evaluate(() => JSON.parse(window.render_game_to_text?.() || "{}"));

const checkpoints = [0, 2600, 6400, 12000, 20000, 30000, 42000, 52000, 62000];
const timeline = [];
let lastMs = 0;

for (const ms of checkpoints) {
  if (ms > lastMs) {
    await page.evaluate(async (advanceBy) => {
      await window.advanceTime?.(advanceBy);
    }, ms - lastMs);
    await page.waitForTimeout(40);
    lastMs = ms;
  }

  timeline.push({
    ms,
    state: await readState(),
  });
}

await page.keyboard.press("KeyB");
await page.waitForTimeout(140);

const chosenEntry = await page.evaluate(() => {
  const payload = JSON.parse(window.render_game_to_text?.() || "{}");
  const records = Object.entries(payload.slimepedia?.journal || {});
  const best = records
    .sort((left, right) => (right[1]?.progress || 0) - (left[1]?.progress || 0))[0]?.[0] || "blue-basin";
  const button = document.querySelector(`[data-entry-id="${best}"]`);
  button?.click();
  return best;
});

await page.waitForTimeout(120);

const slimepediaUi = await page.evaluate(() => {
  const detail = document.getElementById("slimepedia-detail");
  return {
    visible: document.getElementById("slimepedia")?.classList.contains("visible") || false,
    selectedText: detail?.querySelector(".slimepedia-title")?.textContent?.trim() || "",
    detailText: detail?.textContent?.replace(/\s+/g, " ").trim() || "",
  };
});

const finalState = timeline[timeline.length - 1]?.state || {};
const journal = finalState.slimepedia?.journal || {};
const observedSpecies = finalState.slimepedia?.observedSpeciesIds || [];
const journalRecords = Object.values(journal);

const summary = {
  selectedEntry: chosenEntry,
  journalSummaryPresent: journalRecords.length === 5,
  firstSightingsRecorded: observedSpecies.every((speciesId) => journal[speciesId]?.firstSighting && journal[speciesId]?.firstSighting !== "pending"),
  lineageNamesRecorded: journalRecords.some((record) => (record.lineages || []).length > 0),
  familyLeadersRecorded: journalRecords.some((record) => (record.familyLeaders || []).length > 0),
  routesRecorded: journalRecords.some((record) => (record.routes || []).length > 0),
  favoriteTerritoriesRecorded: journalRecords.some((record) => record.favoriteTerritory && record.favoriteTerritory !== "not yet traced"),
  rareBehaviorsRecorded: journalRecords.some((record) => (record.rareBehaviors || []).length > 0),
  journalProgressAdvanced: journalRecords.some((record) => (record.progress || 0) >= 4),
  detailHasJournalFields: /first sighting|lineages logged|family leaders|routes logged|favorite territory|rare behaviors/i.test(slimepediaUi.detailText),
  detailHasRecordedValue: /this watch|none yet|migration|territory|elder|behavior/i.test(slimepediaUi.detailText),
  errors,
};

await page.screenshot({ path: path.join(outputDir, "slime-journal-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "slime-journal-check.json"),
  JSON.stringify({ timeline, slimepediaUi, summary, errors }, null, 2)
);

await browser.close();
process.exit(0);
