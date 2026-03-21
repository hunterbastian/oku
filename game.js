(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const menu = document.getElementById("menu");
  const startButton = document.getElementById("start-btn");
  const statusLine = document.getElementById("status-line");
  const cameraToggleButton = document.getElementById("camera-toggle-btn");
  const despawnButton = document.getElementById("despawn-btn");
  const respawnButton = document.getElementById("respawn-btn");
  const hudHint = document.getElementById("hud-hint");
  const lastUpdatedEl = document.getElementById("last-updated");

  // Set last-updated from the latest commit date via GitHub API
  fetch("https://api.github.com/repos/hunterbastian/oku/commits/master", { headers: { Accept: "application/vnd.github.v3+json" } })
    .then(r => r.json())
    .then(data => {
      if (data.commit && data.commit.committer.date) {
        const d = new Date(data.commit.committer.date);
        lastUpdatedEl.textContent = "last updated: " + d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      }
    })
    .catch(() => {});

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const TILE_W = 28;
  const TILE_H = 14;
  const BLOCK_H = 12;
  const WORLD_SIZE = 64;
  const FIXED_STEP = 1 / 60;
  const MAX_REAL_DT = 1 / 20;
  const CYCLE_DURATION = 300;

  ctx.imageSmoothingEnabled = false;

  const palette = {
    skyTop: "#07111b",
    skyBottom: "#15324a",
    fog: "rgba(190, 224, 255, 0.08)",
    fogBlue: "rgba(130, 188, 230, 0.1)",
    fogGlow: "rgba(205, 233, 255, 0.18)",
    moon: "#bfe4ff",
    crystalCore: "#edf7fb",
    crystalEdge: "#f9fdff",
    crystalMid: "#a3becb",
    crystalDeep: "#4c6676",
    crystalGlow: "rgba(188, 224, 240, 0.16)",
    crystalStone: "#6e7f8a",
    crystalGarden: "rgba(223, 238, 247, 0.22)",
    crystalInk: "rgba(72, 91, 103, 0.3)",
    rockTop: "#8da1b3",
    rockMid: "#5f7488",
    rockShadow: "#334658",
    rockSnow: "#dbeefc",
    lampPole: "#3e5062",
    lampMetal: "#8aa1b4",
    lampGlass: "#d5f0ff",
    lampGlow: "rgba(190, 228, 255, 0.22)",
    lampAura: "rgba(132, 188, 232, 0.16)",
    snowTop: "#98c7ea",
    snowEdge: "#dcefff",
    snowSide: "#3e6180",
    snowShadow: "#22384c",
    iceTop: "#71b7e8",
    iceEdge: "#d2f2ff",
    iceSide: "#284d6f",
    stoneTop: "#51657a",
    stoneEdge: "#a9c5de",
    stoneSide: "#263748",
    bark: "#1f2a38",
    branchSnow: "#c9eaff",
    pineDark: "#0f2938",
    pineMid: "#18384a",
    pineGlow: "#7fc7ff",
    ruin: "#495e73",
    rune: "#94d7ff",
    cloak: "#132031",
    cloakTrim: "#7fb9eb",
    wandererCloak: "#d8e0e4",
    wandererTrim: "#90a3ad",
    wandererFace: "#f4f6f7",
    wandererGlow: "rgba(225, 239, 246, 0.16)",
    eye: "#d5f7ff",
    slimeTop: "#f2fbff",
    slimeMid: "#d7eef8",
    slimeDeep: "#7ea6bc",
    slimeShadow: "rgba(39, 64, 80, 0.42)",
    slimeGlow: "rgba(191, 230, 255, 0.22)",
    shadow: "rgba(2, 6, 10, 0.4)",
  };

  const state = {
    mode: "menu",
    time: 0,
    wind: 0,
    worldSeed: 0,
    manualStepUntil: 0,
    world: null,
    spawns: {
      player: null,
      wanderer: null,
    },
    camera: {
      mode: "follow",
      x: 0,
      y: 0,
      z: 0,
    },
    stars: [],
    mountainBands: [],
    fogBanks: [],
    snowflakes: [],
    footprints: [],
    snowParticles: [],
    keys: Object.create(null),
    player: {
      active: true,
      x: 0,
      y: 0,
      z: 0,
      prevZ: 0,
      facing: 0,
      stride: 0,
      lantern: 0,
      pauseTimer: 0,
      retargetTimer: 0,
      stuckTimer: 0,
      stepAccum: 0,
      mode: "idle",
      target: null,
      intent: "idle",
      decisionCount: 0,
      seed: 3,
    },
    wanderer: {
      active: true,
      x: 0,
      y: 0,
      z: 0,
      prevZ: 0,
      facing: 0,
      stride: 0,
      lantern: 0,
      pauseTimer: 0,
      retargetTimer: 0,
      stuckTimer: 0,
      stepAccum: 0,
      mode: "idle",
      target: null,
      intent: "idle",
      decisionCount: 0,
      seed: 17,
    },
  };

  const patterns = createPatterns();
  initializeWorld();
  attachEvents();
  render();
  requestAnimationFrame(frame);

  function initializeWorld() {
    state.worldSeed = 100000 + Math.floor(Math.random() * 900000);
    state.world = buildWorld(state.worldSeed);
    const spawn = findSpawn(state.world);
    const wandererSpawn = findWandererSpawn(state.world, spawn);

    state.spawns.player = {
      x: spawn.x + 0.5,
      y: spawn.y + 0.5,
      z: spawn.height,
      facing: -Math.PI / 2,
    };
    state.spawns.wanderer = {
      x: wandererSpawn.x + 0.5,
      y: wandererSpawn.y + 0.5,
      z: wandererSpawn.height,
      facing: Math.PI * 0.35,
    };

    respawnPlayer();
    respawnWanderer();

    state.time = 0;
    state.wind = 0;
    state.camera.mode = "follow";
    state.camera.x = state.player.x;
    state.camera.y = state.player.y;
    state.camera.z = state.player.z;
    state.snowflakes = createSnowflakes(340);
    state.footprints = [];
    state.snowParticles = [];
    state.stars = createStars(64);
    state.mountainBands = createMountainBands();
    state.fogBanks = createFogBanks();

    updateStatusLine();
    syncHud();
    exposeHooks();
  }

  function respawnPlayer() {
    const spawn = state.spawns.player;
    if (!spawn) {
      return;
    }

    state.player.active = true;
    state.player.x = spawn.x;
    state.player.y = spawn.y;
    state.player.z = spawn.z;
    state.player.prevZ = spawn.z;
    state.player.facing = spawn.facing;
    state.player.stride = 0;
    state.player.lantern = 0;
    state.player.pauseTimer = 0.85;
    state.player.retargetTimer = 0.25;
    state.player.stuckTimer = 0;
    state.player.stepAccum = 0;
    state.player.mode = "wandering";
    state.player.target = null;
    state.player.intent = "settling";
    state.player.decisionCount = 0;
    state.player.seed = 3;
  }

  function respawnWanderer() {
    const spawn = state.spawns.wanderer;
    if (!spawn) {
      return;
    }

    state.wanderer.active = true;
    state.wanderer.x = spawn.x;
    state.wanderer.y = spawn.y;
    state.wanderer.z = spawn.z;
    state.wanderer.prevZ = spawn.z;
    state.wanderer.facing = spawn.facing;
    state.wanderer.stride = 0;
    state.wanderer.lantern = 0.18;
    state.wanderer.pauseTimer = 0.8;
    state.wanderer.retargetTimer = 0.25;
    state.wanderer.stuckTimer = 0;
    state.wanderer.stepAccum = 0;
    state.wanderer.mode = "wandering";
    state.wanderer.target = null;
    state.wanderer.intent = "settling";
    state.wanderer.decisionCount = 0;
    state.wanderer.seed = 17;
  }

  function exposeHooks() {
    window.render_game_to_text = () => {
      const observationOrigin = getObservationOrigin();
      const tile = getTile(Math.floor(observationOrigin.x), Math.floor(observationOrigin.y));
      const nearby = findNearbyPointsOfInterest(12, observationOrigin).map((point) => ({
        kind: point.kind,
        x: point.x,
        y: point.y,
        distance: round(point.distance, 2),
      }));
      const nearbySlimes = state.world.slimes
        .map((slime) => ({
          ...slime,
          distance: Math.hypot(slime.x - observationOrigin.x, slime.y - observationOrigin.y),
        }))
        .filter((slime) => slime.distance <= 10)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 4)
        .map((slime) => ({
          x: round(slime.x, 2),
          y: round(slime.y, 2),
          distance: round(slime.distance, 2),
          intent: slime.intent,
        }));
      const followTarget = getFollowTarget();

      return JSON.stringify({
        mode: state.mode,
        camera: {
          mode: state.camera.mode,
          target: followTarget ? (followTarget === state.player ? "player" : "wanderer") : null,
          x: round(state.camera.x, 2),
          y: round(state.camera.y, 2),
          z: round(state.camera.z, 2),
        },
        coords: "origin top-left, +x moves screen-right/down, +y moves screen-left/down",
        player: {
          active: state.player.active,
          x: round(state.player.x, 2),
          y: round(state.player.y, 2),
          z: round(state.player.z, 2),
          facing: facingLabel(state.player.facing),
          mode: state.player.mode,
          intent: state.player.intent,
        },
        wanderer: {
          active: state.wanderer.active,
          x: round(state.wanderer.x, 2),
          y: round(state.wanderer.y, 2),
          z: round(state.wanderer.z, 2),
          facing: facingLabel(state.wanderer.facing),
          mode: state.wanderer.mode,
          intent: state.wanderer.intent,
        },
        characters: {
          active: Number(state.player.active) + Number(state.wanderer.active),
        },
        world: {
          seed: state.worldSeed,
          biomes: state.world.biomeCounts,
          smallMountains: state.world.smallMountains.length,
          tallTrees: state.world.tallTrees,
          rocks: state.world.rocks.length,
          lamps: state.world.lamps.length,
          slimes: state.world.slimes.length,
        },
        biome: tile ? tile.label : "void",
        nearby,
        slimes: nearbySlimes,
        snow: {
          flakes: state.snowflakes.length,
          wind: round(state.wind, 2),
          intensity: round(0.62 + Math.abs(state.wind) * 0.05, 2),
        },
        fog: {
          banks: state.fogBanks.length,
          veil: round(0.22 + Math.sin(state.time * 0.12) * 0.04, 2),
        },
        crystals: state.world.crystals.length,
      });
    };

    window.advanceTime = (ms) => {
      const total = Math.max(0, ms || 0) / 1000;
      const steps = Math.max(1, Math.round(total / FIXED_STEP));
      const dt = total / steps;
      state.manualStepUntil = performance.now() + 1000;
      for (let index = 0; index < steps; index += 1) {
        update(Math.min(FIXED_STEP, dt || FIXED_STEP));
      }
      render();
    };
  }

  function attachEvents() {
    startButton.addEventListener("click", startGame);
    cameraToggleButton.addEventListener("click", toggleCameraMode);
    despawnButton.addEventListener("click", despawnAllCharacters);
    respawnButton.addEventListener("click", respawnAllCharacters);

    window.addEventListener("keydown", (event) => {
      const { code } = event;
      state.keys[code] = true;

      if (code === "Enter") {
        event.preventDefault();
      }

      const startKeys = ["Enter"];

      if (state.mode === "menu" && startKeys.includes(code)) {
        startGame();
      }

      if (code === "Escape") {
        toggleMenu();
      }

      if (code === "KeyF") {
        toggleFullscreen();
      }
    });

    window.addEventListener("keyup", (event) => {
      state.keys[event.code] = false;
    });

    document.addEventListener("fullscreenchange", render);
    window.addEventListener("resize", render);
  }

  function startGame() {
    state.mode = "playing";
    menu.classList.add("hidden");
    canvas.focus();
    updateStatusLine();
    syncHud();
  }

  function toggleMenu() {
    if (state.mode === "menu") {
      state.mode = "playing";
      menu.classList.add("hidden");
    } else {
      state.mode = "menu";
      menu.classList.remove("hidden");
    }
    updateStatusLine();
    syncHud();
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen();
  }

  function toggleCameraMode() {
    if (state.camera.mode === "follow") {
      const target = getFollowTarget();
      if (target) {
        state.camera.x = target.x;
        state.camera.y = target.y;
        state.camera.z = target.z;
      }
      state.camera.mode = "free";
    } else if (state.player.active) {
      state.camera.mode = "follow";
    }

    updateStatusLine();
    syncHud();
  }

  function despawnAllCharacters() {
    const target = getFollowTarget();
    if (target) {
      state.camera.x = target.x;
      state.camera.y = target.y;
      state.camera.z = target.z;
    }

    state.player.active = false;
    state.player.target = null;
    state.player.mode = "absent";
    state.player.intent = "despawned";
    state.player.stride = 0;
    state.player.lantern = 0;
    state.player.pauseTimer = 0;
    state.player.retargetTimer = 0;
    state.player.stuckTimer = 0;

    state.wanderer.active = false;
    state.wanderer.target = null;
    state.wanderer.mode = "absent";
    state.wanderer.intent = "despawned";
    state.wanderer.stride = 0;
    state.wanderer.lantern = 0;
    state.wanderer.pauseTimer = 0;
    state.wanderer.retargetTimer = 0;
    state.wanderer.stuckTimer = 0;

    state.camera.mode = "free";
    updateStatusLine();
    syncHud();
  }

  function respawnAllCharacters() {
    respawnPlayer();
    respawnWanderer();

    if (state.camera.mode === "follow") {
      state.camera.x = state.player.x;
      state.camera.y = state.player.y;
      state.camera.z = state.player.z;
    }

    updateStatusLine();
    syncHud();
  }

  function hasActiveCharacters() {
    return state.player.active || state.wanderer.active;
  }

  function getFollowTarget() {
    if (state.camera.mode !== "follow") {
      return null;
    }
    if (state.player.active) {
      return state.player;
    }
    return null;
  }

  function getObservationOrigin() {
    if (state.camera.mode === "free" || !state.player.active) {
      return state.camera;
    }
    return state.player;
  }

  function syncHud() {
    const freeCamera = state.camera.mode === "free";
    cameraToggleButton.textContent = freeCamera ? "Follow Player" : "Free Camera";
    cameraToggleButton.classList.toggle("is-active", freeCamera);
    cameraToggleButton.disabled = !state.player.active;
    despawnButton.disabled = !hasActiveCharacters();
    respawnButton.disabled = state.player.active && state.wanderer.active;

    if (!hasActiveCharacters()) {
      hudHint.textContent = "No characters spawned. Use respawn to bring them back.";
      return;
    }

    if (freeCamera) {
      hudHint.textContent = "Free camera: WASD or arrows pan, Shift moves faster.";
      return;
    }

    hudHint.textContent = "Follow camera active. The player leads and the view tracks them.";
  }

  function frame(now) {
    requestAnimationFrame(frame);

    const dt = Math.min(MAX_REAL_DT, ((frame.lastNow || now) && (now - (frame.lastNow || now))) / 1000);
    frame.lastNow = now;

    if (now > state.manualStepUntil) {
      update(dt || FIXED_STEP);
    }

    render();
  }

  function update(dt) {
    state.time += dt;
    state.wind = Math.sin(state.time * 0.22) * 0.85 + Math.cos(state.time * 0.07) * 0.35;

    if (state.mode === "playing") {
      if (state.player.active) {
        updatePlayer(dt);
        updateActorSnow(state.player, dt);
      }
      if (state.wanderer.active) {
        updateWanderer(dt);
        updateActorSnow(state.wanderer, dt);
      }
      updateSlimes(dt);
      updateCamera(dt);
      updateMapProps(dt);
      updateFootprints(dt);
      updateSnowParticles(dt);
      updateStatusLine();
    }

    updateSnowflakes(dt);
    updateFogBanks(dt);
    state.player.lantern = Math.max(0, state.player.lantern - dt * 0.8);
  }

  function updatePlayer(dt) {
    const player = state.player;

    if (!player.active) {
      return;
    }

    if (player.pauseTimer > 0) {
      player.pauseTimer = Math.max(0, player.pauseTimer - dt);
      player.stride *= 0.9;
    } else {
      player.retargetTimer = Math.max(0, player.retargetTimer - dt);

      if (!player.target || player.retargetTimer <= 0) {
        choosePlayerTarget();
      }

      if (player.target) {
        const targetX = player.target.x + 0.5;
        const targetY = player.target.y + 0.5;
        const dx = targetX - player.x;
        const dy = targetY - player.y;
        const distance = Math.hypot(dx, dy);

        if (distance < 0.18) {
          player.pauseTimer = 0.9 + hash2(player.seed, player.decisionCount, 509) * 1.2;
          player.intent = player.target.kind === "idle-step" ? "listening" : `observing-${player.target.kind}`;
          player.mode = "resting";
          player.target = null;
          player.retargetTimer = 0.45;
        } else {
          const dirX = dx / distance;
          const dirY = dy / distance;
          const speed = player.target.kind === "blue-crystal" ? 1.32 : player.target.kind === "moon-shrine" ? 1.48 : 1.72;
          const moved = moveActor(player, dirX * speed * dt, dirY * speed * dt, {
            avoidProps: true,
            avoidActor: state.wanderer,
          });

          player.facing = Math.atan2(dirY, dirX);

          if (moved) {
            player.stride += dt * speed * 4.5;
            player.stuckTimer = 0;
            player.mode = "wandering";
            player.intent = player.target.kind === "idle-step" ? "strolling" : `seeking-${player.target.kind}`;
          } else {
            player.stuckTimer += dt;
            player.stride *= 0.82;
            if (player.stuckTimer > 0.35) {
              player.target = null;
              player.retargetTimer = 0;
              player.mode = "rerouting";
              player.intent = "rerouting";
              player.stuckTimer = 0;
            }
          }
        }
      }
    }

    const nearbyCrystal = findClosestPoint(state.world.crystals, player, 6.5);
    const lanternTarget = nearbyCrystal
      ? 0.18 + (1 - nearbyCrystal.distance / 6.5) * 0.34
      : 0.08 + Math.sin(state.time * 0.8 + player.seed) * 0.04;
    player.lantern += (lanternTarget - player.lantern) * Math.min(1, dt * 4);

    const currentTile = getTile(Math.floor(player.x), Math.floor(player.y));
    const targetHeight = currentTile ? currentTile.height : 0;
    player.z += (targetHeight - player.z) * Math.min(1, dt * 8);
  }

  function updateWanderer(dt) {
    const wanderer = state.wanderer;

    if (!wanderer.active) {
      return;
    }

    if (wanderer.pauseTimer > 0) {
      wanderer.pauseTimer = Math.max(0, wanderer.pauseTimer - dt);
      wanderer.stride *= 0.9;
    } else {
      wanderer.retargetTimer = Math.max(0, wanderer.retargetTimer - dt);

      if (!wanderer.target || wanderer.retargetTimer <= 0) {
        chooseWandererTarget();
      }

      if (wanderer.target) {
        const targetX = wanderer.target.x + 0.5;
        const targetY = wanderer.target.y + 0.5;
        const dx = targetX - wanderer.x;
        const dy = targetY - wanderer.y;
        const distance = Math.hypot(dx, dy);

        if (distance < 0.22) {
          wanderer.pauseTimer = 0.7 + hash2(wanderer.seed, wanderer.decisionCount, 365) * 1.1;
          wanderer.intent = wanderer.target.kind === "idle-step" ? "listening" : `observing-${wanderer.target.kind}`;
          wanderer.mode = "resting";
          wanderer.target = null;
          wanderer.retargetTimer = 0.4;
        } else {
          const dirX = dx / distance;
          const dirY = dy / distance;
          const speed = wanderer.target.kind === "blue-crystal" ? 1.25 : 1.55;
          const moved = moveActor(wanderer, dirX * speed * dt, dirY * speed * dt, {
            avoidProps: true,
            avoidActor: state.player.active ? state.player : null,
          });

          wanderer.facing = Math.atan2(dirY, dirX);

          if (moved) {
            wanderer.stride += dt * speed * 4.2;
            wanderer.stuckTimer = 0;
            wanderer.mode = "wandering";
            wanderer.intent = wanderer.target.kind;
          } else {
            wanderer.stuckTimer += dt;
            wanderer.stride *= 0.82;
            if (wanderer.stuckTimer > 0.35) {
              wanderer.target = null;
              wanderer.retargetTimer = 0;
              wanderer.mode = "rerouting";
              wanderer.intent = "rerouting";
              wanderer.stuckTimer = 0;
            }
          }
        }
      }
    }

    const nearbyCrystal = findClosestPoint(state.world.crystals, wanderer, 5.5);
    const lanternTarget = nearbyCrystal
      ? 0.18 + (1 - nearbyCrystal.distance / 5.5) * 0.26
      : 0.1 + Math.sin(state.time * 0.9 + wanderer.seed) * 0.03;
    wanderer.lantern += (lanternTarget - wanderer.lantern) * Math.min(1, dt * 4);

    const currentTile = getTile(Math.floor(wanderer.x), Math.floor(wanderer.y));
    const targetHeight = currentTile ? currentTile.height : 0;
    wanderer.z += (targetHeight - wanderer.z) * Math.min(1, dt * 8);
  }

  function updateCamera(dt) {
    const camera = state.camera;
    const followTarget = getFollowTarget();

    if (camera.mode === "follow" && followTarget) {
      camera.x += (followTarget.x - camera.x) * Math.min(1, dt * 8);
      camera.y += (followTarget.y - camera.y) * Math.min(1, dt * 8);
    } else if (camera.mode === "free") {
      const up = (state.keys.KeyW || state.keys.ArrowUp) ? 1 : 0;
      const down = (state.keys.KeyS || state.keys.ArrowDown) ? 1 : 0;
      const left = (state.keys.KeyA || state.keys.ArrowLeft) ? 1 : 0;
      const right = (state.keys.KeyD || state.keys.ArrowRight) ? 1 : 0;
      const vertical = down - up;
      const horizontal = right - left;
      let dx = horizontal + vertical;
      let dy = vertical - horizontal;
      const magnitude = Math.hypot(dx, dy);

      if (magnitude > 0) {
        dx /= magnitude;
        dy /= magnitude;
        const speed = (state.keys.ShiftLeft || state.keys.ShiftRight) ? 8.2 : 5.1;
        camera.x = clamp(camera.x + dx * speed * dt, 1, WORLD_SIZE - 2);
        camera.y = clamp(camera.y + dy * speed * dt, 1, WORLD_SIZE - 2);
      }
    }

    const tile = getTile(Math.floor(camera.x), Math.floor(camera.y));
    const targetHeight = tile ? tile.height : 0;
    camera.z += (targetHeight - camera.z) * Math.min(1, dt * 6);
  }

  function updateSlimes(dt) {
    for (const slime of state.world.slimes) {
      slime.hop += dt * (4.4 + slime.speed * 1.8);
      slime.squish += ((slime.intent.startsWith("chasing") ? 1 : 0) - slime.squish) * Math.min(1, dt * 5);
      slime.retargetTimer = Math.max(0, slime.retargetTimer - dt);

      const chaseTarget = findNearestSlimeTarget(slime);

      if (chaseTarget) {
        slime.target = null;
        slime.intent = `chasing-${chaseTarget.name}`;
        const dx = chaseTarget.actor.x - slime.x;
        const dy = chaseTarget.actor.y - slime.y;
        const distance = Math.hypot(dx, dy);

        if (distance > 0.76) {
          const dirX = dx / distance;
          const dirY = dy / distance;
          slime.facing = Math.atan2(dirY, dirX);
          const moved = moveActor(slime, dirX * slime.speed * dt, dirY * slime.speed * dt, {
            avoidProps: true,
            avoidActor: chaseTarget.blocker,
          });

          if (!moved && slime.retargetTimer <= 0) {
            chooseSlimeWanderTarget(slime, 1, 3);
            slime.retargetTimer = 0.35;
            slime.intent = "skittering";
          }
        } else {
          slime.pauseTimer = 0.12 + hash2(slime.seed, state.time, 611) * 0.12;
          slime.intent = `menacing-${chaseTarget.name}`;
        }
      } else if (slime.pauseTimer > 0) {
        slime.pauseTimer = Math.max(0, slime.pauseTimer - dt);
      } else {
        if (!slime.target || slime.retargetTimer <= 0) {
          chooseSlimeWanderTarget(slime, 1, 4);
        }

        if (slime.target) {
          const targetX = slime.target.x + 0.5;
          const targetY = slime.target.y + 0.5;
          const dx = targetX - slime.x;
          const dy = targetY - slime.y;
          const distance = Math.hypot(dx, dy);

          if (distance < 0.18) {
            slime.target = null;
            slime.pauseTimer = 0.25 + hash2(slime.seed, state.time, 613) * 0.28;
            slime.intent = "lurking";
          } else {
            const dirX = dx / distance;
            const dirY = dy / distance;
            slime.facing = Math.atan2(dirY, dirX);
            const moved = moveActor(slime, dirX * slime.speed * 0.62 * dt, dirY * slime.speed * 0.62 * dt, {
              avoidProps: true,
            });
            slime.intent = moved ? "skittering" : "lurking";

            if (!moved) {
              slime.target = null;
              slime.retargetTimer = 0.2;
            }
          }
        }
      }

      const currentTile = getTile(Math.floor(slime.x), Math.floor(slime.y));
      const targetHeight = currentTile ? currentTile.height : slime.z;
      slime.z += (targetHeight - slime.z) * Math.min(1, dt * 8);
    }
  }

  function chooseWandererTarget() {
    const wanderer = state.wanderer;
    const nearbyPoints = [...state.world.crystals, ...state.world.landmarks, ...state.world.lamps]
      .map((point) => ({
        ...point,
        distance: Math.hypot(point.x + 0.5 - wanderer.x, point.y + 0.5 - wanderer.y),
      }))
      .filter((point) => point.distance < 18)
      .sort((a, b) => a.distance - b.distance);

    wanderer.decisionCount += 1;

    const prefersPoi = nearbyPoints.length > 0 && hash2(wanderer.seed, wanderer.decisionCount, 341) > 0.28;

    if (prefersPoi) {
      const pointIndex = Math.floor(hash2(wanderer.seed, wanderer.decisionCount, 347) * nearbyPoints.length);
      const chosenPoint = nearbyPoints[pointIndex];
      const approach = findApproachTile(chosenPoint.x, chosenPoint.y, wanderer.x, wanderer.y);

      if (approach) {
        wanderer.target = {
          x: approach.x,
          y: approach.y,
          kind: chosenPoint.kind,
        };
        wanderer.retargetTimer = 2.8 + hash2(wanderer.seed, wanderer.decisionCount, 349) * 2;
        wanderer.mode = "wandering";
        wanderer.intent = `seeking-${chosenPoint.kind}`;
        return;
      }
    }

    const fallback = findNearbyWalkableTile(
      Math.floor(wanderer.x),
      Math.floor(wanderer.y),
      2 + Math.floor(hash2(wanderer.seed, wanderer.decisionCount, 353) * 2),
      6 + Math.floor(hash2(wanderer.seed, wanderer.decisionCount, 359) * 4),
      wanderer.seed + wanderer.decisionCount * 17
    );

    if (fallback) {
      wanderer.target = {
        x: fallback.x,
        y: fallback.y,
        kind: "idle-step",
      };
      wanderer.retargetTimer = 2 + hash2(wanderer.seed, wanderer.decisionCount, 361) * 1.8;
      wanderer.mode = "wandering";
      wanderer.intent = "strolling";
      return;
    }

    wanderer.pauseTimer = 0.6;
    wanderer.mode = "resting";
    wanderer.intent = "still";
  }

  function choosePlayerTarget() {
    const player = state.player;
    const nearbyPoints = [...state.world.crystals, ...state.world.landmarks, ...state.world.lamps]
      .map((point) => ({
        ...point,
        distance: Math.hypot(point.x + 0.5 - player.x, point.y + 0.5 - player.y),
      }))
      .filter((point) => point.distance < 20)
      .sort((a, b) => a.distance - b.distance);

    player.decisionCount += 1;

    const prefersPoi = nearbyPoints.length > 0 && hash2(player.seed, player.decisionCount, 503) > 0.12;

    if (prefersPoi) {
      const focusCount = Math.min(nearbyPoints.length, 3);
      const pointIndex = Math.floor(hash2(player.seed, player.decisionCount, 507) * focusCount);
      const chosenPoint = nearbyPoints[pointIndex];
      const approach = findApproachTile(chosenPoint.x, chosenPoint.y, player.x, player.y);

      if (approach) {
        player.target = {
          x: approach.x,
          y: approach.y,
          kind: chosenPoint.kind,
        };
        player.retargetTimer = 3 + hash2(player.seed, player.decisionCount, 511) * 2.2;
        player.mode = "wandering";
        player.intent = `seeking-${chosenPoint.kind}`;
        return;
      }
    }

    const fallback = findNearbyWalkableTile(
      Math.floor(player.x),
      Math.floor(player.y),
      2 + Math.floor(hash2(player.seed, player.decisionCount, 513) * 2),
      7 + Math.floor(hash2(player.seed, player.decisionCount, 517) * 4),
      player.seed + player.decisionCount * 19
    );

    if (fallback) {
      player.target = {
        x: fallback.x,
        y: fallback.y,
        kind: "idle-step",
      };
      player.retargetTimer = 2.1 + hash2(player.seed, player.decisionCount, 519) * 1.7;
      player.mode = "wandering";
      player.intent = "strolling";
      return;
    }

    player.pauseTimer = 0.75;
    player.mode = "resting";
    player.intent = "still";
  }

  function chooseSlimeWanderTarget(slime, minRadius, maxRadius) {
    slime.decisionCount += 1;
    const fallback = findNearbyWalkableTile(
      Math.floor(slime.x),
      Math.floor(slime.y),
      minRadius,
      maxRadius,
      slime.seed + slime.decisionCount * 23
    );

    if (fallback) {
      slime.target = {
        x: fallback.x,
        y: fallback.y,
      };
      slime.retargetTimer = 0.8 + hash2(slime.seed, slime.decisionCount, 617) * 0.7;
      return;
    }

    slime.target = null;
    slime.pauseTimer = 0.25;
  }

  function findNearestSlimeTarget(slime) {
    const candidates = [
      state.player.active ? { actor: state.player, name: "player" } : null,
      state.wanderer.active ? { actor: state.wanderer, name: "wanderer" } : null,
    ]
      .filter(Boolean)
      .map((entry) => ({
        ...entry,
        distance: Math.hypot(entry.actor.x - slime.x, entry.actor.y - slime.y),
      }))
      .filter((entry) => entry.distance <= slime.sightRange)
      .sort((left, right) => left.distance - right.distance);

    if (!candidates.length) {
      return null;
    }

    const target = candidates[0];
    const blocker = candidates.find((entry) => entry.name !== target.name);

    return {
      actor: target.actor,
      name: target.name,
      distance: target.distance,
      blocker: blocker ? blocker.actor : null,
    };
  }

  function moveActor(actor, dx, dy, options = {}) {
    const nextX = clamp(actor.x + dx, 1, WORLD_SIZE - 2);
    const nextY = clamp(actor.y + dy, 1, WORLD_SIZE - 2);
    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const nextTile = getTile(Math.floor(nextX), Math.floor(nextY));

    if (!currentTile || !nextTile) {
      return false;
    }

    const heightDiff = Math.abs(nextTile.height - currentTile.height);
    if (heightDiff > 1.25) {
      return false;
    }

    if (options.avoidProps && (nextTile.tree || nextTile.landmark || nextTile.crystal || nextTile.rock || nextTile.lamp)) {
      return false;
    }

    const avoidActor = options.avoidActor || (options.avoidPlayer ? state.player : null);
    if (avoidActor) {
      const distanceToActor = Math.hypot(nextX - avoidActor.x, nextY - avoidActor.y);
      if (distanceToActor < 0.8) {
        return false;
      }
    }

    actor.x = nextX;
    actor.y = nextY;
    return true;
  }

  function updateMapProps(dt) {
    for (const landmark of state.world.landmarks) {
      landmark.glow = Math.max(0.08, landmark.glow - dt * 0.12);
    }

    for (const crystal of state.world.crystals) {
      crystal.resonance = Math.max(0, crystal.resonance - dt * 0.2);
    }

    for (const lamp of state.world.lamps) {
      lamp.glow = 0.28 + Math.sin(state.time * 1.4 + lamp.phase) * 0.03 + Math.cos(state.time * 0.7 + lamp.phase) * 0.02;
    }
  }

  function updateActorSnow(actor, dt) {
    const tile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const onSnow = tile && tile.type === "snow";
    const isMoving = actor.mode === "wandering" || actor.mode === "rerouting";

    // Footprints while walking on snow
    if (onSnow && isMoving) {
      actor.stepAccum += dt * 3.8;
      if (actor.stepAccum >= 1) {
        actor.stepAccum -= 1;
        // Alternate left/right foot offset perpendicular to facing
        const side = (state.footprints.length % 2 === 0) ? 1 : -1;
        const perpX = Math.cos(actor.facing + Math.PI * 0.5) * 0.06 * side;
        const perpY = Math.sin(actor.facing + Math.PI * 0.5) * 0.06 * side;
        state.footprints.push({
          x: actor.x + perpX,
          y: actor.y + perpY,
          z: actor.z,
          facing: actor.facing,
          age: 0,
          maxAge: 12 + Math.random() * 6,
        });
        // Cap footprints
        if (state.footprints.length > 120) {
          state.footprints.shift();
        }
      }
    } else {
      actor.stepAccum = 0;
    }

    // Kicked-up snow particles while walking
    if (onSnow && isMoving && Math.random() < 0.35) {
      const spread = 0.12;
      for (let i = 0; i < 2; i += 1) {
        state.snowParticles.push({
          x: actor.x + (Math.random() - 0.5) * spread,
          y: actor.y + (Math.random() - 0.5) * spread,
          z: actor.z,
          vx: -Math.cos(actor.facing) * (0.3 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.4,
          vy: -Math.sin(actor.facing) * (0.3 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.4,
          vz: 0.8 + Math.random() * 1.2,
          age: 0,
          maxAge: 0.4 + Math.random() * 0.35,
          size: Math.random() > 0.6 ? 2 : 1,
        });
      }
    }

    // Landing puff when dropping height
    const heightDrop = actor.prevZ - actor.z;
    if (onSnow && heightDrop > 0.3) {
      const puffCount = Math.min(12, Math.floor(heightDrop * 8));
      for (let i = 0; i < puffCount; i += 1) {
        const angle = (i / puffCount) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 0.5 + Math.random() * 1.0 + heightDrop * 0.6;
        state.snowParticles.push({
          x: actor.x,
          y: actor.y,
          z: actor.z,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          vz: 1.2 + Math.random() * 1.8,
          age: 0,
          maxAge: 0.5 + Math.random() * 0.4,
          size: Math.random() > 0.5 ? 2 : 1,
        });
      }
    }
    actor.prevZ = actor.z;
  }

  function updateFootprints(dt) {
    for (let i = state.footprints.length - 1; i >= 0; i -= 1) {
      state.footprints[i].age += dt;
      if (state.footprints[i].age >= state.footprints[i].maxAge) {
        state.footprints.splice(i, 1);
      }
    }
  }

  function updateSnowParticles(dt) {
    for (let i = state.snowParticles.length - 1; i >= 0; i -= 1) {
      const p = state.snowParticles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        state.snowParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vz -= 4.5 * dt;
      p.z += p.vz * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }

  function updateSnowflakes(dt) {
    const fallBoost = 0.96 + Math.sin(state.time * 0.7) * 0.06 + Math.cos(state.time * 0.34) * 0.04;

    for (const flake of state.snowflakes) {
      flake.phase += dt * flake.swaySpeed;
      flake.y += flake.fallSpeed * fallBoost * dt;
      flake.x += (state.wind * flake.windBias + Math.sin(flake.phase) * flake.swayAmount + Math.cos(flake.phase * 0.55) * flake.microDrift) * dt;
      flake.twinkle += dt * flake.twinkleSpeed;

      if (flake.y > HEIGHT + 22) {
        flake.y = -10 - hash2(flake.seed, state.time * 18 + 4, 13) * 34;
        flake.x = hash2(flake.seed, state.time * 12 + 9, 17) * WIDTH;
        flake.phase = hash2(flake.seed, state.time * 20 + 41, 9) * Math.PI * 2;
      }

      if (flake.x < -18) {
        flake.x = WIDTH + hash2(flake.seed, state.time * 10 + 23, 5) * 10;
      }
      if (flake.x > WIDTH + 18) {
        flake.x = -hash2(flake.seed, state.time * 10 + 31, 7) * 10;
      }
    }
  }

  function updateFogBanks(dt) {
    for (const bank of state.fogBanks) {
      bank.x += (bank.speed + state.wind * bank.windInfluence) * dt;
      bank.phase += dt * bank.phaseSpeed;

      if (bank.x - bank.width * 0.65 > WIDTH + 80) {
        bank.x = -bank.width * 0.7 - hash2(bank.seed, 71, 18) * 140;
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawSky();
    drawMountainBands();
    drawFogBanks("back");
    drawSnowflakes(0.75);
    drawWorld();
    drawFogBanks("front");
    drawSnowflakes(1.15);
    drawSnowVeil();
    drawAtmosphere();
  }

  function drawSky() {
    const phase = getDayPhase();
    const d = phase.daylight;
    const w = phase.warmth;

    // Night → day sky colors
    const skyTop = lerpColor("#07111b", "#2a3a52", d);
    const skyMid = lerpColor("#10253b", "#4a6882", d);
    const skyBottom = lerpColor("#15324a", "#7a9ab8", d);

    // Warm horizon tint during dawn/dusk
    const horizonWarm = w > 0 ? lerpColor(skyBottom, "#c4714a", w * 0.55) : skyBottom;

    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, skyTop);
    gradient.addColorStop(0.62, skyMid);
    gradient.addColorStop(1, horizonWarm);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Dawn/dusk horizon glow
    if (w > 0.01) {
      const glowColor = phase.dawn > phase.dusk
        ? `rgba(210, 130, 80, ${w * 0.14})`
        : `rgba(180, 100, 120, ${w * 0.14})`;
      const hGlow = ctx.createLinearGradient(0, HEIGHT * 0.55, 0, HEIGHT);
      hGlow.addColorStop(0, "rgba(0,0,0,0)");
      hGlow.addColorStop(1, glowColor);
      ctx.fillStyle = hGlow;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    drawStars();
    drawMoon();
    drawAurora();
  }

  function drawStars() {
    const phase = getDayPhase();
    const nightFade = 1 - phase.daylight;
    if (nightFade < 0.05) return;

    for (const star of state.stars) {
      const twinkle = 0.35 + Math.sin(state.time * star.speed + star.phase) * 0.2;
      ctx.fillStyle = `rgba(208, 233, 255, ${(0.28 + twinkle) * nightFade})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
  }

  function drawMoon() {
    const phase = getDayPhase();
    const nightFade = 1 - phase.daylight * 0.7;

    // Moon arcs across the sky: higher at midnight, lower toward horizons
    const arc = Math.sin(phase.t * Math.PI * 2) * 0.08;
    const moonX = WIDTH * 0.77;
    const moonY = HEIGHT * (0.16 + arc);

    const glowAlpha = 0.46 * nightFade;
    const glow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 52);
    glow.addColorStop(0, `rgba(195, 229, 255, ${glowAlpha})`);
    glow.addColorStop(1, "rgba(195, 229, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = nightFade;
    ctx.fillStyle = palette.moon;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(102, 150, 191, 0.25)";
    ctx.beginPath();
    ctx.arc(moonX + 6, moonY - 3, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawAurora() {
    const phase = getDayPhase();
    // Aurora strongest at deep night, fades during day
    const intensity = Math.pow(1 - phase.daylight, 1.5);
    if (intensity < 0.02) return;

    const baseY = 86 + Math.sin(state.time * 0.18) * 4;
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    for (let band = 0; band < 3; band += 1) {
      ctx.beginPath();
      ctx.moveTo(-20, baseY + band * 22);
      for (let x = -20; x <= WIDTH + 20; x += 18) {
        const sway = Math.sin(state.time * 0.3 + x * 0.016 + band) * (10 + band * 4);
        ctx.lineTo(x, baseY + band * 22 + sway);
      }
      ctx.lineTo(WIDTH + 20, -20);
      ctx.lineTo(-20, -20);
      ctx.closePath();

      const baseAlpha = (0.05 + band * 0.02) * intensity;
      // Add subtle green/purple shift at peak night
      const r = Math.round(111 - 30 * intensity);
      const g = Math.round(198 + 20 * intensity);
      const gradient = ctx.createLinearGradient(0, baseY, 0, baseY + 120);
      gradient.addColorStop(0, `rgba(${r}, ${g}, 255, ${baseAlpha})`);
      gradient.addColorStop(1, `rgba(${r}, ${g}, 255, 0)`);
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawMountainBands() {
    const scroll = (state.player.x + state.player.y) * 0.5;
    const phase = getDayPhase();
    const d = phase.daylight;
    const w = phase.warmth;

    // Day mountain colors are lighter/bluer
    const dayColors = [
      "rgba(40, 56, 72, 0.7)",
      "rgba(52, 74, 92, 0.65)",
      "rgba(68, 96, 118, 0.55)",
    ];
    // Dawn/dusk warm tinted mountain colors
    const warmColors = [
      "rgba(52, 32, 38, 0.85)",
      "rgba(62, 42, 48, 0.8)",
      "rgba(82, 56, 64, 0.7)",
    ];

    for (let i = 0; i < state.mountainBands.length; i += 1) {
      const band = state.mountainBands[i];
      ctx.beginPath();
      ctx.moveTo(-20, HEIGHT);
      for (let index = 0; index < band.points.length; index += 1) {
        const point = band.points[index];
        const x = point.x - scroll * band.parallax;
        const y = point.y + Math.sin(state.time * 0.08 + index * 0.3) * band.drift;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(WIDTH + 20, HEIGHT);
      ctx.closePath();

      // Blend between night, day, and warm colors
      if (w > 0.01) {
        ctx.fillStyle = warmColors[i] || band.color;
        ctx.globalAlpha = w;
        ctx.fill();
        ctx.fillStyle = band.color;
        ctx.globalAlpha = 1 - d - w * 0.5;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (d > 0.01) {
        ctx.fillStyle = dayColors[i] || band.color;
        ctx.globalAlpha = d;
        ctx.fill();
        ctx.fillStyle = band.color;
        ctx.globalAlpha = 1 - d;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = band.color;
        ctx.fill();
      }
    }
  }

  function drawWorld() {
    const camera = getCamera();
    const centerTileX = Math.floor(camera.focusX);
    const centerTileY = Math.floor(camera.focusY);
    const tiles = [];

    for (let y = centerTileY - 18; y <= centerTileY + 18; y += 1) {
      for (let x = centerTileX - 18; x <= centerTileX + 18; x += 1) {
        const tile = getTile(x, y);
        if (!tile) {
          continue;
        }
        tiles.push(tile);
      }
    }

    tiles.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.x - b.x);

    for (const tile of tiles) {
      const projected = projectTile(tile.x, tile.y, tile.height, camera);
      if (projected.y > HEIGHT + 40 || projected.y < -100 || projected.x < -140 || projected.x > WIDTH + 140) {
        continue;
      }
      drawTile(tile, projected);

      if (tile.tree) {
        drawTree(tile, projected);
      }
      if (tile.rock) {
        drawRock(tile, projected);
      }
      if (tile.landmark) {
        drawLandmark(tile, projected);
      }
      if (tile.lamp) {
        drawLamp(tile, projected);
      }
      if (tile.crystal) {
        drawCrystal(tile, projected);
      }
    }

    drawFootprints(camera);
    drawActors(camera);
    drawSnowParticles(camera);
  }

  function drawTile(tile, projected) {
    const top = { x: projected.x, y: projected.y - TILE_H / 2 };
    const right = { x: projected.x + TILE_W / 2, y: projected.y };
    const bottom = { x: projected.x, y: projected.y + TILE_H / 2 };
    const left = { x: projected.x - TILE_W / 2, y: projected.y };
    const topFace = [top, right, bottom, left];

    const eastHeight = getHeight(tile.x + 1, tile.y);
    const southHeight = getHeight(tile.x, tile.y + 1);
    const eastDrop = Math.max(0, tile.height - eastHeight);
    const southDrop = Math.max(0, tile.height - southHeight);

    const leftFace = southDrop
      ? [
          left,
          bottom,
          { x: bottom.x, y: bottom.y + southDrop * BLOCK_H },
          { x: left.x, y: left.y + southDrop * BLOCK_H },
        ]
      : null;

    const rightFace = eastDrop
      ? [
          bottom,
          right,
          { x: right.x, y: right.y + eastDrop * BLOCK_H },
          { x: bottom.x, y: bottom.y + eastDrop * BLOCK_H },
        ]
      : null;

    const tint = 0.06 + (tile.height / 10) * 0.08;

    if (leftFace) {
      fillFace(leftFace, sideColor(tile, "left", tint), patterns.side, 0.11);
    }
    if (rightFace) {
      fillFace(rightFace, sideColor(tile, "right", tint), patterns.side, 0.16);
    }

    fillFace(topFace, topColor(tile), topPattern(tile), 0.26);

    ctx.strokeStyle = edgeColor(tile);
    ctx.lineWidth = 1;
    strokeFace(topFace);

    if (tile.type === "snow" || tile.type === "stone") {
      ctx.strokeStyle = "rgba(220, 239, 255, 0.24)";
      ctx.beginPath();
      ctx.moveTo(top.x, top.y + 2);
      ctx.lineTo(right.x - 1, right.y + 1);
      ctx.stroke();
    }

    if (tile.type === "ice") {
      ctx.strokeStyle = "rgba(184, 239, 255, 0.3)";
      ctx.beginPath();
      ctx.moveTo(left.x + 4, left.y);
      ctx.lineTo(right.x - 3, right.y - 2);
      ctx.moveTo(left.x + 2, left.y + 3);
      ctx.lineTo(bottom.x, bottom.y - 2);
      ctx.stroke();
    }
  }

  function drawTree(tile, projected) {
    const tall = tile.tree === "tall-fir" || tile.tree === "tall-ghostpine";
    const ghostpine = tile.tree === "ghostpine" || tile.tree === "tall-ghostpine";
    const sway = Math.sin(state.time * 0.9 + tile.x * 0.8 + tile.y * 0.35) * 1.5;
    const baseX = projected.x + sway;
    const baseY = projected.y - 3;
    const shadowWidth = tall ? 12 : 9;
    const trunkWidth = tall ? 5 : 4;
    const trunkHeight = tall ? 24 : 16;
    const lowerWidth = tall ? 28 : 22;
    const middleWidth = tall ? 22 : 18;
    const upperWidth = tall ? 16 : 12;
    const topWidth = tall ? 10 : 0;

    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 5, shadowWidth, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.bark;
    ctx.fillRect(Math.round(baseX - trunkWidth / 2), Math.round(baseY - 6 - trunkHeight), trunkWidth, trunkHeight);

    drawTreeLayer(baseX, baseY - 6 - trunkHeight, lowerWidth, tall ? 14 : 12, palette.pineDark, palette.branchSnow);
    drawTreeLayer(baseX, baseY - 14 - trunkHeight, middleWidth, tall ? 12 : 10, palette.pineMid, "rgba(216, 239, 255, 0.7)");
    drawTreeLayer(baseX, baseY - 22 - trunkHeight, upperWidth, tall ? 10 : 8, "#234862", "rgba(216, 239, 255, 0.8)");
    if (tall) {
      drawTreeLayer(baseX, baseY - 30 - trunkHeight, topWidth, 7, "#2a536f", "rgba(226, 244, 255, 0.82)");
    }

    if (ghostpine) {
      ctx.fillStyle = "rgba(127, 199, 255, 0.12)";
      ctx.beginPath();
      ctx.arc(baseX, baseY - trunkHeight - (tall ? 18 : 8), tall ? 19 : 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTreeLayer(x, y, width, height, fill, frost) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y - height);
    ctx.lineTo(x + width / 2, y);
    ctx.lineTo(x, y + height * 0.15);
    ctx.lineTo(x - width / 2, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = frost;
    ctx.beginPath();
    ctx.moveTo(x, y - height + 2);
    ctx.lineTo(x + width / 2 - 2, y - 1);
    ctx.stroke();
  }

  function drawRock(tile, projected) {
    const rock = tile.rock;
    const baseX = projected.x;
    const baseY = projected.y + 1;

    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 4, 7 + rock.size * 2, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let index = 0; index < rock.pieces; index += 1) {
      const offset = index - (rock.pieces - 1) / 2;
      const pieceX = baseX + offset * rock.spread;
      const pieceY = baseY - rock.lift + Math.abs(offset) * 1.6;
      const width = 3.4 + rock.size * 2.2 - Math.abs(offset) * 0.8;
      const height = 4.2 + rock.size * 1.7 - Math.abs(offset) * 0.7;

      ctx.fillStyle = palette.rockShadow;
      ctx.beginPath();
      ctx.moveTo(pieceX - width, pieceY + 1.5);
      ctx.lineTo(pieceX - width * 0.42, pieceY - height * 0.6);
      ctx.lineTo(pieceX + width * 0.46, pieceY - height * 0.44);
      ctx.lineTo(pieceX + width, pieceY + 0.8);
      ctx.lineTo(pieceX + width * 0.25, pieceY + height * 0.68);
      ctx.lineTo(pieceX - width * 0.7, pieceY + height * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = palette.rockMid;
      ctx.beginPath();
      ctx.moveTo(pieceX - width * 0.72, pieceY + 1);
      ctx.lineTo(pieceX - width * 0.3, pieceY - height * 0.5);
      ctx.lineTo(pieceX + width * 0.5, pieceY - height * 0.2);
      ctx.lineTo(pieceX + width * 0.16, pieceY + height * 0.52);
      ctx.lineTo(pieceX - width * 0.48, pieceY + height * 0.44);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = palette.rockTop;
      ctx.beginPath();
      ctx.moveTo(pieceX - width * 0.28, pieceY - height * 0.45);
      ctx.lineTo(pieceX + width * 0.3, pieceY - height * 0.22);
      ctx.lineTo(pieceX + width * 0.05, pieceY + height * 0.08);
      ctx.lineTo(pieceX - width * 0.36, pieceY - height * 0.02);
      ctx.closePath();
      ctx.fill();

      if (rock.snowCap && index === 0) {
        ctx.fillStyle = "rgba(219, 238, 252, 0.86)";
        ctx.fillRect(Math.round(pieceX - width * 0.28), Math.round(pieceY - height * 0.5), Math.round(width * 0.55), 2);
      }
    }
  }

  function drawLandmark(tile, projected) {
    const glowStrength = tile.landmark.glow;
    const baseX = projected.x;
    const baseY = projected.y - 2;

    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 5, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.ruin;
    ctx.fillRect(Math.round(baseX - 3), Math.round(baseY - 20), 6, 18);
    ctx.fillRect(Math.round(baseX - 10), Math.round(baseY - 14), 4, 12);
    ctx.fillRect(Math.round(baseX + 6), Math.round(baseY - 16), 4, 14);

    ctx.fillStyle = `rgba(148, 215, 255, ${0.18 + glowStrength * 0.45})`;
    ctx.fillRect(Math.round(baseX - 1), Math.round(baseY - 16), 2, 10);
    ctx.fillRect(Math.round(baseX - 8), Math.round(baseY - 10), 1, 5);
    ctx.fillRect(Math.round(baseX + 7), Math.round(baseY - 12), 1, 5);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(127, 199, 255, ${0.06 + glowStrength * 0.16})`;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 12, 18 + glowStrength * 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLamp(tile, projected) {
    const lamp = tile.lamp;
    const flicker = 0.88 + Math.sin(state.time * 3.4 + lamp.phase) * 0.08;
    const glowStrength = lamp.glow * flicker;
    const baseX = projected.x;
    const baseY = projected.y - 1;

    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 5, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(132, 188, 232, ${0.04 + glowStrength * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 4, 20, 10 + glowStrength * 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = palette.lampPole;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY + 2);
    ctx.lineTo(baseX + lamp.sway, baseY - lamp.poleHeight);
    ctx.stroke();

    ctx.strokeStyle = palette.lampMetal;
    ctx.beginPath();
    ctx.moveTo(baseX + lamp.sway, baseY - lamp.poleHeight + 1);
    ctx.lineTo(baseX + 5 + lamp.sway, baseY - lamp.poleHeight + 1);
    ctx.stroke();

    ctx.fillStyle = palette.lampMetal;
    ctx.fillRect(Math.round(baseX + 3 + lamp.sway), Math.round(baseY - lamp.poleHeight + 1), 2, 2);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(190, 228, 255, ${0.08 + glowStrength * 0.24})`;
    ctx.beginPath();
    ctx.arc(baseX + 4 + lamp.sway, baseY - lamp.poleHeight + 4, 12 + glowStrength * 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.lampGlass;
    ctx.fillRect(Math.round(baseX + 2 + lamp.sway), Math.round(baseY - lamp.poleHeight + 2), 4, 5);
    ctx.fillStyle = `rgba(132, 188, 232, ${0.3 + glowStrength * 0.45})`;
    ctx.fillRect(Math.round(baseX + 3 + lamp.sway), Math.round(baseY - lamp.poleHeight + 3), 2, 3);
  }

  function drawCrystal(tile, projected) {
    const { crystal } = tile;
    const shimmer = 0.52 + Math.sin(state.time * 1.55 + crystal.phase) * 0.22;
    const glowStrength = crystal.glow + crystal.resonance * 0.24 + shimmer * 0.08;
    const baseX = projected.x;
    const baseY = projected.y - 1;

    ctx.strokeStyle = `rgba(223, 238, 247, ${0.12 + crystal.resonance * 0.06})`;
    ctx.lineWidth = 1;
    for (let ring = 0; ring < 3; ring += 1) {
      ctx.beginPath();
      ctx.ellipse(
        baseX,
        baseY + 4 + ring * 0.5,
        crystal.gardenWidth - ring * 3,
        crystal.gardenHeight - ring,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 5, crystal.gardenWidth * 0.52, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.crystalStone;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 2.5, crystal.plinthWidth, crystal.plinthHeight, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(236, 246, 252, 0.18)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 1.5, crystal.plinthWidth - 2, Math.max(1.2, crystal.plinthHeight - 1.2), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(188, 224, 240, ${0.04 + glowStrength * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(
      baseX,
      baseY - crystal.size * 5,
      crystal.gardenWidth * 0.92,
      10 + crystal.size * 6 + glowStrength * 10,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    for (let index = 0; index < crystal.shards; index += 1) {
      const offset = index - (crystal.shards - 1) / 2;
      const sway = Math.sin(state.time * 0.9 + crystal.phase + index * 0.7) * 0.22;
      const shardX = baseX + offset * crystal.spread + sway;
      const shardHeight = crystal.size * (9 + (index === crystal.focusShard ? 4.5 : 0) + index * 0.6);
      const shardWidth = index === crystal.focusShard ? 2.3 : 1.8;
      const lean = crystal.lean + offset * 0.45;

      ctx.fillStyle = index === crystal.focusShard ? palette.crystalCore : palette.crystalMid;
      ctx.beginPath();
      ctx.moveTo(shardX, baseY - shardHeight);
      ctx.lineTo(shardX + shardWidth + lean, baseY - shardHeight * 0.3);
      ctx.lineTo(shardX + shardWidth * 0.55, baseY + 1);
      ctx.lineTo(shardX - shardWidth * 0.9, baseY + 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(249, 253, 255, ${0.46 + shimmer * 0.18})`;
      ctx.beginPath();
      ctx.moveTo(shardX, baseY - shardHeight);
      ctx.lineTo(shardX - shardWidth * 0.78, baseY + 0.5);
      ctx.stroke();

      ctx.strokeStyle = `rgba(76, 102, 118, ${0.24 + glowStrength * 0.1})`;
      ctx.beginPath();
      ctx.moveTo(shardX + shardWidth * 0.48, baseY - shardHeight * 0.24);
      ctx.lineTo(shardX + shardWidth * 0.24, baseY + 0.5);
      ctx.stroke();

      const highlightY = baseY - shardHeight * (0.36 + ((Math.sin(state.time * 1.6 + crystal.phase) + 1) * 0.16));
      ctx.fillStyle = `rgba(249, 253, 255, ${0.16 + shimmer * 0.18})`;
      ctx.fillRect(Math.round(shardX), Math.round(highlightY), 1, 1);
    }

    ctx.fillStyle = `rgba(76, 102, 118, ${0.26 + glowStrength * 0.12})`;
    ctx.fillRect(Math.round(baseX - 2), Math.round(baseY + 1), 4, 1);
  }

  function drawFootprints(camera) {
    if (state.footprints.length === 0) return;

    for (const fp of state.footprints) {
      const projected = projectTile(fp.x, fp.y, fp.z, camera);
      if (projected.x < -20 || projected.x > WIDTH + 20 || projected.y < -20 || projected.y > HEIGHT + 20) {
        continue;
      }

      const fade = 1 - fp.age / fp.maxAge;
      const alpha = fade * 0.22;
      if (alpha < 0.01) continue;

      const px = Math.round(projected.x);
      const py = Math.round(projected.y);

      // Small dark indentation — 2 pixel dots offset by facing
      const along = 0.8;
      const dx = Math.round(Math.cos(fp.facing) * along);
      const dy = Math.round(Math.sin(fp.facing) * along * 0.5);

      ctx.fillStyle = `rgba(30, 55, 75, ${alpha})`;
      ctx.fillRect(px - dx, py - dy, 2, 1);
      ctx.fillRect(px + dx, py + dy, 2, 1);

      // Subtle rim highlight (displaced snow)
      const rimAlpha = fade * 0.1;
      ctx.fillStyle = `rgba(220, 240, 255, ${rimAlpha})`;
      ctx.fillRect(px - dx + 1, py - dy - 1, 1, 1);
      ctx.fillRect(px + dx + 1, py + dy - 1, 1, 1);
    }
  }

  function drawSnowParticles(camera) {
    if (state.snowParticles.length === 0) return;

    for (const p of state.snowParticles) {
      const projected = projectTile(p.x, p.y, p.z, camera);
      // Particles float above ground — subtract vz height
      const py = projected.y - Math.max(0, p.vz) * 3;
      if (projected.x < -10 || projected.x > WIDTH + 10 || py < -10 || py > HEIGHT + 10) {
        continue;
      }

      const fade = 1 - p.age / p.maxAge;
      const alpha = fade * 0.65;

      const px = Math.round(projected.x);
      const pyR = Math.round(py);

      ctx.fillStyle = `rgba(220, 240, 255, ${alpha})`;
      ctx.fillRect(px, pyR, p.size, p.size);

      // Brighter core for larger particles
      if (p.size > 1 && fade > 0.3) {
        ctx.fillStyle = `rgba(245, 252, 255, ${alpha * 0.5})`;
        ctx.fillRect(px, pyR, 1, 1);
      }
    }
  }

  function drawActors(camera) {
    const actors = [
      { kind: "player", actor: state.player },
      { kind: "wanderer", actor: state.wanderer },
      ...state.world.slimes.map((slime) => ({ kind: "slime", actor: slime })),
    ]
      .filter((entry) => entry.actor.active)
      .sort(
      (left, right) =>
        projectTile(left.actor.x, left.actor.y, left.actor.z, camera).y -
        projectTile(right.actor.x, right.actor.y, right.actor.z, camera).y
      );

    for (const entry of actors) {
      if (entry.kind === "player") {
        drawPlayerActor(entry.actor, camera);
      } else if (entry.kind === "wanderer") {
        drawWandererActor(entry.actor, camera);
      } else {
        drawSnowSlime(entry.actor, camera);
      }
    }
  }

  function getCloakSway(actor, scale) {
    const seed = actor.seed || 0;
    const windPush = clamp(state.wind * 1.95 * scale, -3.6 * scale, 3.6 * scale);
    const clothRipple = Math.sin(state.time * 2.2 + seed * 0.17) * 0.42 * scale;
    const strideRipple = Math.sin(actor.stride * 0.72 + state.time * 1.7 + seed * 0.09) * 0.92 * scale;
    const bodyLean = (Math.cos(actor.facing) * 0.35 + Math.sin(actor.facing) * 0.12) * scale;
    const hemShift = windPush + strideRipple * 0.52 + bodyLean;
    const shoulderShift = windPush * 0.24 + clothRipple * 0.45;
    const hemLift = Math.abs(windPush) * 0.32 + Math.abs(strideRipple) * 0.4;
    const centerPull = hemShift * 0.26 + clothRipple * 0.5;
    const trimShift = hemShift * 0.5 + clothRipple * 0.3;

    return {
      hemShift,
      shoulderShift,
      hemLift,
      centerPull,
      trimShift,
    };
  }

  function drawPlayerActor(actor, camera) {
    const bob = Math.sin(actor.stride) * 1.4;
    const projected = projectTile(actor.x, actor.y, actor.z, camera);
    const x = Math.round(projected.x);
    const y = Math.round(projected.y + bob - 10);
    const sway = getCloakSway(actor, 1);

    ctx.fillStyle = palette.shadow;
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y + 4, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (actor.lantern > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(127, 199, 255, ${0.08 + actor.lantern * 0.12})`;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y - 8, 28 + actor.lantern * 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = palette.cloak;
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 5 + sway.shoulderShift, y - 2);
    ctx.quadraticCurveTo(
      x + 5 + sway.trimShift,
      y + 3 + sway.hemLift * 0.18,
      x + 4 + sway.hemShift,
      y + 9 - sway.hemLift * 0.1
    );
    ctx.quadraticCurveTo(
      x + sway.centerPull,
      y + 12 + sway.hemLift,
      x - 4 + sway.hemShift * 0.65,
      y + 9 + sway.hemLift * 0.18
    );
    ctx.quadraticCurveTo(
      x - 6 + sway.trimShift * 0.35,
      y + 2.5,
      x - 5 + sway.shoulderShift,
      y - 2
    );
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.cloakTrim;
    ctx.beginPath();
    ctx.moveTo(x + 1, y - 10);
    ctx.quadraticCurveTo(
      x + 3 + sway.trimShift * 0.3,
      y - 1,
      x + sway.centerPull * 0.45,
      y + 7 + sway.hemLift * 0.2
    );
    ctx.stroke();

    ctx.fillStyle = "#d7e7f5";
    ctx.beginPath();
    ctx.arc(x, y - 14, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.eye;
    ctx.fillRect(x - 2, y - 15, 1, 1);
    ctx.fillRect(x + 1, y - 15, 1, 1);
  }

  function drawWandererActor(actor, camera) {
    const bob = Math.sin(actor.stride) * 1.1;
    const projected = projectTile(actor.x, actor.y, actor.z, camera);
    const x = Math.round(projected.x);
    const y = Math.round(projected.y + bob - 8);
    const sway = getCloakSway(actor, 0.72);

    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y + 4, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (actor.lantern > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(225, 239, 246, ${0.05 + actor.lantern * 0.12})`;
      ctx.beginPath();
      ctx.arc(projected.x, projected.y - 6, 16 + actor.lantern * 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = palette.wandererCloak;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + 4 + sway.shoulderShift, y - 2);
    ctx.quadraticCurveTo(
      x + 4 + sway.trimShift * 0.8,
      y + 2,
      x + 3 + sway.hemShift,
      y + 7 - sway.hemLift * 0.08
    );
    ctx.quadraticCurveTo(
      x + sway.centerPull * 0.75,
      y + 8.5 + sway.hemLift * 0.7,
      x - 3 + sway.hemShift * 0.58,
      y + 7 + sway.hemLift * 0.14
    );
    ctx.quadraticCurveTo(
      x - 4.5 + sway.trimShift * 0.25,
      y + 1.7,
      x - 4 + sway.shoulderShift,
      y - 2
    );
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = palette.wandererTrim;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y - 8);
    ctx.quadraticCurveTo(
      x + 2.4 + sway.trimShift * 0.22,
      y - 0.5,
      x + sway.centerPull * 0.35,
      y + 5.5 + sway.hemLift * 0.14
    );
    ctx.stroke();

    ctx.fillStyle = palette.wandererFace;
    ctx.beginPath();
    ctx.arc(x, y - 11, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(109, 135, 149, 0.8)";
    ctx.fillRect(x - 1, y - 12, 1, 1);
  }

  function drawSnowSlime(slime, camera) {
    const projected = projectTile(slime.x, slime.y, slime.z, camera);
    const bounce = Math.sin(slime.hop);
    const bob = Math.max(0, bounce) * 2.4;
    const squash = 1 - Math.max(0, bounce) * 0.18 + slime.squish * 0.06;
    const x = Math.round(projected.x);
    const y = Math.round(projected.y - 3 - bob);
    const width = 7 * squash;
    const height = 5 + Math.max(0, bounce) * 1.2;

    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y + 4, 6 + slime.squish, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(191, 230, 255, ${0.05 + Math.max(0, bounce) * 0.06})`;
    ctx.beginPath();
    ctx.arc(projected.x, projected.y, 10 + slime.squish * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.slimeDeep;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.slimeMid;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, width * 0.78, height * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.slimeTop;
    ctx.beginPath();
    ctx.ellipse(x - 1, y - 2, width * 0.44, height * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(38, 64, 82, 0.88)";
    ctx.fillRect(x - 2, y - 1, 1, 1);
    ctx.fillRect(x + 1, y - 1, 1, 1);

    if (slime.intent.startsWith("chasing") || slime.intent.startsWith("menacing")) {
      ctx.fillRect(x - 1, y + 1, 3, 1);
    }
  }

  function drawSnowflakes(depthThreshold) {
    const snowfallPulse = 0.96 + Math.sin(state.time * 0.66) * 0.05;

    for (const flake of state.snowflakes) {
      if ((depthThreshold < 1 && flake.depth >= 1) || (depthThreshold >= 1 && flake.depth < 1)) {
        continue;
      }

      const alpha = 0.34 + flake.depth * 0.52 + Math.sin(flake.twinkle) * 0.12;
      const px = Math.round(flake.x);
      const py = Math.round(flake.y);
      const layer = flake.depth > 1.24 ? 2 : flake.depth > 0.82 ? 1 : 0;
      const pixelSize = layer === 2 ? 2 : 1;
      const tailLength = layer === 2 ? 2 : layer === 1 ? 1 : 0;
      const tailStepX = Math.max(-1, Math.min(1, Math.round(Math.sin(flake.phase * 0.7) * 0.6 + state.wind * 0.12)));
      const tailStepY = layer === 2 ? 2 : 1;
      const bodyAlpha = alpha * snowfallPulse * (layer === 0 ? 0.5 : layer === 1 ? 0.66 : 0.8);

      for (let segment = tailLength; segment >= 1; segment -= 1) {
        const tailX = px - tailStepX * segment;
        const tailY = py - tailStepY * segment;
        const tailAlpha = bodyAlpha * (layer === 2 ? 0.12 : 0.08) * (1 + segment * 0.18);
        drawSnowPixel(tailX, tailY, pixelSize, tailAlpha, false, flake.variant, layer);
      }

      drawSnowPixel(px, py, pixelSize, bodyAlpha, true, flake.variant, layer);

      if (layer === 2 && flake.variant % 2 === 0) {
        drawSnowPixel(px + pixelSize, py + pixelSize, 1, bodyAlpha * 0.18, false, flake.variant, 1);
      }

      if (layer === 0 && Math.sin(flake.twinkle) > 0.78) {
        ctx.fillStyle = `rgba(243, 250, 255, ${bodyAlpha * 0.72})`;
        ctx.fillRect(px + 1, py, 1, 1);
      }

      if (layer === 2) {
        ctx.fillStyle = `rgba(235, 247, 255, ${bodyAlpha * 0.04})`;
        ctx.fillRect(px, py, 1 + pixelSize, 1);
      }
    }
  }

  function drawSnowPixel(x, y, size, alpha, core, variant = 0, layer = 1) {
    const px = Math.round(x);
    const py = Math.round(y);

    const fill =
      layer === 0
        ? `rgba(207, 228, 242, ${alpha})`
        : layer === 1
          ? `rgba(226, 243, 255, ${alpha})`
          : `rgba(239, 248, 255, ${alpha})`;

    ctx.fillStyle = fill;
    ctx.fillRect(px, py, size, size);

    if (!core) {
      if (layer === 2) {
        ctx.fillRect(px + 1, py, 1, 1);
      } else if (layer === 1 && variant % 2 === 1) {
        ctx.fillRect(px + 1, py + 1, 1, 1);
      }
      return;
    }

    if (layer === 0) {
      if (variant % 3 === 0) {
        ctx.fillRect(px + 1, py + 1, 1, 1);
      } else if (variant % 3 === 1) {
        ctx.fillRect(px - 1, py + 1, 1, 1);
      } else {
        ctx.fillRect(px, py + 1, 1, 1);
      }

      if (Math.sin(state.time * 0.8 + variant * 0.9) > 0.88) {
        ctx.fillStyle = `rgba(248, 252, 255, ${alpha * 0.7})`;
        ctx.fillRect(px, py - 1, 1, 1);
      }
      return;
    }

    if (layer === 1) {
      switch (variant % 4) {
        case 0:
          ctx.fillRect(px - 1, py + 1, 1, 1);
          ctx.fillRect(px + 1, py, 1, 1);
          break;
        case 1:
          ctx.fillRect(px - 1, py, 1, 1);
          ctx.fillRect(px, py + 1, 1, 1);
          break;
        case 2:
          ctx.fillRect(px + 1, py, 1, 1);
          ctx.fillRect(px + 1, py + 1, 1, 1);
          break;
        default:
          ctx.fillRect(px - 1, py + 1, 1, 1);
          ctx.fillRect(px, py - 1, 1, 1);
          break;
      }

      ctx.fillStyle = `rgba(245, 251, 255, ${alpha * 0.66})`;
      ctx.fillRect(px, py - 1, 1, 1);
      return;
    }

    switch (variant % 6) {
      case 0:
        ctx.fillRect(px - size, py + size, size, size);
        ctx.fillRect(px + size, py + size, size, size);
        ctx.fillRect(px, py - size, size, size);
        break;
      case 1:
        ctx.fillRect(px - size, py, size, size);
        ctx.fillRect(px + size, py, size, size);
        ctx.fillRect(px, py + size, size, size);
        break;
      case 2:
        ctx.fillRect(px + size, py, size, size);
        ctx.fillRect(px, py + size, size, size);
        ctx.fillRect(px + size, py + size, size, size);
        break;
      case 3:
        ctx.fillRect(px - size, py + size, size, size);
        ctx.fillRect(px, py + size, size, size);
        ctx.fillRect(px + size, py, size, size);
        break;
      case 4:
        ctx.fillRect(px - size, py, size, size);
        ctx.fillRect(px, py - size, size, size);
        ctx.fillRect(px + size, py + size, size, size);
        break;
      default:
        ctx.fillRect(px - size, py + size, size, size);
        ctx.fillRect(px + size, py, size, size);
        ctx.fillRect(px, py - size, size, size);
        break;
    }

    if (variant % 3 !== 2) {
      ctx.fillRect(px, py + size * 2, size, size);
    }

    ctx.fillStyle = `rgba(249, 252, 255, ${alpha * 0.7})`;
    ctx.fillRect(px, py - size, size, size);
  }

  function drawSnowVeil() {
    const phase = getDayPhase();
    const veilAlpha = (0.014 + Math.abs(state.wind) * 0.004) * (1 + phase.daylight * 0.5);
    const w = phase.warmth;

    // Shift veil color warm at dawn/dusk
    const vr = Math.round(228 + w * 20);
    const vg = Math.round(244 - w * 20);
    const vb = Math.round(255 - w * 40);

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    const veil = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    veil.addColorStop(0, `rgba(${vr}, ${vg}, ${vb}, 0)`);
    veil.addColorStop(0.45, `rgba(${vr}, ${vg}, ${vb}, ${veilAlpha * 0.45})`);
    veil.addColorStop(1, `rgba(${vr}, ${vg}, ${vb}, ${veilAlpha})`);
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = `rgba(232, 246, 255, ${0.008 + veilAlpha * 0.35})`;
    for (let x = -32; x < WIDTH + 32; x += 92) {
      const fall = (state.time * 102 + x * 0.35) % (HEIGHT + 72);
      const startX = Math.round(x + Math.sin(state.time * 0.85 + x * 0.04) * 2);
      const startY = Math.round(fall - 48);
      for (let segment = 0; segment < 3; segment += 1) {
        const segX = startX + (segment === 1 ? 1 : 0);
        const segY = startY + segment * 12;
        ctx.fillRect(segX, segY, 2, 2);
        if (segment === 1) {
          ctx.fillRect(segX, segY + 2, 1, 1);
        }
      }
    }

    ctx.restore();
  }

  function drawFogBanks(layer) {
    for (const bank of state.fogBanks) {
      if (bank.layer !== layer) {
        continue;
      }

      const bob = Math.sin(bank.phase + state.time * bank.bobSpeed) * bank.bobAmount;
      const driftX = bank.x + Math.sin(bank.phase * 0.7) * bank.sway;
      const driftY = bank.y + bob;
      const alpha = bank.alpha + Math.sin(bank.phase) * 0.03;

      ctx.save();
      ctx.globalCompositeOperation = bank.blend;

      const glow = ctx.createRadialGradient(
        driftX,
        driftY,
        bank.innerRadius,
        driftX,
        driftY,
        bank.width
      );
      glow.addColorStop(0, `rgba(214, 239, 255, ${alpha * 0.75})`);
      glow.addColorStop(0.48, `rgba(156, 203, 235, ${alpha * 0.5})`);
      glow.addColorStop(1, "rgba(156, 203, 235, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(driftX, driftY, bank.width, bank.height, bank.rotation, 0, Math.PI * 2);
      ctx.fill();

      const wispCount = bank.layer === "front" ? 4 : 3;
      for (let index = 0; index < wispCount; index += 1) {
        const offset = index - (wispCount - 1) / 2;
        const wispX = driftX + offset * bank.width * 0.28 + Math.sin(bank.phase * 1.3 + index) * 8;
        const wispY = driftY + offset * 4 + Math.cos(bank.phase * 1.1 + index) * 3;
        const wispGradient = ctx.createRadialGradient(
          wispX,
          wispY,
          bank.innerRadius * 0.35,
          wispX,
          wispY,
          bank.width * 0.5
        );
        wispGradient.addColorStop(0, `rgba(224, 244, 255, ${alpha * 0.34})`);
        wispGradient.addColorStop(1, "rgba(224, 244, 255, 0)");
        ctx.fillStyle = wispGradient;
        ctx.beginPath();
        ctx.ellipse(wispX, wispY, bank.width * 0.48, bank.height * 0.42, bank.rotation * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function drawAtmosphere() {
    const phase = getDayPhase();
    const d = phase.daylight;
    const w = phase.warmth;

    // Vignette: lighter during day
    const vignetteAlpha = 0.4 - d * 0.2;
    const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 40, WIDTH / 2, HEIGHT / 2, HEIGHT * 0.72);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, `rgba(0, 0, 0, ${vignetteAlpha})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Mist: brighter during day
    const mistAlpha = 0.12 + d * 0.06;
    const mist = ctx.createLinearGradient(0, HEIGHT * 0.42, 0, HEIGHT);
    mist.addColorStop(0, "rgba(150, 198, 232, 0)");
    mist.addColorStop(1, `rgba(150, 198, 232, ${mistAlpha})`);
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const lowFog = ctx.createLinearGradient(0, HEIGHT * 0.5, 0, HEIGHT);
    lowFog.addColorStop(0, "rgba(115, 168, 208, 0)");
    lowFog.addColorStop(0.68, `rgba(103, 155, 196, ${0.035 + d * 0.02})`);
    lowFog.addColorStop(1, `rgba(180, 213, 240, ${0.11 + d * 0.06})`);
    ctx.fillStyle = lowFog;
    ctx.fillRect(0, HEIGHT * 0.36, WIDTH, HEIGHT * 0.64);

    // Dawn/dusk warm overlay
    if (w > 0.01) {
      const warmR = phase.dawn > phase.dusk ? 200 : 170;
      const warmG = phase.dawn > phase.dusk ? 120 : 90;
      const warmB = phase.dawn > phase.dusk ? 70 : 110;
      ctx.fillStyle = `rgba(${warmR}, ${warmG}, ${warmB}, ${w * 0.04})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let index = 0; index < 3; index += 1) {
      const x = WIDTH * (0.18 + index * 0.31) + Math.sin(state.time * (0.1 + index * 0.03)) * 24;
      const y = HEIGHT * (0.75 + index * 0.03);
      const radius = 90 + index * 26;
      const glowAlpha = (0.05 + index * 0.018) * (1 - d * 0.4);
      const fogGlow = ctx.createRadialGradient(x, y, 10, x, y, radius);
      fogGlow.addColorStop(0, `rgba(210, 236, 255, ${glowAlpha})`);
      fogGlow.addColorStop(1, "rgba(210, 236, 255, 0)");
      ctx.fillStyle = fogGlow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

  }

  function getCamera() {
    return {
      focusX: state.camera.x,
      focusY: state.camera.y,
      focusZ: state.camera.z,
      x: WIDTH * 0.5 - (state.camera.x - state.camera.y) * (TILE_W / 2),
      y:
        HEIGHT * 0.58 -
        (state.camera.x + state.camera.y) * (TILE_H / 2) +
        state.camera.z * BLOCK_H,
    };
  }

  function projectTile(x, y, height, camera) {
    return {
      x: (x - y) * (TILE_W / 2) + camera.x,
      y: (x + y) * (TILE_H / 2) + camera.y - height * BLOCK_H,
    };
  }

  function buildWorld(worldSeed) {
    const heights = [];
    const lakeMask = [];
    const tiles = [];
    const landmarks = [];
    const crystals = [];
    const rocks = [];
    const lamps = [];
    const slimes = [];
    const smallMountains = createSmallMountainPeaks(worldSeed);
    const forestPatches = createForestBiomePatches(worldSeed);
    const biomeCounts = {
      forest: 0,
      snowPlains: 0,
      mountain: 0,
      frozenLake: 0,
    };
    let tallTrees = 0;
    const terrainSeed = worldSeed * 0.017;
    const ridgeSeed = worldSeed * 0.021;
    const driftSeed = worldSeed * 0.027;
    const basinSeed = worldSeed * 0.031;
    const biomeDetailSeed = worldSeed * 0.049;

    for (let y = 0; y < WORLD_SIZE; y += 1) {
      heights[y] = [];
      lakeMask[y] = [];
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        const terrain = fractalNoise(
          x * 0.08 + terrainSeed,
          y * 0.08 - terrainSeed * 0.72,
          14 + worldSeed * 0.13
        );
        const ridges =
          1 -
          Math.abs(
            fractalNoise(
              x * 0.045 + 21 + ridgeSeed,
              y * 0.045 - 13 - ridgeSeed * 0.45,
              3 + worldSeed * 0.09
            ) *
              2 -
              1
          );
        const drift = fractalNoise(
          x * 0.13 - 7 - driftSeed,
          y * 0.13 + 4 + driftSeed * 0.35,
          39 + worldSeed * 0.11
        );
        const basin = fractalNoise(
          x * 0.06 + 19 + basinSeed,
          y * 0.06 - 9 - basinSeed * 0.4,
          77 + worldSeed * 0.07
        );
        const nx = (x - WORLD_SIZE * 0.5) / (WORLD_SIZE * 0.5);
        const ny = (y - WORLD_SIZE * 0.5) / (WORLD_SIZE * 0.5);
        const radial = Math.hypot(nx, ny);
        const basinPull = Math.max(0, 0.38 - radial) * 7.5;
        const mountainLift = Math.max(0, radial - 0.24) * 6.6;
        const smallMountainLift = sampleSmallMountainLift(x, y, smallMountains);
        let height = 2 + Math.floor(terrain * 3.4 + ridges * 2.8 + drift * 1.3 + mountainLift + smallMountainLift - basinPull);
        const frozenBasin =
          (((basin < 0.22 && terrain < 0.63 && radial < 0.58) || (radial < 0.2 && drift < 0.52)) &&
            smallMountainLift < 0.8);

        if (frozenBasin) {
          height = 2 + Math.floor(drift * 1.2);
        }

        height = clamp(height, 1, 9);
        heights[y][x] = height;
        lakeMask[y][x] = frozenBasin;
      }
    }

    for (let y = 0; y < WORLD_SIZE; y += 1) {
      tiles[y] = [];
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        const height = heights[y][x];
        const slope = localSlope(heights, x, y);
        const lake = lakeMask[y][x];
        const mountainInfluence = sampleMountainInfluence(x, y, smallMountains);
        const biomeDetail = fractalNoise(
          x * 0.088 - biomeDetailSeed,
          y * 0.088 + biomeDetailSeed * 0.27,
          433 + worldSeed * 0.025
        );
        const forestInfluence = sampleForestBiomeInfluence(x, y, forestPatches);
        const canSupportForest = slope <= 1.35 && height >= 2 && height <= 7;
        const forestSignal =
          forestInfluence +
          (biomeDetail - 0.5) * 0.22 +
          (height <= 5 ? 0.07 : 0) -
          mountainInfluence * 0.22 -
          slope * 0.04;
        const biome = lake
          ? "frozenLake"
          : mountainInfluence > 0.34 || (height >= 8 && slope > 1)
            ? "mountain"
            : canSupportForest && forestSignal > 0.22
              ? "forest"
              : "snowPlains";
        biomeCounts[biome] += 1;
        const treeChance = hash2(x * 19 + worldSeed * 0.013, y * 13 - worldSeed * 0.009, 91 + worldSeed * 0.05);
        const treeVariantChance = hash2(x * 17 - worldSeed * 0.01, y * 23 + worldSeed * 0.015, 95 + worldSeed * 0.02);
        const ruinChance = hash2(x * 7 + worldSeed * 0.007, y * 11 + worldSeed * 0.014, 123 + worldSeed * 0.04);
        const crystalChance = hash2(x * 23 - worldSeed * 0.011, y * 17 + worldSeed * 0.018, 201 + worldSeed * 0.03);
        const crystalField = fractalNoise(
          x * 0.11 + 5 + worldSeed * 0.009,
          y * 0.11 - 8 - worldSeed * 0.012,
          203 + worldSeed * 0.04
        );
        const slimeChance = hash2(x * 31 + worldSeed * 0.012, y * 29 - worldSeed * 0.018, 263 + worldSeed * 0.021);
        const slimeField = fractalNoise(
          x * 0.12 - 6 + worldSeed * 0.014,
          y * 0.12 + 8 - worldSeed * 0.01,
          269 + worldSeed * 0.03
        );
        const rockChance = hash2(x * 29 + worldSeed * 0.02, y * 31 - worldSeed * 0.016, 271 + worldSeed * 0.02);
        const rockField = fractalNoise(
          x * 0.16 - 3 + worldSeed * 0.01,
          y * 0.16 + 7 - worldSeed * 0.008,
          287 + worldSeed * 0.03
        );
        const lampChance = hash2(x * 37 - worldSeed * 0.021, y * 41 + worldSeed * 0.017, 303 + worldSeed * 0.025);

        const tile = {
          x,
          y,
          height,
          slope,
          type: lake ? "ice" : height >= 8 && slope > 1 ? "stone" : "snow",
          biome,
          label: lake
            ? "frozen lake"
            : mountainInfluence > 0.34
              ? "small snow mountain"
              : biome === "forest"
                ? "snow forest"
                : biome === "snowPlains"
                  ? "snow plains"
                  : height >= 8 && slope > 1
                    ? "moonlit ridge"
                    : "taiga snowfield",
          tree: null,
          landmark: null,
          crystal: null,
          rock: null,
          lamp: null,
        };

        const treeThreshold = biome === "forest" ? 0.68 : 0.972;
        if (tile.type === "snow" && slope <= 1.1 && height >= 2 && height <= 7 && treeChance > treeThreshold) {
          if (biome === "forest" && treeChance > 0.93 && treeVariantChance > 0.78) {
            tile.tree = "tall-ghostpine";
            tallTrees += 1;
          } else if (biome === "forest" && treeVariantChance > 0.9) {
            tile.tree = "tall-fir";
            tallTrees += 1;
          } else {
            tile.tree = treeChance > 0.94 ? "ghostpine" : "fir";
          }
        }

        if (!lake && slope <= 1 && ruinChance > 0.974) {
          tile.landmark = {
            kind: ruinChance > 0.988 ? "watch-stone" : "rune-monolith",
            x,
            y,
            glow: 0.18 + hash2(x, y, 141) * 0.22,
          };
          landmarks.push(tile.landmark);
        }

        if (
          !lake &&
          !tile.tree &&
          !tile.landmark &&
          slope <= 1 &&
          height >= 2 &&
          height <= 7 &&
          crystalField > 0.43 &&
          crystalChance > (tile.type === "stone" ? 0.968 : 0.979)
        ) {
          tile.crystal = {
            kind: "blue-crystal",
            x,
            y,
            glow: 0.18 + hash2(x, y, 214) * 0.12,
            resonance: 0,
            phase: hash2(x, y, 219) * Math.PI * 2,
            size: 0.92 + hash2(x, y, 225) * 0.95,
            spread: 2.4 + hash2(x, y, 229) * 1.4,
            shards: 2 + Math.floor(hash2(x, y, 233) * 2),
            focusShard: Math.floor(hash2(x, y, 237) * 2.99),
            lean: -0.26 + hash2(x, y, 239) * 0.52,
            plinthWidth: 4.3 + hash2(x, y, 243) * 1.8,
            plinthHeight: 1.8 + hash2(x, y, 247) * 0.7,
            gardenWidth: 8 + hash2(x, y, 251) * 4,
            gardenHeight: 2.6 + hash2(x, y, 257) * 1.2,
          };
          tile.crystal.focusShard = Math.min(tile.crystal.focusShard, tile.crystal.shards - 1);
          crystals.push(tile.crystal);
        }

        if (
          !lake &&
          !tile.tree &&
          !tile.landmark &&
          !tile.crystal &&
          slope <= 1.35 &&
          height >= 2 &&
          height <= 8 &&
          rockField > 0.41 &&
          rockChance > (tile.type === "stone" ? 0.94 : 0.965)
        ) {
          tile.rock = createRockProp(x, y, height, worldSeed, tile.type);
          rocks.push(tile.rock);
        }

        if (
          !lake &&
          !tile.tree &&
          !tile.landmark &&
          !tile.crystal &&
          !tile.rock &&
          slope <= 1 &&
          height >= 2 &&
          height <= 6 &&
          lampChance > 0.9976
        ) {
          tile.lamp = createLampProp(x, y, height, worldSeed);
          lamps.push(tile.lamp);
        }

        if (
          tile.type === "snow" &&
          !tile.tree &&
          !tile.landmark &&
          !tile.crystal &&
          !tile.rock &&
          !tile.lamp &&
          slope <= 1 &&
          height >= 2 &&
          height <= 6 &&
          slimeField > 0.46 &&
          slimeChance > (biome === "forest" ? 0.972 : 0.986)
        ) {
          slimes.push(createSnowSlime(x, y, height, worldSeed, slimes.length));
        }

        tiles[y][x] = tile;
      }
    }

    ensureLandmarkNearCenter(tiles, landmarks, heights);
    ensureCrystalNearCenter(tiles, crystals, heights);
    ensureLampNearCenter(tiles, lamps, heights, worldSeed);
    ensureSlimesNearCenter(tiles, slimes, heights, worldSeed);

    const finalRocks = [];
    const finalLamps = [];
    for (const row of tiles) {
      for (const tile of row) {
        if (tile.rock) {
          finalRocks.push(tile.rock);
        }
        if (tile.lamp) {
          finalLamps.push(tile.lamp);
        }
      }
    }

    return {
      heights,
      tiles,
      landmarks,
      crystals,
      biomeCounts,
      smallMountains,
      tallTrees,
      rocks: finalRocks,
      lamps: finalLamps,
      slimes,
    };
  }

  function createSnowSlime(x, y, height, worldSeed, index) {
    const seed = worldSeed * 0.01 + index * 17 + x * 0.7 + y * 0.4;
    return {
      kind: "snow-slime",
      active: true,
      x: x + 0.5,
      y: y + 0.5,
      z: height,
      facing: hash2(x, y, 521 + worldSeed * 0.01) * Math.PI * 2,
      hop: hash2(x, y, 523 + worldSeed * 0.01) * Math.PI * 2,
      pauseTimer: hash2(x, y, 527 + worldSeed * 0.01) * 0.35,
      retargetTimer: 0,
      target: null,
      intent: "lurking",
      squish: 0,
      speed: 0.9 + hash2(x, y, 529 + worldSeed * 0.01) * 0.42,
      sightRange: 7.8 + hash2(x, y, 533 + worldSeed * 0.01) * 2.8,
      decisionCount: 0,
      seed,
    };
  }

  function ensureSlimesNearCenter(tiles, slimes, heights, worldSeed) {
    const center = Math.floor(WORLD_SIZE / 2);
    const nearbyCount = slimes.filter((slime) => Math.hypot(slime.x - (center + 0.5), slime.y - (center + 0.5)) < 12).length;
    const needed = Math.max(0, 2 - nearbyCount);

    for (let created = 0; created < needed; created += 1) {
      let placed = false;
      for (let radius = 6; radius < 16 && !placed; radius += 1) {
        for (let offsetY = -radius; offsetY <= radius && !placed; offsetY += 1) {
          for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
            const x = center + offsetX;
            const y = center + offsetY;
            const tile = getTileFrom(tiles, x, y);
            if (!tile || tile.type !== "snow" || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp) {
              continue;
            }
            if (heights[y][x] < 2 || heights[y][x] > 6 || Math.hypot(offsetX, offsetY) < 5) {
              continue;
            }
            if (slimes.some((slime) => Math.hypot(slime.x - (x + 0.5), slime.y - (y + 0.5)) < 1.8)) {
              continue;
            }
            slimes.push(createSnowSlime(x, y, heights[y][x], worldSeed, slimes.length + created));
            placed = true;
            break;
          }
        }
      }
    }

    const totalNeeded = Math.max(0, 5 - slimes.length);
    for (let created = 0; created < totalNeeded; created += 1) {
      let placed = false;
      for (let radius = 10; radius < 24 && !placed; radius += 1) {
        for (let offsetY = -radius; offsetY <= radius && !placed; offsetY += 1) {
          for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
            const x = center + offsetX;
            const y = center + offsetY;
            const tile = getTileFrom(tiles, x, y);
            if (!tile || tile.type !== "snow" || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp) {
              continue;
            }
            if (heights[y][x] < 2 || heights[y][x] > 6 || Math.hypot(offsetX, offsetY) < 8) {
              continue;
            }
            if (slimes.some((slime) => Math.hypot(slime.x - (x + 0.5), slime.y - (y + 0.5)) < 2.2)) {
              continue;
            }
            slimes.push(createSnowSlime(x, y, heights[y][x], worldSeed, slimes.length + created));
            placed = true;
            break;
          }
        }
      }
    }
  }

  function createForestBiomePatches(worldSeed) {
    const patches = [];
    const center = WORLD_SIZE * 0.5;
    const patchCount = 8 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 441) * 4);

    for (let index = 0; index < patchCount; index += 1) {
      const angle = (Math.PI * 2 * index) / patchCount + hash2(index, worldSeed * 0.01, 447) * 0.9;
      const radius = 12 + hash2(index, worldSeed * 0.02, 453) * 16;
      const jitterX = -4 + hash2(index, worldSeed * 0.03, 459) * 8;
      const jitterY = -4 + hash2(index, worldSeed * 0.04, 463) * 8;
      const x = clamp(Math.round(center + Math.cos(angle) * radius + jitterX), 6, WORLD_SIZE - 7);
      const y = clamp(Math.round(center + Math.sin(angle) * radius + jitterY), 6, WORLD_SIZE - 7);

      patches.push({
        x,
        y,
        radius: 9 + hash2(index, worldSeed * 0.05, 467) * 7,
        strength: 0.52 + hash2(index, worldSeed * 0.06, 479) * 0.24,
        softness: 0.62 + hash2(index, worldSeed * 0.07, 487) * 0.32,
      });
    }

    return patches;
  }

  function sampleForestBiomeInfluence(x, y, patches) {
    let influence = 0;

    for (const patch of patches) {
      const distance = Math.hypot(x - patch.x, y - patch.y);
      if (distance > patch.radius) {
        continue;
      }

      const falloff = 1 - distance / patch.radius;
      influence += patch.strength * falloff * (0.65 + patch.softness * 0.55);
    }

    return Math.min(1.2, influence);
  }

  function createSmallMountainPeaks(worldSeed) {
    const peaks = [];
    const center = WORLD_SIZE * 0.5;
    const peakCount = 4 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 371) * 3);

    for (let index = 0; index < peakCount; index += 1) {
      const angle = (Math.PI * 2 * index) / peakCount + hash2(index, worldSeed * 0.01, 377) * 0.95;
      const radius = 10 + hash2(index, worldSeed * 0.02, 383) * 12;
      const jitterX = -2.4 + hash2(index, worldSeed * 0.03, 389) * 4.8;
      const jitterY = -2.4 + hash2(index, worldSeed * 0.04, 397) * 4.8;
      const x = clamp(Math.round(center + Math.cos(angle) * radius + jitterX), 5, WORLD_SIZE - 6);
      const y = clamp(Math.round(center + Math.sin(angle) * radius + jitterY), 5, WORLD_SIZE - 6);

      peaks.push({
        x,
        y,
        radius: 3.8 + hash2(index, worldSeed * 0.05, 401) * 3.6,
        height: 1.7 + hash2(index, worldSeed * 0.06, 409) * 2.9,
        shoulder: 0.45 + hash2(index, worldSeed * 0.07, 419) * 0.35,
      });
    }

    return peaks;
  }

  function sampleSmallMountainLift(x, y, peaks) {
    let total = 0;

    for (const peak of peaks) {
      const distance = Math.hypot(x - peak.x, y - peak.y);
      if (distance > peak.radius) {
        continue;
      }

      const falloff = 1 - distance / peak.radius;
      total += peak.height * falloff * falloff * (1 + peak.shoulder * falloff);
    }

    return total;
  }

  function sampleMountainInfluence(x, y, peaks) {
    let influence = 0;

    for (const peak of peaks) {
      const distance = Math.hypot(x - peak.x, y - peak.y);
      if (distance > peak.radius * 1.15) {
        continue;
      }
      influence = Math.max(influence, 1 - distance / (peak.radius * 1.15));
    }

    return influence;
  }

  function createRockProp(x, y, height, worldSeed, tileType) {
    return {
      kind: tileType === "stone" ? "ridge-rock" : "snow-rock",
      x,
      y,
      pieces: 2 + Math.floor(hash2(x + worldSeed * 0.01, y, 321) * 2),
      size: 0.9 + hash2(x, y + worldSeed * 0.01, 327) * 0.8,
      spread: 3 + hash2(x, y, 333 + worldSeed * 0.01) * 2.2,
      lift: 1.6 + hash2(x, y, 339 + worldSeed * 0.01) * 1.4,
      snowCap: tileType === "snow",
    };
  }

  function createLampProp(x, y, height, worldSeed) {
    return {
      kind: "frost-lamp",
      x,
      y,
      glow: 0.3 + hash2(x, y, 345 + worldSeed * 0.01) * 0.14,
      phase: hash2(x + worldSeed * 0.01, y, 351) * Math.PI * 2,
      poleHeight: 12 + Math.floor(hash2(x, y + worldSeed * 0.01, 357) * 4),
      sway: -0.35 + hash2(x, y, 363 + worldSeed * 0.01) * 0.7,
    };
  }

  function ensureLandmarkNearCenter(tiles, landmarks, heights) {
    const center = Math.floor(WORLD_SIZE / 2);

    for (let radius = 3; radius < 14; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const x = center + offsetX;
          const y = center + offsetY;
          const tile = getTileFrom(tiles, x, y);
          if (!tile || tile.type === "ice" || tile.landmark || tile.rock || tile.lamp || heights[y][x] < 3) {
            continue;
          }

          tile.rock = null;
          tile.lamp = null;
          tile.landmark = {
            kind: "moon-shrine",
            x,
            y,
            glow: 0.45,
          };
          landmarks.push(tile.landmark);
          return;
        }
      }
    }
  }

  function ensureCrystalNearCenter(tiles, crystals, heights) {
    const center = Math.floor(WORLD_SIZE / 2);

    for (let radius = 5; radius < 16; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const x = center + offsetX;
          const y = center + offsetY;
          const tile = getTileFrom(tiles, x, y);
          if (!tile || tile.type === "ice" || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp || heights[y][x] < 2) {
            continue;
          }

          tile.crystal = {
            kind: "blue-crystal",
            x,
            y,
            glow: 0.28,
            resonance: 0.2,
            phase: hash2(x, y, 241) * Math.PI * 2,
            size: 1.22,
            spread: 2.9,
            shards: 3,
            focusShard: 1,
            lean: -0.08 + hash2(x, y, 245) * 0.16,
            plinthWidth: 5.2,
            plinthHeight: 2.2,
            gardenWidth: 10.5,
            gardenHeight: 3.2,
          };
          crystals.push(tile.crystal);
          return;
        }
      }
    }
  }

  function ensureLampNearCenter(tiles, lamps, heights, worldSeed) {
    const center = Math.floor(WORLD_SIZE / 2);

    for (let radius = 6; radius < 18; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const x = center + offsetX;
          const y = center + offsetY;
          const tile = getTileFrom(tiles, x, y);
          if (!tile || tile.type === "ice" || tile.tree || tile.landmark || tile.crystal || tile.lamp || heights[y][x] < 2) {
            continue;
          }
          if (Math.hypot(offsetX, offsetY) < 4) {
            continue;
          }

          tile.rock = null;
          tile.lamp = createLampProp(x, y, heights[y][x], worldSeed);
          lamps.push(tile.lamp);
          return;
        }
      }
    }
  }

  function findSpawn(world) {
    const center = Math.floor(WORLD_SIZE / 2);
    let fallback = null;
    for (let radius = 0; radius < 18; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTileFrom(world.tiles, center + offsetX, center + offsetY);
          if (!tile) {
            continue;
          }
          if (tile.type === "snow" && tile.slope <= 1 && tile.height >= 2 && tile.height <= 6 && !tile.tree && !tile.crystal && !tile.rock && !tile.lamp) {
            if (hasNearbySlime(world.slimes, tile.x + 0.5, tile.y + 0.5, 2.2)) {
              continue;
            }
            if (tile.biome === "snowPlains") {
              return tile;
            }
            if (!fallback) {
              fallback = tile;
            }
          }
        }
      }
    }
    return fallback || world.tiles[center][center];
  }

  function findWandererSpawn(world, baseTile) {
    for (let radius = 2; radius < 10; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTileFrom(world.tiles, baseTile.x + offsetX, baseTile.y + offsetY);
          if (!isWalkableTile(tile, true)) {
            continue;
          }
          if (hasNearbySlime(world.slimes, tile.x + 0.5, tile.y + 0.5, 1.8)) {
            continue;
          }
          const distance = Math.hypot(offsetX, offsetY);
          if (distance < 1.5) {
            continue;
          }
          return tile;
        }
      }
    }

    return baseTile;
  }

  function hasNearbySlime(slimes, x, y, radius) {
    return slimes.some((slime) => Math.hypot(slime.x - x, slime.y - y) < radius);
  }

  function createSnowflakes(count) {
    const flakes = [];
    for (let index = 0; index < count; index += 1) {
      const seed = index + 1;
      const depth = 0.42 + hash2(seed, 2, 3) * 1.28;
      flakes.push({
        seed,
        x: hash2(seed, 8, 17) * WIDTH,
        y: hash2(seed, 9, 23) * HEIGHT,
        depth,
        speed: 16 + depth * 20,
        fallSpeed: 18 + depth * 24,
        drift: -2 + hash2(seed, 14, 4) * 4,
        size: 1 + Math.floor(depth * 1.8),
        variant: Math.floor(hash2(seed, 31, 11) * 6),
        phase: hash2(seed, 37, 15) * Math.PI * 2,
        swaySpeed: 0.7 + hash2(seed, 38, 19) * 1.5,
        swayAmount: 0.4 + depth * 0.9 + hash2(seed, 39, 21) * 0.7,
        microDrift: 0.18 + hash2(seed, 41, 7) * 0.45,
        windBias: 0.7 + depth * 1.1,
        twinkle: hash2(seed, 19, 12) * Math.PI * 2,
        twinkleSpeed: 1.4 + hash2(seed, 27, 18) * 2.6,
      });
    }
    return flakes;
  }

  function createStars(count) {
    const stars = [];
    for (let index = 0; index < count; index += 1) {
      stars.push({
        x: hash2(index, 1, 22) * WIDTH,
        y: hash2(index, 2, 24) * (HEIGHT * 0.48),
        size: hash2(index, 6, 18) > 0.84 ? 2 : 1,
        speed: 0.5 + hash2(index, 7, 27) * 1.3,
        phase: hash2(index, 8, 29) * Math.PI * 2,
      });
    }
    return stars;
  }

  function createMountainBands() {
    return [
      makeBand(182, 42, 0.16, "rgba(14, 24, 37, 0.9)", 1.1),
      makeBand(204, 56, 0.26, "rgba(18, 35, 50, 0.88)", 1.4),
      makeBand(232, 64, 0.38, "rgba(29, 52, 72, 0.8)", 1.8),
    ];
  }

  function createFogBanks() {
    const banks = [];

    for (let index = 0; index < 6; index += 1) {
      const layer = index < 2 ? "back" : "front";
      const baseWidth = layer === "back" ? 130 : 156;
      const baseHeight = layer === "back" ? 34 : 42;
      banks.push({
        seed: index + 1,
        layer,
        x: hash2(index, 31, 18) * (WIDTH + 180) - 90,
        y:
          layer === "back"
            ? 112 + hash2(index, 29, 12) * 58
            : 206 + hash2(index, 41, 19) * 88,
        width: baseWidth + hash2(index, 33, 17) * 72,
        height: baseHeight + hash2(index, 37, 14) * 20,
        innerRadius: 10 + hash2(index, 47, 21) * 18,
        alpha: layer === "back" ? 0.08 + hash2(index, 53, 28) * 0.035 : 0.09 + hash2(index, 59, 22) * 0.05,
        speed: layer === "back" ? 3 + hash2(index, 61, 32) * 3 : 7 + hash2(index, 67, 13) * 5,
        windInfluence: layer === "back" ? 4 : 7,
        phase: hash2(index, 43, 16) * Math.PI * 2,
        phaseSpeed: 0.18 + hash2(index, 71, 9) * 0.18,
        bobSpeed: 0.2 + hash2(index, 73, 11) * 0.2,
        bobAmount: layer === "back" ? 4 + hash2(index, 79, 6) * 3 : 7 + hash2(index, 83, 4) * 4,
        sway: layer === "back" ? 8 : 14,
        rotation: (-0.06 + hash2(index, 89, 27) * 0.12) * (layer === "back" ? 1 : 1.6),
        blend: layer === "back" ? "screen" : "lighter",
      });
    }

    return banks;
  }

  function makeBand(baseY, amplitude, parallax, color, drift) {
    const points = [];
    for (let x = -40; x <= WIDTH + 40; x += 18) {
      const ridge = 1 - Math.abs(fractalNoise(x * 0.013, baseY * 0.01, baseY) * 2 - 1);
      const y = baseY - ridge * amplitude - hash2(x, baseY, 17) * 10;
      points.push({ x, y });
    }
    return { points, parallax, color, drift };
  }

  function findNearbyPointsOfInterest(radius, origin = state.player.active ? state.player : state.camera) {
    return [...state.world.landmarks, ...state.world.crystals, ...state.world.lamps]
      .map((point) => ({
        ...point,
        distance: Math.hypot(point.x + 0.5 - origin.x, point.y + 0.5 - origin.y),
      }))
      .filter((point) => point.distance <= radius)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);
  }

  function findClosestPoint(points, actor, radius) {
    let closest = null;

    for (const point of points) {
      const distance = Math.hypot(point.x + 0.5 - actor.x, point.y + 0.5 - actor.y);
      if (distance > radius) {
        continue;
      }
      if (!closest || distance < closest.distance) {
        closest = { point, distance };
      }
    }

    return closest;
  }

  function findApproachTile(targetX, targetY, originX, originY) {
    let best = null;
    const playerAnchor = state.player.active ? state.player : null;

    for (let radius = 1; radius <= 2; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(targetX + offsetX, targetY + offsetY);
          if (!isWalkableTile(tile, true)) {
            continue;
          }

          const distanceFromOrigin = Math.hypot(tile.x + 0.5 - originX, tile.y + 0.5 - originY);
          const distanceFromPlayer = playerAnchor
            ? Math.hypot(tile.x + 0.5 - playerAnchor.x, tile.y + 0.5 - playerAnchor.y)
            : Number.POSITIVE_INFINITY;
          const score = distanceFromOrigin + (playerAnchor ? Math.max(0, 1.2 - distanceFromPlayer) * 6 : 0);

          if (!best || score < best.score) {
            best = { x: tile.x, y: tile.y, score };
          }
        }
      }
    }

    return best;
  }

  function findNearbyWalkableTile(centerX, centerY, minRadius, maxRadius, seed) {
    let best = null;
    const playerAnchor = state.player.active ? state.player : null;

    for (let radius = minRadius; radius <= maxRadius; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(centerX + offsetX, centerY + offsetY);
          if (!isWalkableTile(tile, true)) {
            continue;
          }

          const distanceToPlayer = playerAnchor
            ? Math.hypot(tile.x + 0.5 - playerAnchor.x, tile.y + 0.5 - playerAnchor.y)
            : Number.POSITIVE_INFINITY;
          if (playerAnchor && distanceToPlayer < 1.3) {
            continue;
          }

          const desirability =
            Math.abs(radius - (minRadius + maxRadius) * 0.5) +
            hash2(tile.x + seed, tile.y, 371) * 2;

          if (!best || desirability < best.desirability) {
            best = { x: tile.x, y: tile.y, desirability };
          }
        }
      }
    }

    return best;
  }

  function isWalkableTile(tile, avoidProps) {
    if (!tile) {
      return false;
    }

    if (tile.type === "ice") {
      return false;
    }

    if (!avoidProps) {
      return true;
    }

    return !tile.tree && !tile.landmark && !tile.crystal && !tile.rock && !tile.lamp;
  }

  function updateStatusLine() {
    if (state.mode === "menu") {
      statusLine.textContent = "autonomous wanderer. camera follows. enter to begin watching.";
      return;
    }

    if (!hasActiveCharacters()) {
      statusLine.textContent = "no characters present · free camera active · bottom hud can respawn them.";
      return;
    }

    const observationOrigin = getObservationOrigin();
    const nearest = findNearbyPointsOfInterest(9, observationOrigin)[0];
    const nearestSlime = state.world.slimes
      .map((slime) => ({
        slime,
        distance: Math.hypot(slime.x - observationOrigin.x, slime.y - observationOrigin.y),
      }))
      .filter((entry) => entry.distance <= 5.5)
      .sort((left, right) => left.distance - right.distance)[0];
    const prefix =
      state.camera.mode === "free"
        ? "free camera active"
        : `camera following ${state.player.intent.replace(/-/g, " ")}`;

    if (nearestSlime) {
      statusLine.textContent = `${prefix} · snow slime nearby · snowfall steady`;
      return;
    }

    if (nearest) {
      statusLine.textContent = `${prefix} · ${nearest.kind.replace(/-/g, " ")} nearby · snowfall steady`;
      return;
    }

    statusLine.textContent = `${prefix} · snowfall steady`;
  }

  function topColor(tile) {
    const phase = getDayPhase();
    const d = phase.daylight;
    const w = phase.warmth;
    // Brighten snow during day, warm tint at dawn/dusk
    const dayShift = d * 0.18;
    const warmShift = w * 0.06;

    if (tile.type === "ice") {
      return shade(lerpColor(palette.iceTop, "#a8d8f0", d * 0.3), warmShift);
    }
    if (tile.type === "stone") {
      return shade(lerpColor(palette.stoneTop, "#6e849a", d * 0.3), warmShift);
    }
    if (tile.biome === "forest") {
      return shade(palette.snowTop, -0.08 + dayShift + warmShift);
    }
    if (tile.biome === "snowPlains") {
      return shade(palette.snowTop, 0.04 + dayShift + warmShift);
    }
    return shade(palette.snowTop, dayShift + warmShift);
  }

  function sideColor(tile, side, tint) {
    const phase = getDayPhase();
    const dayLift = phase.daylight * 0.12;
    const warmLift = phase.warmth * 0.04;
    const t = tint + dayLift + warmLift;

    if (tile.type === "ice") {
      return side === "left" ? shade("#39698f", t) : shade(palette.iceSide, t);
    }
    if (tile.type === "stone") {
      return side === "left" ? shade("#344a5d", t) : shade(palette.stoneSide, t);
    }
    if (tile.biome === "forest") {
      return side === "left" ? shade(palette.snowSide, t - 0.08) : shade(palette.snowShadow, t - 0.06);
    }
    if (tile.biome === "snowPlains") {
      return side === "left" ? shade(palette.snowSide, t + 0.05) : shade(palette.snowShadow, t + 0.03);
    }
    return side === "left" ? shade(palette.snowSide, t) : shade(palette.snowShadow, t);
  }

  function edgeColor(tile) {
    if (tile.type === "ice") {
      return "rgba(214, 244, 255, 0.5)";
    }
    if (tile.type === "stone") {
      return "rgba(184, 207, 230, 0.35)";
    }
    if (tile.biome === "forest") {
      return "rgba(204, 228, 246, 0.28)";
    }
    if (tile.biome === "snowPlains") {
      return "rgba(236, 247, 255, 0.42)";
    }
    return "rgba(226, 242, 255, 0.38)";
  }

  function topPattern(tile) {
    if (tile.type === "ice") {
      return patterns.ice;
    }
    if (tile.type === "stone") {
      return patterns.stone;
    }
    return patterns.snow;
  }

  function fillFace(points, baseColor, pattern, alpha) {
    ctx.save();
    path(points);
    ctx.fillStyle = baseColor;
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pattern;
    ctx.fillRect(-32, -32, WIDTH + 64, HEIGHT + 64);
    ctx.restore();
  }

  function strokeFace(points) {
    ctx.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.closePath();
    ctx.stroke();
  }

  function path(points) {
    ctx.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      if (index === 0) {
        ctx.moveTo(point.x, point.y);
      } else {
        ctx.lineTo(point.x, point.y);
      }
    }
    ctx.closePath();
  }

  function createPatterns() {
    return {
      snow: makePattern((patternCtx) => {
        patternCtx.fillStyle = "#d9f0ff";
        patternCtx.fillRect(0, 0, 16, 16);
        patternCtx.fillStyle = "#9ec8e6";
        for (let i = 0; i < 18; i += 1) {
          patternCtx.fillRect((i * 7) % 16, (i * 5) % 16, 1, 1);
        }
        patternCtx.fillStyle = "#eef8ff";
        for (let i = 0; i < 12; i += 1) {
          patternCtx.fillRect((i * 3) % 16, (i * 9 + 2) % 16, 1, 1);
        }
      }),
      ice: makePattern((patternCtx) => {
        patternCtx.fillStyle = "#8ec6ef";
        patternCtx.fillRect(0, 0, 16, 16);
        patternCtx.strokeStyle = "rgba(228, 249, 255, 0.65)";
        patternCtx.beginPath();
        patternCtx.moveTo(1, 14);
        patternCtx.lineTo(5, 9);
        patternCtx.lineTo(8, 11);
        patternCtx.lineTo(12, 4);
        patternCtx.moveTo(6, 1);
        patternCtx.lineTo(10, 6);
        patternCtx.lineTo(15, 5);
        patternCtx.stroke();
      }),
      stone: makePattern((patternCtx) => {
        patternCtx.fillStyle = "#72889d";
        patternCtx.fillRect(0, 0, 16, 16);
        patternCtx.fillStyle = "#4d6276";
        for (let i = 0; i < 24; i += 1) {
          patternCtx.fillRect((i * 5) % 16, (i * 11) % 16, 2, 1);
        }
        patternCtx.fillStyle = "#9db7cf";
        for (let i = 0; i < 10; i += 1) {
          patternCtx.fillRect((i * 9 + 2) % 16, (i * 7 + 4) % 16, 1, 1);
        }
      }),
      side: makePattern((patternCtx) => {
        patternCtx.fillStyle = "rgba(255, 255, 255, 0)";
        patternCtx.fillRect(0, 0, 16, 16);
        patternCtx.fillStyle = "rgba(7, 15, 24, 0.32)";
        for (let y = 0; y < 16; y += 4) {
          patternCtx.fillRect(0, y, 16, 2);
        }
      }),
    };
  }

  function makePattern(paint) {
    const texture = document.createElement("canvas");
    texture.width = 16;
    texture.height = 16;
    const textureCtx = texture.getContext("2d");
    textureCtx.imageSmoothingEnabled = false;
    paint(textureCtx);
    return ctx.createPattern(texture, "repeat");
  }

  function getTile(x, y) {
    if (x < 0 || y < 0 || x >= WORLD_SIZE || y >= WORLD_SIZE) {
      return null;
    }
    return state.world.tiles[y][x];
  }

  function getTileFrom(tiles, x, y) {
    if (x < 0 || y < 0 || x >= WORLD_SIZE || y >= WORLD_SIZE) {
      return null;
    }
    return tiles[y][x];
  }

  function getHeight(x, y) {
    const tile = getTile(x, y);
    return tile ? tile.height : 0;
  }

  function localSlope(heights, x, y) {
    const current = heights[y][x];
    let maxSlope = 0;

    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const nextY = y + offsetY;
        const nextX = x + offsetX;
        if (nextX < 0 || nextY < 0 || nextX >= WORLD_SIZE || nextY >= WORLD_SIZE) {
          continue;
        }
        maxSlope = Math.max(maxSlope, Math.abs(current - heights[nextY][nextX]));
      }
    }

    return maxSlope;
  }

  function fractalNoise(x, y, seed) {
    let total = 0;
    let amplitude = 0.5;
    let frequency = 1;
    let amplitudeSum = 0;

    for (let octave = 0; octave < 4; octave += 1) {
      total += valueNoise(x * frequency, y * frequency, seed + octave * 19) * amplitude;
      amplitudeSum += amplitude;
      amplitude *= 0.5;
      frequency *= 2;
    }

    return total / amplitudeSum;
  }

  function valueNoise(x, y, seed) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = x0 + 1;
    const y1 = y0 + 1;

    const sx = smoothstep(x - x0);
    const sy = smoothstep(y - y0);

    const n00 = hash2(x0, y0, seed);
    const n10 = hash2(x1, y0, seed);
    const n01 = hash2(x0, y1, seed);
    const n11 = hash2(x1, y1, seed);

    const ix0 = lerp(n00, n10, sx);
    const ix1 = lerp(n01, n11, sx);
    return lerp(ix0, ix1, sy);
  }

  function hash2(x, y, seed) {
    const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return value - Math.floor(value);
  }

  function smoothstep(value) {
    return value * value * (3 - 2 * value);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function getDayPhase() {
    const t = (state.time % CYCLE_DURATION) / CYCLE_DURATION;
    // t=0 midnight, t=0.25 dawn, t=0.5 noon, t=0.75 dusk
    // daylight: 0 at night, 1 at noon
    const daylight = Math.max(0, Math.sin(t * Math.PI * 2 - Math.PI * 0.5) * 0.5 + 0.5);
    // dawn peaks around t=0.2..0.3
    const dawnRaw = Math.max(0, 1 - Math.abs(t - 0.25) * 8);
    // dusk peaks around t=0.7..0.8
    const duskRaw = Math.max(0, 1 - Math.abs(t - 0.75) * 8);
    return { t, daylight, dawn: dawnRaw, dusk: duskRaw, warmth: dawnRaw + duskRaw };
  }

  function lerpColor(hex1, hex2, t) {
    const parse = (hex) => {
      const v = hex.replace("#", "");
      const s = v.length === 3 ? 1 : 2;
      const parts = [];
      for (let i = 0; i < v.length; i += s) {
        const piece = v.slice(i, i + s);
        parts.push(s === 1 ? parseInt(piece + piece, 16) : parseInt(piece, 16));
      }
      return parts;
    };
    const a = parse(hex1);
    const b = parse(hex2);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r} ${g} ${bl})`;
  }

  function shade(hex, amount) {
    const value = hex.replace("#", "");
    const size = value.length === 3 ? 1 : 2;
    const parts = [];

    for (let index = 0; index < value.length; index += size) {
      const piece = value.slice(index, index + size);
      const parsed = size === 1 ? parseInt(piece + piece, 16) : parseInt(piece, 16);
      parts.push(clamp(Math.round(parsed + parsed * amount), 0, 255));
    }

    return `rgb(${parts[0]} ${parts[1]} ${parts[2]})`;
  }

  function round(value, digits) {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
  }

  function capitalize(value) {
    return value
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  function facingLabel(angle) {
    const directions = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
    const normalized = (angle + Math.PI * 2) % (Math.PI * 2);
    const index = Math.round((normalized / (Math.PI * 2)) * directions.length) % directions.length;
    return directions[index];
  }
})();
