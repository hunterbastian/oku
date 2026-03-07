import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/slime-ecosystem-check");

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

await page.keyboard.press("KeyB");
await page.waitForTimeout(120);

const initialSlimepediaUi = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll("#slimepedia-list .slimepedia-entry-btn")];
  return {
    entryCount: buttons.length,
    lockedCount: buttons.filter((button) => button.classList.contains("is-locked")).length,
  };
});

await page.keyboard.press("KeyB");
await page.waitForTimeout(80);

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
await page.waitForTimeout(120);

const slimepediaUi = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll("#slimepedia-list .slimepedia-entry-btn")];
  return {
    visible: document.getElementById("slimepedia")?.classList.contains("visible") || false,
    entryCount: buttons.length,
    lockedCount: buttons.filter((button) => button.classList.contains("is-locked")).length,
    names: buttons.map((button) => button.querySelector(".slimepedia-entry-name")?.textContent?.trim() || ""),
    detailText: document.getElementById("slimepedia-detail")?.textContent?.replace(/\s+/g, " ").trim() || "",
  };
});

const finalState = timeline[timeline.length - 1]?.state || {};
const speciesCounts = finalState.slimepedia?.speciesCounts || {};

const summary = {
  fiveSpeciesVisibleInBook: slimepediaUi.entryCount === 5,
  worldHasAllFiveSpecies: ["blue-basin", "red-ridge", "lantern", "iceglass", "apex-snow"].every((speciesId) => (speciesCounts[speciesId] || 0) > 0),
  lockedEntriesVisibleAtStart: initialSlimepediaUi.lockedCount >= 1,
  lockedEntriesVisibleAtEnd: slimepediaUi.lockedCount >= 1,
  observedSpeciesIds: finalState.slimepedia?.observedSpeciesIds || [],
  unlockedSpeciesIds: finalState.slimepedia?.unlocked || [],
  nearbySpeciesCounts: finalState.nearbySpeciesCounts || {},
  dominantPressureSeen: timeline.some((entry) => entry.state?.dominantPressureSource),
  lanternComfortSeen: timeline.some((entry) =>
    (entry.state?.nearbyComfortSources || []).some((source) => source.type === "lantern-slime" || source.type === "frost-lamp")
  ),
  iceglassSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some((slime) => slime.speciesId === "iceglass") ||
      entry.state?.slimepedia?.observedSpeciesIds?.includes("iceglass")
  ),
  apexSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some((slime) => slime.speciesId === "apex-snow") ||
      entry.state?.slimepedia?.observedSpeciesIds?.includes("apex-snow") ||
      entry.state?.dominantPressureSource?.type === "apex-snow"
  ),
  ridgeWarningSeen: timeline.some(
    (entry) =>
      entry.state?.player?.memory?.threat?.source === "ridge-warning" ||
      entry.state?.wanderer?.memory?.threat?.source === "ridge-warning" ||
      entry.state?.dominantPressureSource?.type === "red-ridge-warning"
  ),
  iceglassTrailReadSeen: timeline.some(
    (entry) =>
      entry.state?.player?.goalReason === "following-iceglass-lane" || entry.state?.wanderer?.goalReason === "following-iceglass-lane"
  ),
  ecosystemSummaryPresent: Boolean(finalState.ecosystem?.territories && finalState.ecosystem?.lineages),
  familySummaryPresent: Boolean(finalState.ecosystem?.familyStates?.length),
  territoriesSeen: timeline.some((entry) => (entry.state?.slimes || []).some((slime) => slime.territoryName)),
  lineagesSeen: timeline.some((entry) => (entry.state?.slimes || []).some((slime) => slime.lineageName)),
  notableSlimeSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some((slime) => slime.notableName) ||
      (entry.state?.ecosystem?.notableSlimes || []).length > 0
  ),
  familyRolesSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some((slime) => slime.familyRole || slime.ageStage) ||
      (entry.state?.ecosystem?.familyStates || []).length > 0
  ),
  younglingsSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some((slime) => slime.ageStage === "youngling") ||
      (entry.state?.ecosystem?.younglings || 0) > 0
  ),
  migrationSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some(
        (slime) =>
          slime.migration?.route ||
          ["migrating", "moving-range", "waiting-to-migrate", "holding-route", "watching-route"].includes(slime.intent)
      ) || (entry.state?.ecosystem?.migrations || 0) > 0
  ),
  apexPatrolSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some(
        (slime) =>
          slime.speciesId === "apex-snow" &&
          (slime.migration?.route || ["patrolling-rim", "holding-perimeter"].includes(slime.intent))
      ) ||
      (entry.state?.ecosystem?.activeRoutes || []).some(
        (route) => route.speciesId === "apex-snow" && ["patrolling-rim", "holding-perimeter"].includes(route.intent)
      )
  ),
  elderLedBehaviorSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some(
        (slime) =>
          slime.isLineageLeader &&
          ["leading-migration", "guarding-young", "patrolling-rim", "holding-lineage"].includes(slime.intent)
      ) ||
      (entry.state?.ecosystem?.familyStates || []).some((family) =>
        ["leading-migration", "following-elder", "guarding-young", "huddling-with-kin", "holding-lineage", "regrouping-lineage"].includes(family.dominantIntent)
      )
  ),
  younglingBehaviorSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some(
        (slime) => slime.ageStage === "youngling" && ["following-elder", "huddling-with-kin"].includes(slime.intent)
      ) ||
      (entry.state?.ecosystem?.activeRoutes || []).some(
        (route) => route.ageStage === "youngling" && ["following-elder", "huddling-with-kin"].includes(route.intent)
      ) ||
      (entry.state?.ecosystem?.familyStates || []).some((family) => family.younglings > 0 && family.dominantIntent === "following-elder")
  ),
  packSplitOrRegroupSeen: timeline.some(
    (entry) =>
      (entry.state?.slimes || []).some((slime) => ["splitting-range", "regrouping-lineage", "shadowing-elder", "huddling-with-kin", "holding-lineage"].includes(slime.intent)) ||
      (entry.state?.ecosystem?.familyStates || []).some((family) =>
        ["splitting-range", "regrouping-lineage", "following-elder", "shadowing-elder", "huddling-with-kin", "holding-lineage"].includes(family.dominantIntent)
      )
  ),
  slimepediaIdentityTextSeen: /lineages|ranges/i.test(slimepediaUi.detailText),
  slimepediaFamilyTextSeen: /families|younglings|elders/i.test(slimepediaUi.detailText),
  errors,
};

await page.screenshot({ path: path.join(outputDir, "slime-ecosystem-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "slime-ecosystem-check.json"),
  JSON.stringify({ timeline, slimepediaUi, summary, errors }, null, 2)
);

await browser.close();
process.exit(0);
