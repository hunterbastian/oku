import fs from "node:fs";
import path from "node:path";
import playwright from "/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js";

const { chromium } = playwright;

const url = process.argv[2];
const outputDir = process.argv[3] || path.resolve("output/fog-check");
const mode = process.argv[4] || "wander";
const waitMs = Number.parseInt(process.argv[5] || "320", 10);

if (!url) {
  throw new Error("Usage: node capture-fog.mjs <url> [outputDir] [mode] [waitMs]");
}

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

page.on("pageerror", (err) => {
  errors.push({ type: "pageerror", text: String(err) });
});

await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(400);
await page.keyboard.press("Enter");
await page.waitForTimeout(150);

const startState = await page.evaluate(() => {
  if (typeof window.render_game_to_text === "function") {
    return window.render_game_to_text();
  }
  return null;
});

if (mode === "wander") {
  await page.keyboard.down("ArrowUp");
  await page.evaluate(async () => {
    if (typeof window.advanceTime === "function") {
      await window.advanceTime(220);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 220));
  });
  await page.keyboard.up("ArrowUp");
}

if (mode === "hud") {
  const readState = async () =>
    page.evaluate(() => {
      if (typeof window.render_game_to_text === "function") {
        return window.render_game_to_text();
      }
      return null;
    });

  await page.click("#camera-toggle-btn");
  await page.waitForTimeout(80);

  await page.keyboard.down("ArrowRight");
  await page.evaluate(async () => {
    if (typeof window.advanceTime === "function") {
      await window.advanceTime(460);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 460));
  });
  await page.keyboard.up("ArrowRight");

  const freeState = await readState();
  if (freeState) {
    fs.writeFileSync(path.join(outputDir, "hud-state-free.json"), freeState);
  }

  await page.click("#despawn-btn");
  await page.waitForTimeout(80);
  const despawnState = await readState();
  if (despawnState) {
    fs.writeFileSync(path.join(outputDir, "hud-state-despawn.json"), despawnState);
  }

  await page.click("#respawn-btn");
  await page.waitForTimeout(80);
}

await page.evaluate(async (duration) => {
  if (typeof window.advanceTime === "function") {
    await window.advanceTime(duration);
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, duration));
}, Number.isFinite(waitMs) ? waitMs : 320);

const shotPath = path.join(outputDir, "fog-shot.png");
const canvasBase64 =
  mode === "hud"
    ? ""
    : await page.evaluate(() => {
        let best = null;
        let bestArea = 0;
        for (const canvas of document.querySelectorAll("canvas")) {
          const area = (canvas.width || canvas.clientWidth || 0) * (canvas.height || canvas.clientHeight || 0);
          if (area > bestArea) {
            best = canvas;
            bestArea = area;
          }
        }
        if (!best || typeof best.toDataURL !== "function") {
          return "";
        }
        const dataUrl = best.toDataURL("image/png");
        const separator = dataUrl.indexOf(",");
        return separator === -1 ? "" : dataUrl.slice(separator + 1);
      });

if (canvasBase64) {
  fs.writeFileSync(shotPath, Buffer.from(canvasBase64, "base64"));
} else {
  await page.screenshot({ path: shotPath, type: "png" });
}

const state = await page.evaluate(() => {
  if (typeof window.render_game_to_text === "function") {
    return window.render_game_to_text();
  }
  return null;
});

if (state) {
  fs.writeFileSync(path.join(outputDir, "fog-state.json"), state);
}

if (startState) {
  fs.writeFileSync(path.join(outputDir, "fog-state-start.json"), startState);
}

if (errors.length) {
  fs.writeFileSync(path.join(outputDir, "fog-errors.json"), JSON.stringify(errors, null, 2));
}

await browser.close().catch(() => {});
process.exit(0);
