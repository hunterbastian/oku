import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2] || "http://127.0.0.1:4190";
const outputDir = process.argv[3] || path.resolve("output/observer-overlay-check");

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
await page.evaluate(() => {
  document.getElementById("start-btn")?.click();
});
await page.waitForTimeout(180);

const readState = async () => page.evaluate(() => JSON.parse(window.render_game_to_text?.() || "{}"));

const checkpoints = [0, 8000, 18000, 32000, 46000, 62000];
const timeline = [];
let elapsed = 0;

for (const checkpoint of checkpoints) {
  if (checkpoint > elapsed) {
    await page.evaluate((advanceBy) => {
      window.advanceTime?.(advanceBy);
    }, checkpoint - elapsed);
    await page.waitForTimeout(50);
    elapsed = checkpoint;
  }

  if (checkpoint === 18000 || checkpoint === 32000) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(90);
  }

  timeline.push({
    ms: checkpoint,
    state: await readState(),
  });
}

const buttonStateBeforeToggles = await page.evaluate(() =>
  [...document.querySelectorAll("[data-overlay-toggle]")].map((button) => ({
    overlay: button.getAttribute("data-overlay-toggle"),
    pressed: button.getAttribute("aria-pressed"),
    active: button.classList.contains("is-active"),
  }))
);

await page.keyboard.press("Digit1");
await page.waitForTimeout(70);
const territoriesOff = await readState();
await page.keyboard.press("Digit1");
await page.waitForTimeout(70);
const territoriesOn = await readState();

await page.click('[data-overlay-toggle="lineageColors"]');
await page.waitForTimeout(70);
const lineageOff = await readState();
await page.click('[data-overlay-toggle="lineageColors"]');
await page.waitForTimeout(70);
const lineageOn = await readState();

const finalState = await readState();
const hudState = await page.evaluate(() => ({
  hint: document.getElementById("hud-hint")?.textContent?.trim() || "",
  buttons: [...document.querySelectorAll("[data-overlay-toggle]")].map((button) => ({
    overlay: button.getAttribute("data-overlay-toggle"),
    pressed: button.getAttribute("aria-pressed"),
    active: button.classList.contains("is-active"),
  })),
}));

const allVisible = timeline.map((entry) => entry.state?.observer?.visible || {});
const summary = {
  observerStatePresent: Boolean(finalState.observer?.overlays),
  allButtonsPresent: buttonStateBeforeToggles.length === 5,
  territoryOverlayListed: allVisible.some((visible) => (visible.territories || []).length > 0),
  comfortOverlayListed: allVisible.some((visible) => (visible.comfortZones || []).length > 0),
  pressureOverlayListed: allVisible.some((visible) => (visible.pressureZones || []).length > 0),
  migrationOverlayListed: allVisible.some((visible) => (visible.migrationTrails || []).length > 0),
  lineageOverlayListed: allVisible.some((visible) => (visible.lineages || []).length > 0),
  territoryToggleOffWorks: territoriesOff.observer?.overlays?.territories === false,
  territoryToggleOnWorks: territoriesOn.observer?.overlays?.territories === true,
  lineageToggleOffWorks: lineageOff.observer?.overlays?.lineageColors === false,
  lineageToggleOnWorks: lineageOn.observer?.overlays?.lineageColors === true,
  activeOverlayCountRestored: (finalState.observer?.active || []).length === 5,
  hudMentionsOverlays: /overlay|territories|comfort|pressure|trails|lineages/i.test(hudState.hint),
  errors,
};

await page.screenshot({ path: path.join(outputDir, "observer-overlay-check.png"), scale: "css", type: "png" });
fs.writeFileSync(
  path.join(outputDir, "observer-overlay-check.json"),
  JSON.stringify(
    {
      timeline,
      buttonStateBeforeToggles,
      territoriesOff,
      territoriesOn,
      lineageOff,
      lineageOn,
      finalState,
      hudState,
      summary,
      errors,
    },
    null,
    2
  )
);

await browser.close();
