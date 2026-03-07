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

const readState = async () =>
  page.evaluate(() => {
    if (typeof window.render_game_to_text === "function") {
      return window.render_game_to_text();
    }
    return null;
  });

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

if (mode === "drag") {
  await page.click("#camera-toggle-btn");
  await page.waitForTimeout(80);

  const freeState = await readState();
  if (freeState) {
    fs.writeFileSync(path.join(outputDir, "hud-state-free.json"), freeState);
  }

  const canvas = page.locator("#game-canvas");
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error("Could not resolve #game-canvas bounds for drag capture.");
  }

  const startX = box.x + box.width * 0.58;
  const startY = box.y + box.height * 0.48;
  const endX = startX + 140;
  const endY = startY + 96;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(endX, endY, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(80);

  const dragState = await readState();
  if (dragState) {
    fs.writeFileSync(path.join(outputDir, "hud-state-drag.json"), dragState);
  }
}

if (mode === "hover") {
  const canvas = page.locator("#game-canvas");
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error("Could not resolve #game-canvas bounds for hover capture.");
  }

  const playerX = box.x + box.width * 0.5;
  const playerY = box.y + box.height * 0.58;
  await page.mouse.move(playerX, playerY);
  await page.waitForTimeout(90);

  const playerHoverState = await readState();
  if (playerHoverState) {
    fs.writeFileSync(path.join(outputDir, "hover-state-player.json"), playerHoverState);
  }

  const groundX = box.x + box.width * 0.64;
  const groundY = box.y + box.height * 0.72;
  await page.mouse.move(groundX, groundY);
  await page.waitForTimeout(90);

  const groundHoverState = await readState();
  if (groundHoverState) {
    fs.writeFileSync(path.join(outputDir, "hover-state-ground.json"), groundHoverState);
  }
}

if (mode === "slide") {
  const maxSteps = 40;
  let slideState = null;

  for (let step = 0; step < maxSteps; step += 1) {
    await page.evaluate(async () => {
      if (typeof window.advanceTime === "function") {
        await window.advanceTime(420);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 420));
    });

    const stateText = await readState();
    if (!stateText) {
      continue;
    }

    let parsed;
    try {
      parsed = JSON.parse(stateText);
    } catch {
      parsed = null;
    }

    if (
      parsed &&
      ((parsed.player && (parsed.player.sliding || parsed.player.surface === "frozen lake")) ||
        (parsed.wanderer && (parsed.wanderer.sliding || parsed.wanderer.surface === "frozen lake")))
    ) {
      slideState = stateText;
      break;
    }
  }

  if (slideState) {
    fs.writeFileSync(path.join(outputDir, "slide-state.json"), slideState);
  }
}

if (mode === "ambient") {
  const maxSteps = 12;
  let ambientState = null;

  for (let step = 0; step < maxSteps; step += 1) {
    await page.evaluate(async () => {
      if (typeof window.advanceTime === "function") {
        await window.advanceTime(360);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 360));
    });

    const stateText = await readState();
    if (!stateText) {
      continue;
    }

    let parsed;
    try {
      parsed = JSON.parse(stateText);
    } catch {
      parsed = null;
    }

    if (
      parsed &&
      parsed.ambient &&
      (parsed.ambient.shrinesAwake > 0 || parsed.ambient.lampFlares > 0 || parsed.ambient.crystalsAwake > 0)
    ) {
      ambientState = stateText;
      break;
    }
  }

  if (!ambientState) {
    ambientState = await readState();
  }

  if (ambientState) {
    fs.writeFileSync(path.join(outputDir, "ambient-state.json"), ambientState);
  }
}

if (mode === "tracks") {
  const maxSteps = 18;
  let trackState = null;

  for (let step = 0; step < maxSteps; step += 1) {
    await page.evaluate(async () => {
      if (typeof window.advanceTime === "function") {
        await window.advanceTime(380);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 380));
    });

    const stateText = await readState();
    if (!stateText) {
      continue;
    }

    let parsed;
    try {
      parsed = JSON.parse(stateText);
    } catch {
      parsed = null;
    }

    if (parsed && parsed.tracks && parsed.tracks.count >= 6 && parsed.tracks.nearby >= 2 && parsed.tracks.slime >= 1) {
      trackState = stateText;
      break;
    }
  }

  if (!trackState) {
    trackState = await readState();
  }

  if (trackState) {
    fs.writeFileSync(path.join(outputDir, "track-state.json"), trackState);
  }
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
  mode === "hud" || mode === "drag" || mode === "hover" || mode === "slide"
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
