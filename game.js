(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const menu = document.getElementById("menu");
  const menuMain = document.getElementById("menu-main");
  const menuContextLabel = document.getElementById("menu-context");
  const menuCopy = document.getElementById("menu-copy");
  const startButton = document.getElementById("start-btn");
  const settingsButton = document.getElementById("settings-btn");
  const exitButton = document.getElementById("exit-btn");
  const menuFootnote = document.getElementById("menu-footnote");
  const settingsPanel = document.getElementById("settings-panel");
  const audioSettingButton = document.getElementById("audio-setting-btn");
  const snowfallSettingButton = document.getElementById("snowfall-setting-btn");
  const fullscreenSettingButton = document.getElementById("fullscreen-setting-btn");
  const settingsBackButton = document.getElementById("settings-back-btn");
  const statusLine = document.getElementById("status-line");
  const hud = document.querySelector(".hud");
  const cameraToggleButton = document.getElementById("camera-toggle-btn");
  const despawnButton = document.getElementById("despawn-btn");
  const respawnButton = document.getElementById("respawn-btn");
  const slimepediaButton = document.getElementById("slimepedia-btn");
  const hudHint = document.getElementById("hud-hint");
  const hoverTooltip = document.getElementById("hover-tooltip");
  const slimepedia = document.getElementById("slimepedia");
  const slimepediaList = document.getElementById("slimepedia-list");
  const slimepediaDetail = document.getElementById("slimepedia-detail");
  const slimepediaCloseButton = document.getElementById("slimepedia-close-btn");
  const overlayToggleButtons = [...document.querySelectorAll("[data-overlay-toggle]")];
  const touchJoystickEl = document.getElementById("touch-joystick");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const TILE_W = 28;
  const TILE_H = 14;
  const BLOCK_H = 12;
  const WORLD_SIZE = 64;
  const FIXED_STEP = 1 / 60;
  const MAX_REAL_DT = 1 / 20;
  const MAX_TRACKS = 260;

  ctx.imageSmoothingEnabled = false;

  const palette = {
    skyTop: "#07111b",
    skyBottom: "#15324a",
    skyHorizonWarm: "rgba(245, 196, 142, 0.08)",
    fog: "rgba(190, 224, 255, 0.08)",
    fogBlue: "rgba(130, 188, 230, 0.1)",
    fogGlow: "rgba(205, 233, 255, 0.18)",
    warmMist: "rgba(244, 195, 140, 0.08)",
    warmGlow: "rgba(255, 208, 158, 0.12)",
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
    lampGlass: "#ffd8ae",
    lampGlow: "rgba(255, 196, 124, 0.24)",
    lampAura: "rgba(255, 168, 96, 0.18)",
    snowTop: "#98c7ea",
    snowEdge: "#dcefff",
    snowSide: "#3e6180",
    snowShadow: "#22384c",
    snowPlainsTop: "#a8cee4",
    snowPlainsSide: "#4c6880",
    snowPlainsShadow: "#304457",
    snowPlainsEdge: "rgba(245, 236, 225, 0.42)",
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
    playerSlimeTop: "#e4efff",
    playerSlimeMid: "#91b4cc",
    playerSlimeDeep: "#35536c",
    playerSlimeGlow: "rgba(255, 198, 140, 0.16)",
    playerSlimeMark: "#ffd8aa",
    wandererSlimeTop: "#f4f7ff",
    wandererSlimeMid: "#dce3ed",
    wandererSlimeDeep: "#95a8b5",
    wandererSlimeGlow: "rgba(255, 221, 188, 0.12)",
    wandererSlimeMark: "#ffe3c3",
    eye: "#d5f7ff",
    slimeTop: "#f2fbff",
    slimeMid: "#d7eef8",
    slimeDeep: "#7ea6bc",
    slimeShadow: "rgba(39, 64, 80, 0.42)",
    slimeGlow: "rgba(191, 230, 255, 0.22)",
    shadow: "rgba(2, 6, 10, 0.4)",
  };

  const SLIME_SPECIES_ORDER = ["blue-basin", "red-ridge", "lantern", "iceglass", "apex-snow"];
  const OBSERVER_OVERLAY_ORDER = ["territories", "comfort", "pressure", "migrations", "lineageColors"];
  const OBSERVER_OVERLAY_LABELS = {
    territories: "territories",
    comfort: "comfort",
    pressure: "pressure",
    migrations: "trails",
    lineageColors: "lineages",
  };
  const OBSERVER_OVERLAY_KEYBINDINGS = {
    Digit1: "territories",
    Digit2: "comfort",
    Digit3: "pressure",
    Digit4: "migrations",
    Digit5: "lineageColors",
  };
  const SLIME_VISUAL_SCALE = 2 / 3;
  const MENU_CONTEXTS = {
    title: {
      eyebrow: "冬の盆地 — winter basin",
      copy:
        "Two slimes wander a moonlit snowfield. Lantern glow, ice chimes, and the soft sound of powder underfoot.",
      primaryLabel: "はじめる",
      exitLabel: "もどる",
      footnote: "enter to begin · esc pauses · tab cycles camera",
      backLabel: "もどる",
    },
    pause: {
      eyebrow: "小休止 — resting",
      copy: "The basin holds still. The snow keeps falling. Come back whenever you're ready.",
      primaryLabel: "つづける",
      exitLabel: "もどる",
      footnote: "esc to return to the snow",
      backLabel: "もどる",
    },
  };
  const SNOWFALL_PROFILES = [
    { id: "calm", label: "calm", count: 260 },
    { id: "steady", label: "steady", count: 340 },
    { id: "dense", label: "dense", count: 430 },
  ];
  const ICE_CHIME_NOTES = [523.25, 659.25, 783.99, 880, 1046.5, 1174.66];
  const ICE_CHIME_INTERVALS = {
    crystal: 2.6,
    iceglass: 2.2,
    "wind-ice": 3.3,
    shrine: 3,
  };
  const PIXEL_WISP_PALETTES = {
    crystal: {
      glow: "rgba(181, 231, 255, ",
      core: "rgba(239, 250, 255, ",
      trail: "rgba(168, 218, 248, ",
    },
    shrine: {
      glow: "rgba(169, 224, 255, ",
      core: "rgba(243, 250, 255, ",
      trail: "rgba(143, 205, 245, ",
    },
    "watch-stone": {
      glow: "rgba(154, 210, 244, ",
      core: "rgba(226, 242, 252, ",
      trail: "rgba(121, 182, 218, ",
    },
    "ice-lane": {
      glow: "rgba(190, 240, 255, ",
      core: "rgba(246, 253, 255, ",
      trail: "rgba(173, 228, 246, ",
    },
  };

  const SLIME_SPECIES = {
    "blue-basin": {
      id: "blue-basin",
      slimepediaId: "blue-basin",
      accent: "blue",
      name: "Blue Basin Slime",
      title: "blue basin slime",
      tag: "basin grazer",
      description:
        "A patient tundra grazer that learns the safest snow lines, drifts toward crystals, and tends to investigate anything that looks like an old route through the basin.",
      traits: [
        "Prefers readable snow, watch-stones, and crystal-lit pockets over rough exposed ground.",
        "Follows fresh glide lanes and soft trail marks when curiosity starts to rise.",
        "Mildly social, especially when a lantern slime or familiar scout has already settled nearby.",
      ],
      habitat: "snow plains, watch-stones, crystal gardens, readable trail corridors",
      temperament: "calm, curious, and safety-minded",
      relations: "Often follows Iceglass routes and trusts Red Ridge warnings when the night turns sharp.",
      behaviorArchetype: "forager",
      habitatAffinity: {
        snowPlains: 1,
        crystals: 0.96,
        watchStones: 0.8,
        lamps: 0.42,
        ice: 0.5,
      },
      threatValue: 0.24,
      comfortValue: 0.16,
      socialRadius: 3.6,
      basePower: 0.68,
      baseSize: 0.88,
      baseSpeed: 1.02,
      sightRange: 8.4,
      roamRadius: 5.8,
      render: {
        deep: "#35546f",
        mid: "#7aa7d0",
        top: "#dcedfb",
        cap: "#f7fcff",
        glow: "rgba(174, 219, 250, ",
        mark: "#aed6fb",
        eye: "#e4f6ff",
        width: 7,
        height: 5.1,
        halo: 0.11,
      },
    },
    "red-ridge": {
      id: "red-ridge",
      slimepediaId: "red-ridge",
      accent: "red",
      name: "Red Ridge Slime",
      title: "red ridge slime",
      tag: "ridge scout",
      description:
        "A wider-roaming scout strain that likes shrine routes, lamp pockets, and slightly higher snow. When it spots trouble, the whole local basin seems to feel it.",
      traits: [
        "Travels farther than basin slimes and checks elevated routes along the forest edge.",
        "Builds up warning pulses when apex pressure appears and pulls nearby slimes into safer spacing.",
        "Likes regrouping after a scare, especially around lamps, shrines, or other red ridge scouts.",
      ],
      habitat: "shrine routes, lamp paths, forest edge, slightly higher snow",
      temperament: "alert, social, and restless",
      relations: "Acts like a sentinel species, often pulling blue slimes back from danger and into cover.",
      behaviorArchetype: "scout",
      habitatAffinity: {
        snowPlains: 0.74,
        crystals: 0.46,
        watchStones: 0.58,
        lamps: 0.92,
        ice: 0.42,
      },
      threatValue: 0.28,
      comfortValue: 0.18,
      socialRadius: 4.4,
      basePower: 0.72,
      baseSize: 0.9,
      baseSpeed: 1.08,
      sightRange: 9.6,
      roamRadius: 7.2,
      render: {
        deep: "#6e4b58",
        mid: "#b98190",
        top: "#f3dce2",
        cap: "#f7fcff",
        glow: "rgba(241, 224, 230, ",
        mark: "#f0b9c5",
        eye: "#f9f2f4",
        width: 7.1,
        height: 5.1,
        halo: 0.1,
      },
    },
    lantern: {
      id: "lantern",
      slimepediaId: "lantern",
      accent: "lantern",
      name: "Lantern Slime",
      title: "lantern slime",
      tag: "hearth keeper",
      description:
        "A rare hearth strain that settles beside frost lamps and old ruins, turning harsh ground into little pockets of warmth and patience for every gentler slime nearby.",
      traits: [
        "Mostly local and slow, rarely straying far from the shelter it adopts.",
        "Radiates comfort that helps nearby slimes linger, recover warmth, and steady their nerves.",
        "Tends to form calm gathering spots that collapse the moment an apex snow slime enters the area.",
      ],
      habitat: "frost lamps, ruins, moon shrines, sheltered stone pockets",
      temperament: "steady, warm, and anchoring",
      relations: "Non-apex slimes treat it like living shelter and often regroup inside its comfort aura.",
      behaviorArchetype: "hearth",
      habitatAffinity: {
        snowPlains: 0.52,
        crystals: 0.34,
        watchStones: 0.64,
        lamps: 1,
        ice: 0.12,
      },
      threatValue: 0.16,
      comfortValue: 0.94,
      socialRadius: 5.2,
      basePower: 0.64,
      baseSize: 0.94,
      baseSpeed: 0.62,
      sightRange: 6.4,
      roamRadius: 2.6,
      render: {
        deep: "#73584a",
        mid: "#d29f77",
        top: "#ffe0bf",
        cap: "#fff5e4",
        glow: "rgba(255, 206, 150, ",
        mark: "#fff0d4",
        eye: "#fff7ee",
        width: 7.4,
        height: 5.4,
        halo: 0.16,
      },
    },
    iceglass: {
      id: "iceglass",
      slimepediaId: "iceglass",
      accent: "iceglass",
      name: "Iceglass Slime",
      title: "iceglass slime",
      tag: "glacier skater",
      description:
        "A skittish ice strain that glides farther than other slimes, tracing bright migration lanes across frozen lakes and river cuts that more grounded species love to follow later.",
      traits: [
        "Prefers frozen rivers, lakes, and crystal-adjacent ice over soft snow.",
        "Leaves long-lived glide marks that act like migration lanes for curious basin slimes.",
        "Skates away from pressure early, often disappearing into open ice before slower strains react.",
      ],
      habitat: "frozen rivers, frozen lakes, ice fields, crystal-adjacent ice",
      temperament: "quick, skittish, and migratory",
      relations: "Its trail lanes attract blue basin slimes, while red ridge scouts treat it as a moving sign that something interesting lies ahead.",
      behaviorArchetype: "glider",
      habitatAffinity: {
        snowPlains: 0.18,
        crystals: 0.86,
        watchStones: 0.3,
        lamps: 0.24,
        ice: 1,
      },
      threatValue: 0.2,
      comfortValue: 0.08,
      socialRadius: 3.1,
      basePower: 0.6,
      baseSize: 0.84,
      baseSpeed: 1.14,
      sightRange: 8.9,
      roamRadius: 8.6,
      render: {
        deep: "#4a89ad",
        mid: "#8ccff0",
        top: "#e3fbff",
        cap: "#f7feff",
        glow: "rgba(199, 242, 255, ",
        mark: "#c7f3ff",
        eye: "#f2ffff",
        width: 6.6,
        height: 5.6,
        halo: 0.14,
      },
    },
    "apex-snow": {
      id: "apex-snow",
      slimepediaId: "apex-snow",
      accent: "apex",
      name: "Apex Snow Slime",
      title: "apex snow slime",
      tag: "mountain sovereign",
      description:
        "The dominant slime strain of the taiga night. Larger, colder, and far more territorial than the others, it rules the open snow by pressure and presence alone.",
      traits: [
        "Carries the greatest bulk, range, and threat in the ecosystem.",
        "Breaks up cozy clusters simply by entering the area and holding territory.",
        "Does not kill in this basin, but absolutely decides where gentler strains feel safe standing.",
      ],
      habitat: "open snow, mountain edge, basin perimeter, exposed ridges",
      temperament: "territorial, patient, and severe",
      relations: "Every other slime strain adapts around it, whether by warning, gliding away, or sheltering near lantern comfort.",
      behaviorArchetype: "apex",
      habitatAffinity: {
        snowPlains: 0.76,
        crystals: 0.18,
        watchStones: 0.3,
        lamps: 0.04,
        ice: 0.22,
      },
      threatValue: 1.6,
      comfortValue: 0,
      socialRadius: 6.2,
      basePower: 1.48,
      baseSize: 1.24,
      baseSpeed: 1.12,
      sightRange: 12.4,
      roamRadius: 6.5,
      render: {
        deep: "#7ea6bc",
        mid: "#d7eef8",
        top: "#f2fbff",
        cap: "#ffffff",
        glow: "rgba(191, 230, 255, ",
        mark: "#ffffff",
        eye: "#f3ffff",
        width: 7.8,
        height: 5.4,
        halo: 0.16,
      },
    },
  };

  const LEAD_SLIME_SPECIES = {
    player: "blue-basin",
    wanderer: "red-ridge",
  };

  const LEAD_SLIME_PROFILES = {
    player: {
      label: "blue slime",
      baseSpeed: 1.58,
      curiosityBias: 0.16,
      warmthBias: 0.08,
      companionship: 0.48,
      caution: 0.64,
      iceAffinity: 0.22,
      crystalAffinity: 0.34,
      shrineAffinity: 0.22,
      startWarmth: 0.76,
      startCuriosity: 0.62,
      startSafety: 0.84,
      startRest: 0.88,
    },
    wanderer: {
      label: "red slime",
      baseSpeed: 1.66,
      curiosityBias: 0.08,
      warmthBias: 0.02,
      companionship: 0.7,
      caution: 0.52,
      iceAffinity: 0.34,
      crystalAffinity: 0.2,
      shrineAffinity: 0.28,
      startWarmth: 0.72,
      startCuriosity: 0.56,
      startSafety: 0.78,
      startRest: 0.84,
    },
  };

  const SLIME_TERRITORY_SECTORS = ["East", "Northeast", "North", "Northwest", "West", "Southwest", "South", "Southeast"];
  const SLIME_LINEAGE_NAMES = {
    "blue-basin": {
      first: ["Rime", "Basin", "Drift", "Crystal", "Soft", "Melt", "Hush", "Moon"],
      second: ["wake", "fold", "trail", "kin", "veil", "hollow", "ring", "run"],
      notable: ["Seli", "Brin", "Holl", "Mira", "Vey", "Kori", "Tarn", "Oriel"],
    },
    "red-ridge": {
      first: ["Ridge", "Cinder", "Lookout", "Omen", "Vesper", "Rune", "Thorn", "Flare"],
      second: ["watch", "call", "kin", "crest", "march", "wake", "ward", "line"],
      notable: ["Vara", "Tor", "Neris", "Keld", "Sora", "Brask", "Iven", "Rhea"],
    },
    lantern: {
      first: ["Lantern", "Hearth", "Glow", "Amber", "Shelter", "Warm", "Hollow", "Cairn"],
      second: ["hold", "kin", "ward", "rest", "nest", "fold", "haven", "choir"],
      notable: ["Orin", "Tala", "Ember", "Lysa", "Noma", "Sable", "Edda", "Moro"],
    },
    iceglass: {
      first: ["Ice", "Glass", "Rill", "Skate", "Floe", "Mist", "Shard", "Blue"],
      second: ["lane", "wake", "run", "drift", "song", "line", "fold", "glide"],
      notable: ["Nix", "Auri", "Ciel", "Fen", "Rill", "Veya", "Timo", "Suri"],
    },
    "apex-snow": {
      first: ["Pale", "Rim", "Crown", "Winter", "Sovereign", "Drift", "High", "Storm"],
      second: ["crown", "ward", "march", "hold", "rim", "throne", "veil", "stalk"],
      notable: ["Vael", "Thane", "Ysra", "Korr", "Sevrin", "Mara", "Nox", "Eryn"],
    },
  };
  const SLIME_GROUP_ROLES = {
    "blue-basin": ["grazer", "trail reader", "watchling", "elder sibling"],
    "red-ridge": ["scout", "caller", "lookout", "ridge sibling"],
    lantern: ["keeper", "host", "hearth tender", "calmer"],
    iceglass: ["skater", "trail maker", "runner", "lane sibling"],
    "apex-snow": ["rim warden", "patrol sovereign", "cold judge", "perimeter stalker"],
  };
  const SLIME_JOURNAL_BEHAVIORS = {
    "leading-migration": "elder-led migration",
    "following-elder": "youngling trail",
    "shadowing-elder": "family shadowing",
    "guarding-young": "family guard posture",
    "huddling-with-kin": "storm huddle",
    "splitting-range": "pack split",
    "regrouping-lineage": "pack regroup",
    "steadying-basin": "hearth sheltering",
    "warning-run": "ridge alarm run",
    "patrolling-rim": "rim patrol",
    "holding-perimeter": "rim hold",
  };
  const HUMANOID_NPC_ARCHETYPES = [
    {
      id: "pale-wanderer",
      label: "pale wanderer",
      title: "pale wanderer",
      role: "wayfarer",
      cloak: "#dce3ea",
      trim: "#9db8cc",
      face: "#f4f6f7",
      glow: "rgba(225, 239, 246, ",
      lanternBias: 0.22,
      baseSpeed: 0.92,
      homeRadius: 5.4,
      allowIce: true,
      featured: true,
      startIntent: "watching the basin",
    },
    {
      id: "lamp-tender",
      label: "lamp tender",
      title: "lamp tender",
      role: "keeper",
      cloak: "#8f6d5e",
      trim: "#f2c99f",
      face: "#efe6de",
      glow: "rgba(255, 213, 172, ",
      lanternBias: 0.7,
      baseSpeed: 0.78,
      homeRadius: 3.6,
      allowIce: false,
      featured: false,
      startIntent: "keeping the lamp",
    },
    {
      id: "ridge-watcher",
      label: "ridge watcher",
      title: "ridge watcher",
      role: "watcher",
      cloak: "#31485d",
      trim: "#9bc0da",
      face: "#e8eef3",
      glow: "rgba(181, 217, 239, ",
      lanternBias: 0.12,
      baseSpeed: 0.88,
      homeRadius: 4.8,
      allowIce: false,
      featured: false,
      startIntent: "surveying the ridge",
    },
    {
      id: "crystal-pilgrim",
      label: "crystal pilgrim",
      title: "crystal pilgrim",
      role: "pilgrim",
      cloak: "#6b7e93",
      trim: "#d9efff",
      face: "#eef4fa",
      glow: "rgba(198, 228, 247, ",
      lanternBias: 0.18,
      baseSpeed: 0.84,
      homeRadius: 4.4,
      allowIce: true,
      featured: false,
      startIntent: "listening to the crystals",
    },
  ];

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
      followTarget: "player",
      x: 0,
      y: 0,
      z: 0,
      velocityX: 0,
      velocityY: 0,
    },
    stars: [],
    mountainBands: [],
    fogBanks: [],
    frostWisps: [],
    snowflakes: [],
    tracks: [],
    keys: Object.create(null),
    joystick: { dx: 0, dy: 0, active: false },
    pointer: {
      dragging: false,
      pointerId: null,
      lastX: 0,
      lastY: 0,
      inside: false,
      canvasX: 0,
      canvasY: 0,
      cssX: 0,
      cssY: 0,
      hover: null,
    },
    observer: {
      overlays: Object.fromEntries(OBSERVER_OVERLAY_ORDER.map((overlayId) => [overlayId, true])),
    },
    menu: {
      context: "title",
      view: "main",
      notice: "",
      lastSignature: "",
    },
    settings: {
      snowfall: "steady",
    },
    audio: {
      available: Boolean(window.AudioContext || window.webkitAudioContext),
      enabled: true,
      unlocked: false,
      playback: "simulation",
      context: null,
      masterGain: null,
      nextChimeAt: 1.1,
      chimeCount: 0,
      activeVoices: 0,
      lastChimeAt: -100,
      lastSource: null,
      focus: null,
      echoes: [],
      recentChimes: [],
      error: null,
    },
    slimepedia: {
      open: false,
      selectedId: "blue-basin",
      lastSignature: "",
      nextRefreshAt: 0,
      nextObservationAt: 0,
      observedSpecies: {
        "blue-basin": true,
        "red-ridge": true,
      },
      journalRecords: createEmptySlimepediaJournalRecords(),
    },
    player: {
      active: true,
      id: "player",
      label: LEAD_SLIME_PROFILES.player.label,
      speciesId: LEAD_SLIME_SPECIES.player,
      behaviorArchetype: SLIME_SPECIES[LEAD_SLIME_SPECIES.player].behaviorArchetype,
      habitatAffinity: SLIME_SPECIES[LEAD_SLIME_SPECIES.player].habitatAffinity,
      threatValue: SLIME_SPECIES[LEAD_SLIME_SPECIES.player].threatValue,
      comfortValue: SLIME_SPECIES[LEAD_SLIME_SPECIES.player].comfortValue,
      socialRadius: SLIME_SPECIES[LEAD_SLIME_SPECIES.player].socialRadius,
      slimepediaId: SLIME_SPECIES[LEAD_SLIME_SPECIES.player].slimepediaId,
      isLead: true,
      x: 0,
      y: 0,
      z: 0,
      driftX: 0,
      driftY: 0,
      facing: 0,
      stride: 0,
      lantern: 0,
      pauseTimer: 0,
      retargetTimer: 0,
      stuckTimer: 0,
      mode: "idle",
      target: null,
      intent: "idle",
      decisionCount: 0,
      seed: 3,
      trackDistance: 0,
      footSide: -1,
      goal: "settling",
      goalReason: "waking-up",
      relationshipMode: "paired",
      needs: {
        warmth: LEAD_SLIME_PROFILES.player.startWarmth,
        curiosity: LEAD_SLIME_PROFILES.player.startCuriosity,
        safety: LEAD_SLIME_PROFILES.player.startSafety,
        rest: LEAD_SLIME_PROFILES.player.startRest,
      },
      interest: null,
      recentVisits: [],
      threatMemory: null,
    },
    wanderer: {
      active: true,
      id: "wanderer",
      label: LEAD_SLIME_PROFILES.wanderer.label,
      speciesId: LEAD_SLIME_SPECIES.wanderer,
      behaviorArchetype: SLIME_SPECIES[LEAD_SLIME_SPECIES.wanderer].behaviorArchetype,
      habitatAffinity: SLIME_SPECIES[LEAD_SLIME_SPECIES.wanderer].habitatAffinity,
      threatValue: SLIME_SPECIES[LEAD_SLIME_SPECIES.wanderer].threatValue,
      comfortValue: SLIME_SPECIES[LEAD_SLIME_SPECIES.wanderer].comfortValue,
      socialRadius: SLIME_SPECIES[LEAD_SLIME_SPECIES.wanderer].socialRadius,
      slimepediaId: SLIME_SPECIES[LEAD_SLIME_SPECIES.wanderer].slimepediaId,
      isLead: true,
      x: 0,
      y: 0,
      z: 0,
      driftX: 0,
      driftY: 0,
      facing: 0,
      stride: 0,
      lantern: 0,
      pauseTimer: 0,
      retargetTimer: 0,
      stuckTimer: 0,
      mode: "idle",
      target: null,
      intent: "idle",
      decisionCount: 0,
      seed: 17,
      trackDistance: 0,
      footSide: -1,
      goal: "settling",
      goalReason: "waking-up",
      relationshipMode: "paired",
      needs: {
        warmth: LEAD_SLIME_PROFILES.wanderer.startWarmth,
        curiosity: LEAD_SLIME_PROFILES.wanderer.startCuriosity,
        safety: LEAD_SLIME_PROFILES.wanderer.startSafety,
        rest: LEAD_SLIME_PROFILES.wanderer.startRest,
      },
      interest: null,
      recentVisits: [],
      threatMemory: null,
    },
  };

  const patterns = createPatterns();
  initializeWorld();
  attachEvents();
  syncMenu(true);
  syncHud();
  updateStatusLine();
  startButton.focus();
  render();
  requestAnimationFrame(frame);

  function getSpeciesConfig(speciesId) {
    return SLIME_SPECIES[speciesId] || SLIME_SPECIES["blue-basin"];
  }

  function getHumanoidNpcArchetype(npcId) {
    return HUMANOID_NPC_ARCHETYPES.find((npc) => npc.id === npcId) || HUMANOID_NPC_ARCHETYPES[0];
  }

  function createEmptySlimepediaJournalRecord(speciesId) {
    return {
      speciesId,
      firstSightedAt: null,
      lastObservedAt: null,
      observationBursts: 0,
      lineages: {},
      familyLeaders: {},
      routes: {},
      territories: {},
      rareBehaviors: {},
    };
  }

  function createEmptySlimepediaJournalRecords() {
    return Object.fromEntries(
      SLIME_SPECIES_ORDER.map((speciesId) => [speciesId, createEmptySlimepediaJournalRecord(speciesId)])
    );
  }

  function ensureSlimepediaJournalRecord(speciesId) {
    if (!state.slimepedia.journalRecords?.[speciesId]) {
      state.slimepedia.journalRecords[speciesId] = createEmptySlimepediaJournalRecord(speciesId);
    }

    return state.slimepedia.journalRecords[speciesId];
  }

  function formatWatchTime(seconds) {
    const totalSeconds = Math.max(0, Math.floor(seconds || 0));
    const minutes = Math.floor(totalSeconds / 60);
    const remainder = totalSeconds % 60;
    return `${minutes}:${String(remainder).padStart(2, "0")}`;
  }

  function getMenuContextConfig(contextId = state.menu.context) {
    return MENU_CONTEXTS[contextId] || MENU_CONTEXTS.title;
  }

  function getSnowfallProfile(profileId = state.settings.snowfall) {
    return SNOWFALL_PROFILES.find((profile) => profile.id === profileId) || SNOWFALL_PROFILES[1];
  }

  function getNextSnowfallProfile(profileId = state.settings.snowfall) {
    const currentIndex = SNOWFALL_PROFILES.findIndex((profile) => profile.id === profileId);
    return SNOWFALL_PROFILES[(currentIndex + 1 + SNOWFALL_PROFILES.length) % SNOWFALL_PROFILES.length];
  }

  function recordSlimepediaJournalItem(target, key, label) {
    if (!target || !key || !label) {
      return;
    }

    if (!target[key]) {
      target[key] = {
        label,
        sightings: 0,
        firstSeenAt: state.time,
        lastSeenAt: state.time,
      };
    }

    target[key].sightings += 1;
    target[key].lastSeenAt = state.time;
  }

  function getSlimepediaJournalLeaderLabel(slime) {
    if (slime.notableName) {
      return slime.notableName;
    }
    if (slime.isLineageLeader || slime.ageStage === "elder") {
      return `${slime.familyRole || "lineage elder"} of ${slime.lineageName || slime.title}`;
    }
    return null;
  }

  function getSlimepediaJournalRouteLabel(slime) {
    if (slime.migration?.routeName) {
      return slime.migration.routeName;
    }
    if (slime.patrolRoute?.routeName) {
      return `${slime.patrolRoute.routeName} patrol`;
    }
    return null;
  }

  function getSlimepediaRareBehaviorLabel(slime) {
    if (!slime?.intent) {
      return null;
    }
    if (slime.intent.startsWith("dominating-")) {
      return "dominance display";
    }
    return SLIME_JOURNAL_BEHAVIORS[slime.intent] || null;
  }

  function getSlimepediaObservedSpecimens() {
    const specimens = [];
    const origin = getObservationOrigin();

    if (state.player.active) {
      specimens.push(state.player);
    }
    if (state.wanderer.active) {
      specimens.push(state.wanderer);
    }

    if (origin && state.world?.slimes?.length) {
      for (const slime of state.world.slimes) {
        if (Math.hypot(slime.x - origin.x, slime.y - origin.y) <= 11.5) {
          specimens.push(slime);
        }
      }
    }

    return specimens;
  }

  function updateSlimepediaJournal(force = false) {
    if (!state.world || (!force && state.time < state.slimepedia.nextObservationAt)) {
      return;
    }

    state.slimepedia.nextObservationAt = state.time + 0.55;

    for (const slime of getSlimepediaObservedSpecimens()) {
      const record = ensureSlimepediaJournalRecord(slime.speciesId);
      if (record.firstSightedAt == null) {
        record.firstSightedAt = state.time;
      }

      record.lastObservedAt = state.time;
      record.observationBursts += 1;

      if (slime.lineageName) {
        recordSlimepediaJournalItem(record.lineages, slime.lineageName, slime.lineageName);
      }

      const leaderLabel = getSlimepediaJournalLeaderLabel(slime);
      if (leaderLabel) {
        recordSlimepediaJournalItem(record.familyLeaders, leaderLabel, leaderLabel);
      }

      const routeLabel = getSlimepediaJournalRouteLabel(slime);
      if (routeLabel) {
        recordSlimepediaJournalItem(record.routes, routeLabel, routeLabel);
      }

      if (slime.territoryName) {
        recordSlimepediaJournalItem(record.territories, slime.territoryName, slime.territoryName);
      }

      const behaviorLabel = getSlimepediaRareBehaviorLabel(slime);
      if (behaviorLabel) {
        recordSlimepediaJournalItem(record.rareBehaviors, behaviorLabel, behaviorLabel);
      }
    }
  }

  function getTopSlimepediaJournalItems(items, limit = 3) {
    return Object.values(items || {})
      .sort((left, right) => right.sightings - left.sightings || left.firstSeenAt - right.firstSeenAt)
      .slice(0, limit);
  }

  function getSlimepediaJournalSummary(speciesId) {
    const record = ensureSlimepediaJournalRecord(speciesId);
    const lineages = getTopSlimepediaJournalItems(record.lineages);
    const leaders = getTopSlimepediaJournalItems(record.familyLeaders);
    const routes = getTopSlimepediaJournalItems(record.routes);
    const territories = getTopSlimepediaJournalItems(record.territories);
    const rareBehaviors = getTopSlimepediaJournalItems(record.rareBehaviors);
    const completed =
      Number(record.firstSightedAt != null) +
      Number(lineages.length > 0) +
      Number(leaders.length > 0) +
      Number(routes.length > 0) +
      Number(territories.length > 0) +
      Number(rareBehaviors.length > 0);

    return {
      progress: completed,
      progressLabel: `${completed}/6 logged`,
      observationBursts: record.observationBursts,
      firstSightingLabel: record.firstSightedAt == null ? "pending" : `${formatWatchTime(record.firstSightedAt)} this watch`,
      lastObservedLabel: record.lastObservedAt == null ? "not yet reacquired" : formatWatchTime(record.lastObservedAt),
      favoriteTerritory: territories[0]?.label || "not yet traced",
      lineages,
      leaders,
      routes,
      territories,
      rareBehaviors,
      rows: [
        { label: "First sighting", value: record.firstSightedAt == null ? "pending" : `${formatWatchTime(record.firstSightedAt)} this watch` },
        { label: "Lineages logged", value: lineages.length ? lineages.map((item) => item.label).join(", ") : "none yet" },
        { label: "Family leaders", value: leaders.length ? leaders.map((item) => item.label).join(", ") : "none yet" },
        { label: "Routes logged", value: routes.length ? routes.map((item) => item.label).join(", ") : "none yet" },
        { label: "Favorite territory", value: territories[0]?.label || "not yet traced" },
        { label: "Rare behaviors", value: rareBehaviors.length ? rareBehaviors.map((item) => item.label).join(", ") : "none yet" },
      ],
    };
  }

  function getSlimepediaJournalDebugSummary() {
    return Object.fromEntries(
      SLIME_SPECIES_ORDER.map((speciesId) => {
        const summary = getSlimepediaJournalSummary(speciesId);
        return [
          speciesId,
          {
            progress: summary.progress,
            firstSighting: summary.firstSightingLabel,
            lastObserved: summary.lastObservedLabel,
            favoriteTerritory: summary.favoriteTerritory,
            lineages: summary.lineages.map((item) => item.label),
            familyLeaders: summary.leaders.map((item) => item.label),
            routes: summary.routes.map((item) => item.label),
            rareBehaviors: summary.rareBehaviors.map((item) => item.label),
          },
        ];
      })
    );
  }

  function getWorldCenterPoint() {
    const center = WORLD_SIZE * 0.5;
    return { x: center, y: center };
  }

  function getSectorIndexForPoint(x, y) {
    const center = getWorldCenterPoint();
    const angle = (Math.atan2(center.y - y, x - center.x) + Math.PI * 2) % (Math.PI * 2);
    return Math.round(angle / (Math.PI / 4)) % SLIME_TERRITORY_SECTORS.length;
  }

  function getSectorNameForPoint(x, y) {
    return SLIME_TERRITORY_SECTORS[getSectorIndexForPoint(x, y)] || "North";
  }

  function getSpeciesTerritoryName(species, sectorName, anchorKind = null) {
    if (species.id === "blue-basin") {
      return `${sectorName} Basin Reach`;
    }
    if (species.id === "red-ridge") {
      return `${sectorName} Ridge Watch`;
    }
    if (species.id === "lantern") {
      return anchorKind === "frost-lamp" ? `${sectorName} Lamp Hearth` : `${sectorName} Ruin Hearth`;
    }
    if (species.id === "iceglass") {
      return `${sectorName} Iceglass Run`;
    }
    return `${sectorName} Rim Patrol`;
  }

  function getSpeciesTerritoryKind(species) {
    if (species.id === "blue-basin") {
      return "basin-range";
    }
    if (species.id === "red-ridge") {
      return "ridge-range";
    }
    if (species.id === "lantern") {
      return "safe-hearth";
    }
    if (species.id === "iceglass") {
      return "migration-lane";
    }
    return "perimeter-route";
  }

  function getSpeciesLineagePool(speciesId) {
    return SLIME_LINEAGE_NAMES[speciesId] || SLIME_LINEAGE_NAMES["blue-basin"];
  }

  function isHabitatTileForSpecies(tile, speciesId) {
    if (!tile || tile.type === "stone" || tile.tree || tile.rock) {
      return false;
    }
    if (speciesId === "iceglass") {
      return tile.type === "ice";
    }
    if (speciesId === "lantern") {
      return tile.type === "snow";
    }
    if (speciesId === "apex-snow") {
      return tile.type === "snow" && tile.biome !== "forest";
    }
    if (speciesId === "red-ridge") {
      return tile.type === "snow";
    }
    return tile.type === "snow" || tile.type === "ice";
  }

  function findSpeciesHabitatTile(tiles, originX, originY, targetX, targetY, speciesId, searchRadius = 5) {
    let best = null;

    for (let offsetY = -searchRadius; offsetY <= searchRadius; offsetY += 1) {
      for (let offsetX = -searchRadius; offsetX <= searchRadius; offsetX += 1) {
        const tile = getTileFrom(tiles, Math.round(targetX) + offsetX, Math.round(targetY) + offsetY);
        if (!tile || !isHabitatTileForSpecies(tile, speciesId)) {
          continue;
        }

        const worldX = tile.x + 0.5;
        const worldY = tile.y + 0.5;
        const targetDistance = Math.hypot(worldX - targetX, worldY - targetY);
        const originDistance = Math.hypot(worldX - originX, worldY - originY);
        let score = targetDistance * 0.78 + originDistance * 0.12;

        if (speciesId === "iceglass") {
          score -= tile.type === "ice" ? 0.65 : 0;
          score += Math.abs(tile.height - 4) * 0.08;
        } else if (speciesId === "red-ridge") {
          score -= clamp(tile.height / 8, 0, 1) * 0.34;
        } else if (speciesId === "blue-basin") {
          score += tile.type === "ice" ? 0.28 : -0.08;
        } else if (speciesId === "apex-snow") {
          const center = getWorldCenterPoint();
          score += Math.abs(Math.hypot(worldX - center.x, worldY - center.y) - Math.hypot(originX - center.x, originY - center.y)) * 0.16;
        }

        if (!best || score < best.score) {
          best = { x: tile.x, y: tile.y, score };
        }
      }
    }

    return best;
  }

  function buildWildTerritory(candidate, species, worldSeed) {
    const center = getWorldCenterPoint();
    const originX = candidate.x + 0.5;
    const originY = candidate.y + 0.5;
    const offsetX = originX - center.x;
    const offsetY = originY - center.y;
    const distance = Math.max(0.001, Math.hypot(offsetX, offsetY));
    const dirX = offsetX / distance;
    const dirY = offsetY / distance;
    const sectorIndex = getSectorIndexForPoint(originX, originY);
    const sectorName = getSectorNameForPoint(originX, originY);
    const territoryNoise = hash2(candidate.x + worldSeed * 0.01, candidate.y - worldSeed * 0.02, 585);
    let centerX = originX;
    let centerY = originY;
    let radius = species.roamRadius;

    if (species.id === "blue-basin") {
      centerX = clamp(center.x + offsetX * 0.46, 2.5, WORLD_SIZE - 2.5);
      centerY = clamp(center.y + offsetY * 0.46, 2.5, WORLD_SIZE - 2.5);
      radius = 4.6 + territoryNoise * 1.7;
    } else if (species.id === "red-ridge") {
      centerX = clamp(center.x + dirX * clamp(distance + 1.8, 7, 17), 2.5, WORLD_SIZE - 2.5);
      centerY = clamp(center.y + dirY * clamp(distance + 1.8, 7, 17), 2.5, WORLD_SIZE - 2.5);
      radius = 5.5 + territoryNoise * 2.1;
    } else if (species.id === "lantern") {
      radius = 2.3 + territoryNoise * 1.1;
    } else if (species.id === "iceglass") {
      radius = 6.3 + territoryNoise * 2.2;
    } else {
      const ringDistance = clamp(Math.max(10.5, distance + 0.4), 10.5, 17.5);
      centerX = clamp(center.x + dirX * ringDistance, 2.5, WORLD_SIZE - 2.5);
      centerY = clamp(center.y + dirY * ringDistance, 2.5, WORLD_SIZE - 2.5);
      radius = 4 + territoryNoise * 1.4;
    }

    return {
      id: `${species.id}-${sectorIndex}-${Math.floor(centerX)}-${Math.floor(centerY)}`,
      name: getSpeciesTerritoryName(species, sectorName, candidate.anchorKind),
      kind: getSpeciesTerritoryKind(species),
      centerX,
      centerY,
      radius,
      sectorName,
      sectorIndex,
    };
  }

  function buildWildLineage(species, territory, candidate, worldSeed, index) {
    const pool = getSpeciesLineagePool(species.id);
    const lineageSourceX = candidate.lineageSourceX ?? candidate.x;
    const lineageSourceY = candidate.lineageSourceY ?? candidate.y;
    const clusterX = Math.floor(lineageSourceX / 8);
    const clusterY = Math.floor(lineageSourceY / 8);
    const lineageSectorIndex = candidate.lineageSectorIndex ?? territory.sectorIndex;
    const lineageSeed = hash2(clusterX + lineageSectorIndex * 11, clusterY + worldSeed * 0.01, species.id.length * 101);
    const first = pool.first[Math.floor(lineageSeed * pool.first.length) % pool.first.length];
    const second = pool.second[Math.floor(hash2(clusterY, clusterX, worldSeed * 0.02 + 589) * pool.second.length) % pool.second.length];
    const lineageId = `${species.id}-${lineageSectorIndex}-${clusterX}-${clusterY}`;
    const lineageName = `${first} ${second}`;
    const roles = SLIME_GROUP_ROLES[species.id] || SLIME_GROUP_ROLES["blue-basin"];
    const groupRole = roles[Math.floor(hash2(candidate.x + worldSeed * 0.01, candidate.y, 591) * roles.length) % roles.length];
    const notableBias = species.id === "lantern" || species.id === "apex-snow" ? 0.46 : species.id === "red-ridge" ? 0.72 : 0.8;
    const notableRoll = hash2(candidate.x - worldSeed * 0.01, candidate.y + index * 0.1, 593);
    const notableName =
      notableRoll > notableBias || index === 0
        ? `${pool.notable[Math.floor(notableRoll * pool.notable.length) % pool.notable.length]} of ${lineageName}`
        : null;

    return {
      id: lineageId,
      name: lineageName,
      groupRole,
      notableName,
    };
  }

  function getCandidateLineageClusterKey(candidate) {
    return `${candidate.speciesId}-${getSectorIndexForPoint(candidate.x + 0.5, candidate.y + 0.5)}-${Math.floor(candidate.x / 8)}-${Math.floor(candidate.y / 8)}`;
  }

  function buildWildFamilyProfile(species, lineage, candidate, worldSeed) {
    const ageRoll = hash2(candidate.x + worldSeed * 0.01, candidate.y - worldSeed * 0.01, 603);
    const pairRoleHint = candidate.familyPairRole || null;
    let ageStage = "adult";

    if (pairRoleHint === "junior" && species.id !== "apex-snow") {
      ageStage = "youngling";
    } else if (lineage.notableName) {
      ageStage = "elder";
    } else if (species.id === "apex-snow") {
      ageStage = ageRoll > 0.62 ? "elder" : "adult";
    } else if (species.id === "lantern") {
      ageStage = ageRoll < 0.12 ? "youngling" : ageRoll > 0.72 ? "elder" : "adult";
    } else if (ageRoll < (species.id === "blue-basin" ? 0.26 : species.id === "red-ridge" ? 0.2 : 0.17)) {
      ageStage = "youngling";
    } else if (ageRoll > 0.82) {
      ageStage = "elder";
    }

    const leadership =
      hash2(candidate.x - worldSeed * 0.01, candidate.y + worldSeed * 0.02, 605) +
      (lineage.notableName ? 0.62 : 0) +
      (ageStage === "elder" ? 0.24 : 0) -
      (ageStage === "youngling" ? 0.45 : 0);
    if (pairRoleHint === "leader" && ageStage === "youngling") {
      ageStage = species.id === "lantern" ? "elder" : "adult";
    }

    const isLineageLeader = pairRoleHint === "leader" || Boolean(lineage.notableName) || (ageStage === "elder" && leadership > 0.93);
    let familyRole = lineage.groupRole;

    if (ageStage === "youngling") {
      familyRole =
        species.id === "iceglass"
          ? "glide youngling"
          : species.id === "lantern"
            ? "hearth sprout"
            : "youngling";
    } else if (species.id === "lantern") {
      familyRole = isLineageLeader ? "hearth elder" : ageStage === "elder" ? "hearth aunt" : "hearth tender";
    } else if (species.id === "iceglass") {
      familyRole = isLineageLeader ? "route elder" : ageStage === "elder" ? "lane keeper" : "route sibling";
    } else if (species.id === "red-ridge") {
      familyRole = isLineageLeader ? "lineage elder" : ageStage === "elder" ? "protector" : /lookout|caller/.test(lineage.groupRole) ? "protector" : "ridge sibling";
    } else if (species.id === "apex-snow") {
      familyRole = isLineageLeader ? "patrol elder" : ageStage === "elder" ? "rim enforcer" : "patrol hunter";
    } else if (isLineageLeader) {
      familyRole = "lineage elder";
    } else if (ageStage === "elder") {
      familyRole = "elder sibling";
    }

    return {
      ageStage,
      familyRole,
      isLineageLeader,
      leadership: clamp(leadership, 0, 1.6),
      protectsYoung:
        ageStage !== "youngling" &&
        (species.id === "red-ridge" || species.id === "lantern" || species.id === "apex-snow" || ageStage === "elder"),
    };
  }

  function buildWildMigration(candidate, species, territory, worldSeed, tiles) {
    if (species.id === "lantern" || species.id === "apex-snow") {
      return null;
    }

    const migrates =
      species.id === "iceglass" ||
      hash2(candidate.x + worldSeed * 0.01, candidate.y - worldSeed * 0.02, 595) > (species.id === "red-ridge" ? 0.34 : 0.46);
    if (!migrates) {
      return null;
    }

    const center = getWorldCenterPoint();
    const originX = territory.centerX;
    const originY = territory.centerY;
    const radialAngle = Math.atan2(originY - center.y, originX - center.x);
    const laneAngle =
      species.id === "iceglass"
        ? radialAngle + (hash2(candidate.x, candidate.y, 597) > 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5)
        : species.id === "red-ridge"
          ? radialAngle
          : radialAngle + (hash2(candidate.x, candidate.y, 599) > 0.5 ? 0.7 : -0.7);
    const baseDistances =
      species.id === "iceglass"
        ? [-territory.radius * 0.55, territory.radius * 0.2, territory.radius * 0.82]
        : species.id === "red-ridge"
          ? [-territory.radius * 0.25, territory.radius * 0.28, territory.radius * 0.74]
          : [-territory.radius * 0.18, territory.radius * 0.34, territory.radius * 0.68];
    const waypoints = [];

    for (const distance of baseDistances) {
      const targetX = originX + Math.cos(laneAngle) * distance;
      const targetY = originY + Math.sin(laneAngle) * distance;
      const resolved = findSpeciesHabitatTile(tiles, originX, originY, targetX, targetY, species.id, species.id === "iceglass" ? 4 : 5);
      if (resolved && !waypoints.some((waypoint) => waypoint.x === resolved.x && waypoint.y === resolved.y)) {
        waypoints.push({
          x: resolved.x,
          y: resolved.y,
          label: species.id === "iceglass" ? "glide waypoint" : distance < 0 ? "home drift" : "range drift",
        });
      }
    }

    if (waypoints.length < 2) {
      return null;
    }

    return {
      routeName:
        species.id === "iceglass"
          ? `${territory.sectorName} migration lane`
          : species.id === "red-ridge"
            ? `${territory.sectorName} ridge circuit`
            : `${territory.sectorName} basin drift`,
      waypoints,
      currentIndex: 0,
      nextIndex: 1,
      direction: 1,
      cadence: species.id === "iceglass" ? 3.2 : species.id === "red-ridge" ? 5.1 : 6.4,
      nextShiftAt: hash2(candidate.x, candidate.y, 601) * 1.8,
    };
  }

  function buildApexPatrolRoute(candidate, territory, worldSeed, tiles) {
    const center = getWorldCenterPoint();
    const baseAngle = Math.atan2(territory.centerY - center.y, territory.centerX - center.x);
    const radius = Math.hypot(territory.centerX - center.x, territory.centerY - center.y);
    const waypoints = [];

    for (const offset of [-0.8, -0.22, 0.32, 0.86]) {
      const angle = baseAngle + offset;
      const targetX = center.x + Math.cos(angle) * radius;
      const targetY = center.y + Math.sin(angle) * radius;
      const resolved = findSpeciesHabitatTile(tiles, territory.centerX, territory.centerY, targetX, targetY, "apex-snow", 4);
      if (resolved && !waypoints.some((waypoint) => waypoint.x === resolved.x && waypoint.y === resolved.y)) {
        waypoints.push({
          x: resolved.x,
          y: resolved.y,
          label: "rim mark",
        });
      }
    }

    if (waypoints.length < 2) {
      return null;
    }

    return {
      routeName: territory.name,
      radius,
      waypoints,
      index: 0,
    };
  }

  function applySpeciesIdentity(actor, speciesId, isLead = false) {
    const species = getSpeciesConfig(speciesId);
    actor.speciesId = species.id;
    actor.behaviorArchetype = species.behaviorArchetype;
    actor.habitatAffinity = species.habitatAffinity;
    actor.threatValue = species.threatValue;
    actor.comfortValue = species.comfortValue;
    actor.socialRadius = species.socialRadius;
    actor.slimepediaId = species.slimepediaId;
    actor.isLead = isLead;
    return species;
  }

  function markSpeciesObserved(speciesId) {
    if (!speciesId || !state.slimepedia.observedSpecies) {
      return;
    }
    state.slimepedia.observedSpecies[speciesId] = true;
  }

  function discoverVisibleSpecies() {
    markSpeciesObserved(state.player.active ? state.player.speciesId : null);
    markSpeciesObserved(state.wanderer.active ? state.wanderer.speciesId : null);

    const observationOrigin = getObservationOrigin();
    if (!observationOrigin || !state.world) {
      return;
    }

    for (const slime of state.world.slimes) {
      if (Math.hypot(slime.x - observationOrigin.x, slime.y - observationOrigin.y) <= 11.5) {
        markSpeciesObserved(slime.speciesId);
      }
    }
  }

  function getSpeciesCountMap(radius = null, origin = null) {
    const counts = Object.fromEntries(SLIME_SPECIES_ORDER.map((speciesId) => [speciesId, 0]));
    const shouldInclude = (x, y) => !origin || radius == null || Math.hypot(x - origin.x, y - origin.y) <= radius;

    if (state.player.active && shouldInclude(state.player.x, state.player.y)) {
      counts[state.player.speciesId] += 1;
    }
    if (state.wanderer.active && shouldInclude(state.wanderer.x, state.wanderer.y)) {
      counts[state.wanderer.speciesId] += 1;
    }

    if (state.world?.slimes?.length) {
      for (const slime of state.world.slimes) {
        if (shouldInclude(slime.x, slime.y)) {
          counts[slime.speciesId] += 1;
        }
      }
    }

    return counts;
  }

  function getDominantPressureSource(origin) {
    const apexThreat = findNearestWildSlime(origin, 8.4);
    if (apexThreat) {
      return {
        type: "apex-snow",
        label: "apex snow slime",
        pressure: round(apexThreat.pressure, 2),
      };
    }

    const warning = findStrongestScoutWarning(origin, 8.4);
    if (warning) {
      return {
        type: "red-ridge-warning",
        label: "red ridge warning",
        pressure: round(warning.strength, 2),
      };
    }

    return null;
  }

  function getNearbyComfortSources(origin) {
    const comfort = [];

    for (const lamp of state.world.lamps) {
      const distance = Math.hypot(lamp.x + 0.5 - origin.x, lamp.y + 0.5 - origin.y);
      if (distance <= 6.4) {
        comfort.push({ type: "frost-lamp", distance: round(distance, 2) });
      }
    }

    for (const landmark of state.world.landmarks) {
      const distance = Math.hypot(landmark.x + 0.5 - origin.x, landmark.y + 0.5 - origin.y);
      if (distance <= 6.4) {
        comfort.push({ type: landmark.kind, distance: round(distance, 2) });
      }
    }

    for (const slime of state.world.slimes) {
      if (!isComfortSlime(slime)) {
        continue;
      }

      const distance = Math.hypot(slime.x - origin.x, slime.y - origin.y);
      if (distance <= 7) {
        comfort.push({ type: "lantern-slime", distance: round(distance, 2) });
      }
    }

    return comfort.sort((left, right) => left.distance - right.distance).slice(0, 4);
  }

  function getEcosystemSummary() {
    const territories = [...new Set(state.world.slimes.map((slime) => slime.territoryName).filter(Boolean))];
    const lineages = [...new Set(state.world.slimes.map((slime) => slime.lineageName).filter(Boolean))];
    const familyStates = [...new Set(state.world.slimes.map((slime) => slime.lineageId).filter(Boolean))]
      .map((lineageId) => {
        const members = state.world.slimes.filter((slime) => slime.lineageId === lineageId);
        if (!members.length) {
          return null;
        }

        const intents = [...new Set(members.map((slime) => slime.intent).filter(Boolean))];
        const leader = members.find((slime) => slime.isLineageLeader || slime.notableName) || members.find((slime) => slime.ageStage === "elder") || members[0];
        return {
          lineageId,
          lineageName: members[0].lineageName || lineageId,
          speciesId: members[0].speciesId,
          members: members.length,
          younglings: members.filter((slime) => slime.ageStage === "youngling").length,
          elders: members.filter((slime) => slime.ageStage === "elder").length,
          leader: leader.notableName || leader.familyRole || leader.title,
      dominantIntent:
            intents.find((intent) =>
              [
                "leading-migration",
                "following-elder",
                "shadowing-elder",
                "guarding-young",
                "huddling-with-kin",
                "holding-lineage",
                "splitting-range",
                "regrouping-lineage",
              ].includes(intent)
            ) || intents[0],
        };
      })
      .filter(Boolean)
      .slice(0, 8);
    const notableSlimes = state.world.slimes
      .filter((slime) => slime.notableName)
      .map((slime) => ({
        name: slime.notableName,
        speciesId: slime.speciesId,
        lineage: slime.lineageName,
      }))
      .slice(0, 6);
    const activeRoutes = state.world.slimes
      .filter((slime) => slime.migration || slime.patrolRoute)
      .map((slime) => ({
        speciesId: slime.speciesId,
        route:
          slime.migration?.routeName ||
          slime.patrolRoute?.routeName ||
          slime.territoryName ||
          null,
        territory: slime.territoryName || null,
        intent: slime.intent,
        notableName: slime.notableName || null,
        familyRole: slime.familyRole || null,
        ageStage: slime.ageStage || null,
      }))
      .slice(0, 8);

    return {
      territories: territories.length,
      lineages: lineages.length,
      migrations: state.world.slimes.filter((slime) => Boolean(slime.migration)).length,
      younglings: state.world.slimes.filter((slime) => slime.ageStage === "youngling").length,
      elders: state.world.slimes.filter((slime) => slime.ageStage === "elder").length,
      activeRoutes,
      familyStates,
      notableSlimes,
    };
  }

  function getActiveObserverOverlayIds() {
    return OBSERVER_OVERLAY_ORDER.filter((overlayId) => state.observer.overlays[overlayId]);
  }

  function getSpeciesOverlayTone(speciesId, alpha = 1) {
    switch (speciesId) {
      case "blue-basin":
        return `rgba(133, 191, 236, ${alpha})`;
      case "red-ridge":
        return `rgba(227, 157, 177, ${alpha})`;
      case "lantern":
        return `rgba(255, 213, 161, ${alpha})`;
      case "iceglass":
        return `rgba(194, 245, 255, ${alpha})`;
      case "apex-snow":
        return `rgba(222, 240, 255, ${alpha})`;
      default:
        return `rgba(204, 226, 242, ${alpha})`;
    }
  }

  function getLineageOverlayTone(lineageId, speciesId, alpha = 1) {
    const seed = hashString(`${speciesId}:${lineageId || "wild"}`);
    let hueBase = 205;
    let hueRange = 18;
    let saturation = 74;
    let lightness = 69;

    switch (speciesId) {
      case "red-ridge":
        hueBase = 350;
        hueRange = 24;
        saturation = 72;
        lightness = 72;
        break;
      case "lantern":
        hueBase = 32;
        hueRange = 20;
        saturation = 78;
        lightness = 72;
        break;
      case "iceglass":
        hueBase = 188;
        hueRange = 18;
        saturation = 82;
        lightness = 77;
        break;
      case "apex-snow":
        hueBase = 214;
        hueRange = 12;
        saturation = 58;
        lightness = 82;
        break;
      default:
        hueBase = 206;
        hueRange = 22;
        saturation = 76;
        lightness = 70;
        break;
    }

    const hue = (hueBase + (seed - 0.5) * hueRange + 360) % 360;
    const sat = clamp(saturation + (seed - 0.5) * 10, 48, 88);
    const light = clamp(lightness + (0.5 - seed) * 12, 56, 84);
    return `hsla(${Math.round(hue)}, ${Math.round(sat)}%, ${Math.round(light)}%, ${alpha})`;
  }

  function isWorldPointNearCamera(x, y, camera, padding = 4.5) {
    if (Math.abs(x - camera.focusX) > 18 + padding || Math.abs(y - camera.focusY) > 18 + padding) {
      return false;
    }

    const projected = projectTile(x, y, getHeight(Math.floor(x), Math.floor(y)), camera);
    return projected.x >= -160 && projected.x <= WIDTH + 160 && projected.y >= -120 && projected.y <= HEIGHT + 140;
  }

  function describeObserverLineageLeader(slime) {
    if (!slime) {
      return null;
    }
    return slime.notableName || slime.familyRole || slime.groupRole || slime.title;
  }

  function buildObserverLineageGroups(visibleSlimes) {
    const lineageMap = new Map();

    for (const slime of visibleSlimes) {
      if (!slime.lineageId) {
        continue;
      }

      if (!lineageMap.has(slime.lineageId)) {
        lineageMap.set(slime.lineageId, {
          id: slime.lineageId,
          name: slime.lineageName || slime.lineageId,
          speciesId: slime.speciesId,
          members: [],
        });
      }

      lineageMap.get(slime.lineageId).members.push(slime);
    }

    return [...lineageMap.values()]
      .map((group) => {
        const leader =
          group.members.find((slime) => slime.isLineageLeader || slime.notableName) ||
          group.members.find((slime) => slime.ageStage === "elder") ||
          group.members[0];
        return {
          id: group.id,
          name: group.name,
          speciesId: group.speciesId,
          members: group.members.length,
          younglings: group.members.filter((slime) => slime.ageStage === "youngling").length,
          leaderLabel: describeObserverLineageLeader(leader),
          leaderX: leader?.x ?? 0,
          leaderY: leader?.y ?? 0,
          leaderZ: leader?.z ?? 0,
          color: getLineageOverlayTone(group.id, group.speciesId, 0.92),
          glow: getLineageOverlayTone(group.id, group.speciesId, 0.2),
        };
      })
      .sort((left, right) => right.members - left.members || left.name.localeCompare(right.name));
  }

  function buildObserverTerritories(visibleSlimes) {
    const territoryMap = new Map();
    const lineageColorsEnabled = state.observer.overlays.lineageColors;

    for (const slime of visibleSlimes) {
      if (!slime.territoryId || territoryMap.has(slime.territoryId)) {
        continue;
      }

      const members = state.world.slimes.filter((candidate) => candidate.territoryId === slime.territoryId);
      const lineageCounts = new Map();
      for (const member of members) {
        if (member.lineageId) {
          lineageCounts.set(member.lineageId, (lineageCounts.get(member.lineageId) || 0) + 1);
        }
      }
      const dominantLineageId =
        [...lineageCounts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ||
        slime.lineageId ||
        null;
      const color = lineageColorsEnabled && dominantLineageId
        ? getLineageOverlayTone(dominantLineageId, slime.speciesId, 0.9)
        : getSpeciesOverlayTone(slime.speciesId, 0.9);

      territoryMap.set(slime.territoryId, {
        id: slime.territoryId,
        name: slime.territoryName || slime.title,
        kind: slime.territoryKind || null,
        speciesId: slime.speciesId,
        centerX: slime.territoryCenterX ?? slime.homeX ?? slime.x,
        centerY: slime.territoryCenterY ?? slime.homeY ?? slime.y,
        radius: slime.territoryRadius ?? slime.homeRadius ?? getSpeciesConfig(slime.speciesId).roamRadius,
        members: members.length,
        lineages: [...new Set(members.map((member) => member.lineageName).filter(Boolean))],
        dominantLineageId,
        dominantLineageName:
          members.find((member) => member.lineageId === dominantLineageId)?.lineageName ||
          slime.lineageName ||
          null,
        stroke: color,
        fill: lineageColorsEnabled && dominantLineageId
          ? getLineageOverlayTone(dominantLineageId, slime.speciesId, 0.06)
          : getSpeciesOverlayTone(slime.speciesId, 0.06),
      });
    }

    return [...territoryMap.values()].sort((left, right) => right.radius - left.radius || right.members - left.members);
  }

  function buildObserverComfortZones(camera) {
    const zones = [];

    for (const lamp of state.world.lamps) {
      const worldX = lamp.x + 0.5;
      const worldY = lamp.y + 0.5;
      if (!isWorldPointNearCamera(worldX, worldY, camera, 3.8)) {
        continue;
      }
      zones.push({
        type: "frost-lamp",
        label: "frost lamp",
        x: worldX,
        y: worldY,
        radius: 2.3 + lamp.attention * 2.2 + lamp.flare * 0.8,
        strength: round(0.46 + lamp.glow * 0.5 + lamp.flare * 0.24, 2),
        fill: "rgba(255, 211, 160, 0.08)",
        stroke: "rgba(255, 224, 188, 0.28)",
      });
    }

    for (const landmark of state.world.landmarks) {
      const worldX = landmark.x + 0.5;
      const worldY = landmark.y + 0.5;
      if (!isWorldPointNearCamera(worldX, worldY, camera, 4.2)) {
        continue;
      }
      zones.push({
        type: landmark.kind,
        label: landmark.kind.replace(/-/g, " "),
        x: worldX,
        y: worldY,
        radius: landmark.kind === "moon-shrine" ? 3.3 + landmark.omen * 1.4 : 2.5 + landmark.pulse * 1.6,
        strength: round(0.32 + landmark.pulse * 0.32 + landmark.omen * 0.34, 2),
        fill: "rgba(199, 229, 255, 0.06)",
        stroke: "rgba(191, 230, 255, 0.24)",
      });
    }

    for (const slime of state.world.slimes) {
      if (!isComfortSlime(slime) || !isWorldPointNearCamera(slime.x, slime.y, camera, 4.8)) {
        continue;
      }

      const stroke = state.observer.overlays.lineageColors && slime.lineageId
        ? getLineageOverlayTone(slime.lineageId, slime.speciesId, 0.34)
        : getSpeciesOverlayTone(slime.speciesId, 0.34);
      const fill = state.observer.overlays.lineageColors && slime.lineageId
        ? getLineageOverlayTone(slime.lineageId, slime.speciesId, 0.09)
        : getSpeciesOverlayTone(slime.speciesId, 0.09);

      zones.push({
        type: "lantern-slime",
        label: slime.lineageName ? `${slime.lineageName} hearth` : "lantern hearth",
        x: slime.x,
        y: slime.y,
        radius: 3.4 + (slime.comfortPulse || slime.comfortValue || 0.5) * 2.1,
        strength: round(0.52 + (slime.comfortPulse || slime.comfortValue || 0.5) * 0.46, 2),
        fill,
        stroke,
      });
    }

    return zones.sort((left, right) => right.strength - left.strength).slice(0, 12);
  }

  function buildObserverPressureZones(visibleSlimes) {
    const zones = [];

    for (const slime of visibleSlimes) {
      if (isApexSlime(slime)) {
        zones.push({
          type: "apex-pressure",
          label: slime.notableName || slime.title,
          x: slime.x,
          y: slime.y,
          radius: 3.1 + (slime.menaceRadius || 0.8) * 3.4 + (slime.power || 1) * 0.45,
          strength: round(clamp((slime.threat || 0.8) + (slime.power || 1) * 0.2, 0, 2), 2),
          fill: "rgba(221, 240, 255, 0.06)",
          stroke: "rgba(236, 247, 255, 0.24)",
          source: "apex",
        });
      }

      if (slime.speciesId === "red-ridge" && slime.warningPulse > 0.14) {
        zones.push({
          type: "ridge-warning",
          label: slime.lineageName ? `${slime.lineageName} warning` : "ridge warning",
          x: slime.x,
          y: slime.y,
          radius: 2.2 + slime.warningPulse * 4.2,
          strength: round(slime.warningPulse, 2),
          fill: "rgba(244, 169, 188, 0.06)",
          stroke: "rgba(244, 188, 203, 0.24)",
          source: "warning",
        });
      }
    }

    return zones.sort((left, right) => right.strength - left.strength).slice(0, 10);
  }

  function buildObserverMigrationTrails(visibleSlimes) {
    const trailMap = new Map();
    const lineageColorsEnabled = state.observer.overlays.lineageColors;

    for (const slime of visibleSlimes) {
      const route = slime.migration || slime.patrolRoute;
      if (!route?.waypoints?.length) {
        continue;
      }

      const trailId = route.routeName
        ? `${slime.speciesId}:${slime.lineageId || slime.territoryId || slime.seed}:${route.routeName}`
        : `${slime.speciesId}:${slime.lineageId || slime.territoryId || slime.seed}`;

      if (trailMap.has(trailId)) {
        continue;
      }

      const stroke = lineageColorsEnabled && slime.lineageId
        ? getLineageOverlayTone(slime.lineageId, slime.speciesId, 0.46)
        : getSpeciesOverlayTone(slime.speciesId, 0.44);
      const glow = lineageColorsEnabled && slime.lineageId
        ? getLineageOverlayTone(slime.lineageId, slime.speciesId, 0.14)
        : getSpeciesOverlayTone(slime.speciesId, 0.14);

      trailMap.set(trailId, {
        id: trailId,
        speciesId: slime.speciesId,
        lineageId: slime.lineageId || null,
        routeName: route.routeName || slime.territoryName || slime.title,
        type: slime.patrolRoute ? "patrol" : "migration",
        leaderLabel: describeObserverLineageLeader(slime),
        waypoints: route.waypoints.map((waypoint) => ({
          x: waypoint.x + 0.5,
          y: waypoint.y + 0.5,
          z: getHeight(waypoint.x, waypoint.y),
          label: waypoint.label,
        })),
        activeIndex:
          typeof route.nextIndex === "number"
            ? route.nextIndex
            : typeof route.index === "number"
              ? route.index
              : typeof route.currentIndex === "number"
                ? route.currentIndex
                : 0,
        stroke,
        glow,
      });
    }

    return [...trailMap.values()].sort((left, right) => left.routeName.localeCompare(right.routeName)).slice(0, 10);
  }

  function collectObserverOverlayData(camera = getCamera()) {
    if (!state.world) {
      return {
        activeOverlays: getActiveObserverOverlayIds(),
        territories: [],
        comfortZones: [],
        pressureZones: [],
        migrationTrails: [],
        lineages: [],
        visibleWildSlimes: [],
      };
    }

    const visibleWildSlimes = state.world.slimes
      .filter((slime) => slime.active && isWorldPointNearCamera(slime.x, slime.y, camera, 5.5))
      .sort(
        (left, right) =>
          Math.hypot(left.x - camera.focusX, left.y - camera.focusY) -
          Math.hypot(right.x - camera.focusX, right.y - camera.focusY)
      );

    return {
      activeOverlays: getActiveObserverOverlayIds(),
      territories: buildObserverTerritories(visibleWildSlimes),
      comfortZones: buildObserverComfortZones(camera),
      pressureZones: buildObserverPressureZones(visibleWildSlimes),
      migrationTrails: buildObserverMigrationTrails(visibleWildSlimes),
      lineages: buildObserverLineageGroups(visibleWildSlimes),
      visibleWildSlimes,
    };
  }

  function getAudioContextClass() {
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function ensureAmbientAudio() {
    if (state.audio.context || state.audio.error) {
      return state.audio.context;
    }

    const AudioContextClass = getAudioContextClass();
    if (!AudioContextClass) {
      state.audio.available = false;
      state.audio.playback = "simulation";
      return null;
    }

    try {
      const context = new AudioContextClass();
      const masterGain = context.createGain();
      masterGain.gain.value = 0.1;
      masterGain.connect(context.destination);
      state.audio.available = true;
      state.audio.playback = "web-audio";
      state.audio.context = context;
      state.audio.masterGain = masterGain;
      return context;
    } catch (error) {
      state.audio.available = false;
      state.audio.playback = "simulation";
      state.audio.error = String(error);
      return null;
    }
  }

  async function resumeAmbientAudio() {
    if (!state.audio.enabled || state.audio.error) {
      return;
    }

    const context = ensureAmbientAudio();
    if (!context) {
      return;
    }

    try {
      if (context.state === "suspended") {
        await context.resume();
      }
      state.audio.unlocked = context.state === "running";
    } catch (error) {
      state.audio.unlocked = false;
    }
  }

  function isRealtimeAudioFrame() {
    return performance.now() > state.manualStepUntil && document.visibilityState !== "hidden";
  }

  function updateAmbientIceChimes(dt) {
    for (let index = state.audio.echoes.length - 1; index >= 0; index -= 1) {
      const echo = state.audio.echoes[index];
      echo.age += dt;
      echo.rise += dt * 10;
      echo.radius += dt * (echo.kind === "iceglass" ? 14 : 11);
      if (echo.age >= echo.maxAge) {
        state.audio.echoes.splice(index, 1);
      }
    }

    if (!state.world || state.mode !== "playing" || !state.audio.enabled) {
      return;
    }

    if (state.time < state.audio.nextChimeAt) {
      return;
    }

    const source = chooseIceChimeSource();
    state.audio.focus = source
      ? {
          kind: source.kind,
          label: source.label,
          x: round(source.x, 2),
          y: round(source.y, 2),
          strength: round(source.strength, 2),
          distance: round(source.distance, 2),
        }
      : null;

    if (!source) {
      state.audio.nextChimeAt = state.time + 2.8 + hash2(state.audio.chimeCount + 1, state.worldSeed * 0.01, 917) * 2.1;
      return;
    }

    triggerAmbientIceChime(source);
  }

  function chooseIceChimeSource(origin = getObservationOrigin()) {
    const sources = collectIceChimeSources(origin);
    if (!sources.length) {
      return null;
    }

    const totalWeight = sources.reduce((sum, source) => sum + source.weight, 0);
    let roll = hash2(state.audio.chimeCount + 1, state.worldSeed * 0.01 + state.time * 0.17, 907) * totalWeight;

    for (const source of sources) {
      roll -= source.weight;
      if (roll <= 0) {
        return source;
      }
    }

    return sources[0];
  }

  function collectIceChimeSources(origin) {
    const sources = [];

    for (const crystal of state.world.crystals) {
      const x = crystal.x + 0.5;
      const y = crystal.y + 0.5;
      const distance = Math.hypot(x - origin.x, y - origin.y);
      if (distance > 10.4) {
        continue;
      }

      const strength = clamp(0.34 + crystal.attention * 0.4 + crystal.bloom * 0.36 + (1 - distance / 10.4) * 0.24, 0.18, 1.3);
      sources.push({
        kind: "crystal",
        label: "blue crystal",
        x,
        y,
        z: getHeight(Math.floor(x), Math.floor(y)),
        distance,
        strength,
        weight: strength * 1.12,
        intervalBias: ICE_CHIME_INTERVALS.crystal,
      });
    }

    for (const slime of state.world.slimes) {
      if (slime.speciesId !== "iceglass") {
        continue;
      }

      const distance = Math.hypot(slime.x - origin.x, slime.y - origin.y);
      if (distance > 12.2) {
        continue;
      }

      const movementBias = slime.migration ? 0.18 : 0;
      const strength = clamp(0.28 + slime.trailStrength * 0.22 + movementBias + (1 - distance / 12.2) * 0.28, 0.16, 1.25);
      sources.push({
        kind: "iceglass",
        label: slime.lineageName ? `${slime.lineageName} chime lane` : "iceglass glide",
        x: slime.x,
        y: slime.y,
        z: slime.z,
        distance,
        strength,
        weight: strength * 1.18,
        intervalBias: ICE_CHIME_INTERVALS.iceglass,
      });
    }

    const icyWindTile = findWindIceChimeTile(origin);
    if (icyWindTile) {
      const distance = Math.hypot(icyWindTile.x + 0.5 - origin.x, icyWindTile.y + 0.5 - origin.y);
      const windBias = 0.18 + Math.abs(state.wind) * 0.18;
      const strength = clamp(0.24 + icyWindTile.score * 0.38 + windBias, 0.16, 1.05);
      sources.push({
        kind: "wind-ice",
        label: "wind-carved ice",
        x: icyWindTile.x + 0.5,
        y: icyWindTile.y + 0.5,
        z: icyWindTile.height,
        distance,
        strength,
        weight: strength * 0.88,
        intervalBias: ICE_CHIME_INTERVALS["wind-ice"],
      });
    }

    for (const landmark of state.world.landmarks) {
      if (landmark.kind !== "moon-shrine") {
        continue;
      }

      const x = landmark.x + 0.5;
      const y = landmark.y + 0.5;
      const distance = Math.hypot(x - origin.x, y - origin.y);
      if (distance > 9.6) {
        continue;
      }

      const strength = clamp(0.22 + landmark.omen * 0.42 + landmark.pulse * 0.24 + (1 - distance / 9.6) * 0.14, 0.12, 1.1);
      sources.push({
        kind: "shrine",
        label: "moon shrine",
        x,
        y,
        z: getHeight(landmark.x, landmark.y),
        distance,
        strength,
        weight: strength * 0.78,
        intervalBias: ICE_CHIME_INTERVALS.shrine,
      });
    }

    return sources.sort((left, right) => right.weight - left.weight).slice(0, 8);
  }

  function findWindIceChimeTile(origin) {
    let best = null;
    const centerX = Math.floor(origin.x);
    const centerY = Math.floor(origin.y);

    for (let y = centerY - 6; y <= centerY + 6; y += 1) {
      for (let x = centerX - 6; x <= centerX + 6; x += 1) {
        const tile = getTile(x, y);
        if (!tile || tile.type !== "ice") {
          continue;
        }

        const distance = Math.hypot(x + 0.5 - origin.x, y + 0.5 - origin.y);
        if (distance > 8.2) {
          continue;
        }

        const localCrystal = samplePointPresence(state.world.crystals, x + 0.5, y + 0.5, 4.4);
        const score = (1 - distance / 8.2) * 0.52 + localCrystal * 0.28 + Math.abs(state.wind) * 0.12;
        if (!best || score > best.score) {
          best = { x, y, height: tile.height, score };
        }
      }
    }

    return best;
  }

  function triggerAmbientIceChime(source) {
    const pan = clamp((source.x - getObservationOrigin().x) / 10, -0.82, 0.82);
    const noteIndex = Math.floor(hash2(source.x + state.audio.chimeCount, source.y - state.time, 911) * ICE_CHIME_NOTES.length) % ICE_CHIME_NOTES.length;
    const baseNote = ICE_CHIME_NOTES[noteIndex];
    const detune = 0.992 + hash2(source.y, source.x, 913) * 0.024;
    const volume = clamp(0.02 + source.strength * 0.028, 0.02, 0.065);
    const event = {
      at: round(state.time, 2),
      kind: source.kind,
      label: source.label,
      note: Math.round(baseNote),
      strength: round(source.strength, 2),
      x: round(source.x, 2),
      y: round(source.y, 2),
      pan: round(pan, 2),
    };

    state.audio.chimeCount += 1;
    state.audio.lastChimeAt = state.time;
    state.audio.lastSource = event;
    state.audio.recentChimes.push(event);
    while (state.audio.recentChimes.length > 8) {
      state.audio.recentChimes.shift();
    }

    state.audio.echoes.push({
      x: source.x,
      y: source.y,
      z: source.z,
      age: 0,
      maxAge: 1.5 + source.strength * 0.55,
      radius: 3.5,
      rise: 0,
      kind: source.kind,
    });

    if (isRealtimeAudioFrame()) {
      playAmbientIceChime(baseNote * detune, volume, pan, source.kind);
    }

    const intervalBase = source.intervalBias || 3;
    const variability = 0.9 + hash2(state.audio.chimeCount, state.worldSeed * 0.01, 915) * 1.8;
    state.audio.nextChimeAt = state.time + clamp(intervalBase + variability - source.strength * 1.1, 1.2, 5.4);
  }

  function playAmbientIceChime(frequency, volume, pan, kind) {
    const context = ensureAmbientAudio();
    if (!context || context.state !== "running" || !state.audio.masterGain) {
      return;
    }

    const startAt = context.currentTime + 0.01;
    const panner = typeof context.createStereoPanner === "function" ? context.createStereoPanner() : null;
    const destination = panner || state.audio.masterGain;
    if (panner) {
      panner.pan.setValueAtTime(pan, startAt);
      panner.connect(state.audio.masterGain);
    }

    const partials = kind === "iceglass" ? [1, 1.5, 2.02] : kind === "wind-ice" ? [1, 2.02] : [1, 1.33, 2];
    partials.forEach((ratio, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = index === 0 ? "sine" : index === 1 ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency * ratio, startAt + index * 0.015);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(Math.min(2400, frequency * (1.2 + index * 0.55)), startAt);
      filter.Q.value = 4.6 - index * 0.7;

      const peak = volume * (index === 0 ? 1 : 0.42 / ratio);
      const release = 1.25 + index * 0.18 + (kind === "wind-ice" ? 0.2 : 0);
      gain.gain.setValueAtTime(0.0001, startAt + index * 0.015);
      gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.03 + index * 0.02);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.28), startAt + 0.18 + index * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + release);

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      oscillator.start(startAt + index * 0.015);
      oscillator.stop(startAt + release + 0.05);

      state.audio.activeVoices += 1;
      oscillator.onended = () => {
        state.audio.activeVoices = Math.max(0, state.audio.activeVoices - 1);
        oscillator.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    });
  }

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
    state.camera.followTarget = "player";
    state.camera.x = state.player.x;
    state.camera.y = state.player.y;
    state.camera.z = state.player.z;
    state.camera.velocityX = 0;
    state.camera.velocityY = 0;
    applySnowfallProfile(state.settings.snowfall);
    state.stars = createStars(64);
    state.mountainBands = createMountainBands();
    state.fogBanks = createFogBanks();
    state.frostWisps = createFrostWisps(state.world);
    state.tracks = [];
    state.pointer.hover = null;
    state.audio.nextChimeAt = 1.1;
    state.audio.chimeCount = 0;
    state.audio.activeVoices = 0;
    state.audio.lastChimeAt = -100;
    state.audio.lastSource = null;
    state.audio.focus = null;
    state.audio.echoes = [];
    state.audio.recentChimes = [];
    state.slimepedia.selectedId = "blue-basin";
    state.slimepedia.observedSpecies = {
      "blue-basin": true,
      "red-ridge": true,
    };
    state.slimepedia.journalRecords = createEmptySlimepediaJournalRecords();
    state.slimepedia.nextObservationAt = 0;
    discoverVisibleSpecies();
    updateSlimepediaJournal(true);

    updateStatusLine();
    syncHud();
    syncSlimepedia(true);
    exposeHooks();
  }

  function resetLeadSlimeState(actor, profile) {
    applySpeciesIdentity(actor, LEAD_SLIME_SPECIES[actor.id], true);
    actor.goal = "settling";
    actor.goalReason = "waking-up";
    actor.relationshipMode = "paired";
    actor.needs = {
      warmth: profile.startWarmth,
      curiosity: profile.startCuriosity,
      safety: profile.startSafety,
      rest: profile.startRest,
    };
    actor.interest = null;
    actor.recentVisits = [];
    actor.threatMemory = null;
  }

  function respawnPlayer() {
    const spawn = state.spawns.player;
    if (!spawn) {
      return;
    }

    applySpeciesIdentity(state.player, LEAD_SLIME_SPECIES.player, true);
    state.player.active = true;
    state.player.x = spawn.x;
    state.player.y = spawn.y;
    state.player.z = spawn.z;
    state.player.driftX = 0;
    state.player.driftY = 0;
    state.player.facing = spawn.facing;
    state.player.stride = 0;
    state.player.lantern = 0;
    state.player.pauseTimer = 0.85;
    state.player.retargetTimer = 0.25;
    state.player.stuckTimer = 0;
    state.player.mode = "wandering";
    state.player.target = null;
    state.player.intent = "settling";
    state.player.decisionCount = 0;
    state.player.seed = 3;
    state.player.trackDistance = 0.18;
    state.player.footSide = -1;
    resetLeadSlimeState(state.player, LEAD_SLIME_PROFILES.player);
  }

  function respawnWanderer() {
    const spawn = state.spawns.wanderer;
    if (!spawn) {
      return;
    }

    applySpeciesIdentity(state.wanderer, LEAD_SLIME_SPECIES.wanderer, true);
    state.wanderer.active = true;
    state.wanderer.x = spawn.x;
    state.wanderer.y = spawn.y;
    state.wanderer.z = spawn.z;
    state.wanderer.driftX = 0;
    state.wanderer.driftY = 0;
    state.wanderer.facing = spawn.facing;
    state.wanderer.stride = 0;
    state.wanderer.lantern = 0.18;
    state.wanderer.pauseTimer = 0.8;
    state.wanderer.retargetTimer = 0.25;
    state.wanderer.stuckTimer = 0;
    state.wanderer.mode = "wandering";
    state.wanderer.target = null;
    state.wanderer.intent = "settling";
    state.wanderer.decisionCount = 0;
    state.wanderer.seed = 17;
    state.wanderer.trackDistance = 0.2;
    state.wanderer.footSide = 1;
    resetLeadSlimeState(state.wanderer, LEAD_SLIME_PROFILES.wanderer);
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
          speciesId: slime.speciesId,
          rank: slime.rank,
          title: slime.title,
          size: round(slime.size || 1, 2),
          territoryName: slime.territoryName || null,
          territoryKind: slime.territoryKind || null,
          lineageName: slime.lineageName || null,
          groupRole: slime.groupRole || null,
          notableName: slime.notableName || null,
          ageStage: slime.ageStage || null,
          familyRole: slime.familyRole || null,
          isLineageLeader: Boolean(slime.isLineageLeader),
          x: round(slime.x, 2),
          y: round(slime.y, 2),
          distance: round(slime.distance, 2),
          power: round(slime.power || 1, 2),
          intent: slime.intent,
          migration:
            slime.migration || slime.patrolRoute
              ? {
                  route: slime.migration?.routeName || slime.patrolRoute?.routeName || null,
                  nextStop: getWildMigrationWaypoint(slime)?.label || slime.patrolRoute?.waypoints?.[slime.patrolRoute?.index]?.label || null,
                }
              : null,
        }));
      const nearbyNpcs = (state.world.npcs || [])
        .map((npc) => ({
          ...npc,
          distance: Math.hypot(npc.x - observationOrigin.x, npc.y - observationOrigin.y),
        }))
        .filter((npc) => npc.distance <= 10)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 5)
        .map((npc) => ({
          npcId: npc.npcId,
          label: npc.label,
          title: npc.title,
          role: npc.role,
          featured: Boolean(npc.featured),
          anchorKind: npc.anchorKind,
          anchorLabel: npc.anchorLabel,
          x: round(npc.x, 2),
          y: round(npc.y, 2),
          distance: round(npc.distance, 2),
          intent: npc.intent,
        }));
      const nearbySpeciesCounts = getSpeciesCountMap(10, observationOrigin);
      const allSpeciesCounts = getSpeciesCountMap();
      const dominantPressureSource = getDominantPressureSource(observationOrigin);
      const nearbyComfortSources = getNearbyComfortSources(observationOrigin);
      const ecosystem = getEcosystemSummary();
      const observedSpeciesIds = Object.keys(state.slimepedia.observedSpecies || {}).filter((speciesId) => state.slimepedia.observedSpecies[speciesId]);
      const fieldJournal = getSlimepediaJournalDebugSummary();
      const followTarget = getFollowTarget();
      const observerOverlayData = collectObserverOverlayData(getCamera());
      const pixelAmbience = getPixelAmbienceDebug(getCamera());
      const audioDebug = {
        available: state.audio.available,
        enabled: state.audio.enabled,
        unlocked: state.audio.unlocked,
        playback: state.audio.playback,
        contextState: state.audio.context?.state || (state.audio.available ? "idle" : "simulation"),
        nextChimeIn: round(Math.max(0, state.audio.nextChimeAt - state.time), 2),
        activeVoices: state.audio.activeVoices,
        echoes: state.audio.echoes.length,
        focus: state.audio.focus,
        lastSource: state.audio.lastSource,
        recentChimes: state.audio.recentChimes.slice(-4),
        error: state.audio.error,
      };
      const ambient = {
        shrinesAwake: state.world.landmarks.filter((landmark) => landmark.pulse > 0.72 || landmark.omen > 0.46).length,
        lampFlares: state.world.lamps.filter((lamp) => lamp.flare > 0.42).length,
        crystalsAwake: state.world.crystals.filter((crystal) => crystal.attention > 0.16 || crystal.bloom > 0.28).length,
        pixelArt: pixelAmbience,
      };
      const nearbyTrackCount = state.tracks.filter((track) => Math.hypot(track.x - observationOrigin.x, track.y - observationOrigin.y) <= 6.5).length;
      const playerTile = getTile(Math.floor(state.player.x), Math.floor(state.player.y));
      const wandererTile = getTile(Math.floor(state.wanderer.x), Math.floor(state.wanderer.y));
      const hover = state.pointer.hover
        ? {
            label: state.pointer.hover.label,
            x: state.pointer.hover.x ?? null,
            y: state.pointer.hover.y ?? null,
          }
        : null;
      const slimepediaEntries = getSlimepediaEntries();

      return JSON.stringify({
        mode: state.mode,
        menu: {
          open: state.mode === "menu",
          context: state.menu.context,
          view: state.menu.view,
          notice: state.menu.notice || null,
        },
        settings: {
          audioEnabled: state.audio.enabled,
          snowfall: getSnowfallProfile().id,
          fullscreen: Boolean(document.fullscreenElement),
        },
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
          species: getSpeciesConfig(state.player.speciesId).title,
          speciesId: state.player.speciesId,
          visualScale: round(SLIME_VISUAL_SCALE, 2),
          x: round(state.player.x, 2),
          y: round(state.player.y, 2),
          z: round(state.player.z, 2),
          surface: playerTile ? playerTile.label : "void",
          sliding: state.player.active ? isActorSliding(state.player) : false,
          facing: facingLabel(state.player.facing),
          mode: state.player.mode,
          intent: state.player.intent,
          goal: state.player.goal,
          goalReason: state.player.goalReason,
          relationship: state.player.relationshipMode,
          needs: {
            warmth: round(state.player.needs.warmth, 2),
            curiosity: round(state.player.needs.curiosity, 2),
            safety: round(state.player.needs.safety, 2),
            rest: round(state.player.needs.rest, 2),
          },
          interest: state.player.interest
            ? {
                kind: state.player.interest.kind,
                x: state.player.interest.x,
                y: state.player.interest.y,
                timer: round(state.player.interest.timer, 2),
              }
            : null,
          memory: {
            recentVisits: state.player.recentVisits.slice(0, 3).map((visit) => ({
              kind: visit.kind,
              x: visit.x,
              y: visit.y,
              timer: round(visit.timer, 2),
            })),
            threat: state.player.threatMemory
              ? {
                  x: round(state.player.threatMemory.x, 2),
                  y: round(state.player.threatMemory.y, 2),
                  timer: round(state.player.threatMemory.timer, 2),
                  pressure: round(state.player.threatMemory.pressure, 2),
                  source: state.player.threatMemory.source,
                }
              : null,
          },
        },
        wanderer: {
          active: state.wanderer.active,
          species: getSpeciesConfig(state.wanderer.speciesId).title,
          speciesId: state.wanderer.speciesId,
          visualScale: round(SLIME_VISUAL_SCALE, 2),
          x: round(state.wanderer.x, 2),
          y: round(state.wanderer.y, 2),
          z: round(state.wanderer.z, 2),
          surface: wandererTile ? wandererTile.label : "void",
          sliding: state.wanderer.active ? isActorSliding(state.wanderer) : false,
          facing: facingLabel(state.wanderer.facing),
          mode: state.wanderer.mode,
          intent: state.wanderer.intent,
          goal: state.wanderer.goal,
          goalReason: state.wanderer.goalReason,
          relationship: state.wanderer.relationshipMode,
          needs: {
            warmth: round(state.wanderer.needs.warmth, 2),
            curiosity: round(state.wanderer.needs.curiosity, 2),
            safety: round(state.wanderer.needs.safety, 2),
            rest: round(state.wanderer.needs.rest, 2),
          },
          interest: state.wanderer.interest
            ? {
                kind: state.wanderer.interest.kind,
                x: state.wanderer.interest.x,
                y: state.wanderer.interest.y,
                timer: round(state.wanderer.interest.timer, 2),
              }
            : null,
          memory: {
            recentVisits: state.wanderer.recentVisits.slice(0, 3).map((visit) => ({
              kind: visit.kind,
              x: visit.x,
              y: visit.y,
              timer: round(visit.timer, 2),
            })),
            threat: state.wanderer.threatMemory
              ? {
                  x: round(state.wanderer.threatMemory.x, 2),
                  y: round(state.wanderer.threatMemory.y, 2),
                  timer: round(state.wanderer.threatMemory.timer, 2),
                  pressure: round(state.wanderer.threatMemory.pressure, 2),
                  source: state.wanderer.threatMemory.source,
                }
              : null,
          },
        },
        characters: {
          active: Number(state.player.active) + Number(state.wanderer.active),
        },
        world: {
          seed: state.worldSeed,
          biomes: state.world.biomeCounts,
          smallMountains: state.world.smallMountains.length,
          frozenLakes: state.world.smallFrozenLakes.length,
          tallTrees: state.world.tallTrees,
          icyRivers: state.world.icyRivers.length,
          icyTiles: state.world.icyTiles,
          rocks: state.world.rocks.length,
          lamps: state.world.lamps.length,
          slimes: state.world.slimes.length,
          npcs: state.world.npcs.length,
          slimeVisualScale: round(SLIME_VISUAL_SCALE, 2),
          npcRoster: state.world.npcs.map((npc) => ({
            npcId: npc.npcId,
            title: npc.title,
            featured: Boolean(npc.featured),
            role: npc.role,
          })),
        },
        ambient,
        tracks: {
          count: state.tracks.length,
          nearby: nearbyTrackCount,
          humanoid: state.tracks.filter((track) => track.kind === "humanoid-footprint").length,
          avatarSlime: state.tracks.filter((track) => track.kind === "avatar-slime").length,
          wildSlime: state.tracks.filter((track) => track.kind === "wild-slime").length,
          slime: state.tracks.filter((track) => track.kind === "avatar-slime" || track.kind === "wild-slime").length,
        },
        biome: tile ? tile.label : "void",
        hover,
        observer: {
          overlays: { ...state.observer.overlays },
          active: observerOverlayData.activeOverlays,
          visible: {
            territories: observerOverlayData.territories.slice(0, 6).map((territory) => ({
              name: territory.name,
              speciesId: territory.speciesId,
              centerX: round(territory.centerX, 2),
              centerY: round(territory.centerY, 2),
              radius: round(territory.radius, 2),
              members: territory.members,
              dominantLineage: territory.dominantLineageName,
            })),
            comfortZones: observerOverlayData.comfortZones.slice(0, 6).map((zone) => ({
              type: zone.type,
              label: zone.label,
              strength: zone.strength,
              radius: round(zone.radius, 2),
            })),
            pressureZones: observerOverlayData.pressureZones.slice(0, 6).map((zone) => ({
              type: zone.type,
              label: zone.label,
              strength: zone.strength,
              radius: round(zone.radius, 2),
            })),
            migrationTrails: observerOverlayData.migrationTrails.slice(0, 6).map((trail) => ({
              routeName: trail.routeName,
              type: trail.type,
              speciesId: trail.speciesId,
              leader: trail.leaderLabel,
              waypoints: trail.waypoints.length,
            })),
            lineages: observerOverlayData.lineages.slice(0, 6).map((lineage) => ({
              name: lineage.name,
              speciesId: lineage.speciesId,
              members: lineage.members,
              younglings: lineage.younglings,
              leader: lineage.leaderLabel,
              color: lineage.color,
            })),
          },
        },
        audio: audioDebug,
        nearby,
        npcs: nearbyNpcs,
        slimes: nearbySlimes,
        ecosystem,
        nearbySpeciesCounts,
        observedSpeciesIds,
        dominantPressureSource,
        nearbyComfortSources,
        snow: {
          flakes: state.snowflakes.length,
          profile: getSnowfallProfile().id,
          wind: round(state.wind, 2),
          intensity: round(0.62 + Math.abs(state.wind) * 0.05, 2),
        },
        fog: {
          banks: state.fogBanks.length,
          veil: round(0.22 + Math.sin(state.time * 0.12) * 0.04, 2),
        },
        crystals: state.world.crystals.length,
        slimepedia: {
          open: state.slimepedia.open,
          selected: state.slimepedia.selectedId,
          entries: slimepediaEntries.map((entry) => entry.id),
          unlocked: slimepediaEntries.filter((entry) => !entry.locked).map((entry) => entry.id),
          observedSpeciesIds,
          speciesCounts: allSpeciesCounts,
          journal: fieldJournal,
        },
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
    settingsButton.addEventListener("click", showSettingsMenu);
    exitButton.addEventListener("click", handleMenuExit);
    audioSettingButton.addEventListener("click", () => {
      void setAudioEnabled(!state.audio.enabled);
    });
    snowfallSettingButton.addEventListener("click", cycleSnowfallProfile);
    fullscreenSettingButton.addEventListener("click", () => {
      void toggleFullscreen();
    });
    settingsBackButton.addEventListener("click", returnFromSettings);
    cameraToggleButton.addEventListener("click", toggleCameraMode);
    slimepediaButton.addEventListener("click", () => toggleSlimepedia());
    despawnButton.addEventListener("click", despawnAllCharacters);
    respawnButton.addEventListener("click", respawnAllCharacters);
    for (const button of overlayToggleButtons) {
      button.addEventListener("click", () => toggleObserverOverlay(button.dataset.overlayToggle));
    }
    slimepediaCloseButton.addEventListener("click", closeSlimepedia);
    slimepediaList.addEventListener("click", handleSlimepediaListClick);
    canvas.addEventListener("pointerdown", beginCameraDrag);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", endCameraDrag);
    canvas.addEventListener("pointercancel", endCameraDrag);
    canvas.addEventListener("pointerleave", handlePointerLeave);

    window.addEventListener("keydown", (event) => {
      const { code } = event;
      state.keys[code] = true;

      if (state.mode === "playing") {
        void resumeAmbientAudio();
      }

      if (code === "KeyB" && state.mode === "playing") {
        event.preventDefault();
        toggleSlimepedia();
        return;
      }

      if (state.mode === "playing" && code === "KeyO") {
        event.preventDefault();
        toggleAllObserverOverlays();
        return;
      }

      if (state.mode === "playing" && OBSERVER_OVERLAY_KEYBINDINGS[code]) {
        event.preventDefault();
        toggleObserverOverlay(OBSERVER_OVERLAY_KEYBINDINGS[code]);
        return;
      }

      if (state.slimepedia.open && code === "Escape") {
        event.preventDefault();
        closeSlimepedia();
        return;
      }

      if (state.slimepedia.open) {
        return;
      }

      if (code === "Escape") {
        event.preventDefault();
        if (state.mode === "playing") {
          openMenu("pause");
          return;
        }
        if (state.menu.view === "settings") {
          returnFromSettings();
          return;
        }
        if (state.menu.context === "pause") {
          resumeGame();
        }
        return;
      }

      if (code === "KeyF") {
        event.preventDefault();
        void toggleFullscreen();
        if (state.mode === "menu") {
          return;
        }
      }

      if (state.mode === "menu") {
        return;
      }

      if (code === "Tab" && state.mode === "playing") {
        event.preventDefault();
        toggleCameraMode();
      }

      if (code === "Space" && state.mode === "playing") {
        event.preventDefault();
        recenterCamera();
      }

    });

    window.addEventListener("keyup", (event) => {
      state.keys[event.code] = false;
    });

    document.addEventListener("fullscreenchange", () => {
      syncMenu(true);
      updateStatusLine();
      syncHud();
      render();
    });
    window.addEventListener("resize", render);
    window.addEventListener("blur", () => {
      stopCameraDrag();
      clearHoverState();
      syncHoverTooltip();
    });

    // Touch joystick — free camera on mobile
    const joystickEl = document.getElementById("touch-joystick");
    const joystickRing = joystickEl?.querySelector(".touch-joystick-ring");
    const joystickThumb = document.getElementById("touch-joystick-thumb");
    const JOYSTICK_RADIUS = 36; // half the ring size in px

    function updateJoystickThumb(nx, ny) {
      const x = nx * JOYSTICK_RADIUS + JOYSTICK_RADIUS;
      const y = ny * JOYSTICK_RADIUS + JOYSTICK_RADIUS;
      if (joystickThumb) {
        joystickThumb.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 50%))`;
      }
    }

    if (joystickRing) {
      joystickRing.addEventListener("touchstart", (e) => {
        e.preventDefault();
        state.joystick.active = true;
        updateJoystickThumb(0, 0);
      }, { passive: false });

      joystickRing.addEventListener("touchmove", (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = joystickRing.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const rawX = touch.clientX - cx;
        const rawY = touch.clientY - cy;
        const dist = Math.hypot(rawX, rawY);
        const capped = Math.min(dist, JOYSTICK_RADIUS);
        const angle = Math.atan2(rawY, rawX);
        const nx = Math.cos(angle) * (capped / JOYSTICK_RADIUS);
        const ny = Math.sin(angle) * (capped / JOYSTICK_RADIUS);
        state.joystick.dx = nx;
        state.joystick.dy = ny;
        updateJoystickThumb(nx, ny);
      }, { passive: false });

      joystickRing.addEventListener("touchend", () => {
        state.joystick.active = false;
        state.joystick.dx = 0;
        state.joystick.dy = 0;
        updateJoystickThumb(0, 0);
      });

      joystickRing.addEventListener("touchcancel", () => {
        state.joystick.active = false;
        state.joystick.dx = 0;
        state.joystick.dy = 0;
        updateJoystickThumb(0, 0);
      });
    }

    // Prevent body scroll on mobile when touching canvas
    document.body.addEventListener("touchmove", (e) => {
      if (e.target === canvas) e.preventDefault();
    }, { passive: false });
  }

  function startGame() {
    state.menu.context = "pause";
    state.menu.view = "main";
    state.menu.notice = "";
    state.mode = "playing";
    menu.classList.add("hidden");
    menu.setAttribute("aria-hidden", "true");
    canvas.focus();
    void resumeAmbientAudio();
    updateStatusLine();
    syncMenu(true);
    syncHud();
  }

  function resumeGame() {
    state.menu.context = "pause";
    state.menu.view = "main";
    state.menu.notice = "";
    state.mode = "playing";
    menu.classList.add("hidden");
    menu.setAttribute("aria-hidden", "true");
    canvas.focus();
    void resumeAmbientAudio();
    updateStatusLine();
    syncMenu(true);
    syncHud();
  }

  function openMenu(context = state.mode === "playing" ? "pause" : state.menu.context, view = "main") {
    state.mode = "menu";
    state.menu.context = context;
    state.menu.view = view;
    state.menu.notice = "";
    menu.classList.remove("hidden");
    menu.setAttribute("aria-hidden", "false");
    stopCameraDrag();
    clearHoverState();
    syncHoverTooltip();
    syncMenu(true);
    updateStatusLine();
    syncHud();

    if (view === "settings") {
      settingsBackButton.focus();
    } else {
      startButton.focus();
    }
  }

  function showSettingsMenu() {
    openMenu(state.mode === "playing" ? "pause" : state.menu.context, "settings");
  }

  function returnFromSettings() {
    openMenu(state.menu.context, "main");
  }

  function enterTitleMenu() {
    if (hasActiveCharacters()) {
      state.camera.mode = "follow";
      state.camera.followTarget = getAvailableFollowTargets()[0] || state.camera.followTarget;
      recenterCamera();
    }
    openMenu("title", "main");
  }

  function handleMenuExit() {
    if (state.menu.context === "pause") {
      enterTitleMenu();
      return;
    }

    window.close();
    state.menu.notice = "browser tabs usually cannot close themselves here. close the tab to exit.";
    syncMenu(true);
    updateStatusLine();
    syncHud();
  }

  function syncMenu(force = false) {
    if (!menu || !menuMain || !settingsPanel) {
      return;
    }

    const signature = JSON.stringify({
      open: state.mode === "menu",
      context: state.menu.context,
      view: state.menu.view,
      notice: state.menu.notice,
      audioEnabled: state.audio.enabled,
      snowfall: getSnowfallProfile().id,
      fullscreen: Boolean(document.fullscreenElement),
    });

    if (!force && signature === state.menu.lastSignature) {
      return;
    }

    state.menu.lastSignature = signature;

    const context = getMenuContextConfig();
    const settingsOpen = state.menu.view === "settings";

    menu.classList.toggle("hidden", state.mode !== "menu");
    menu.setAttribute("aria-hidden", String(state.mode !== "menu"));
    menu.dataset.context = state.menu.context;
    menu.dataset.view = state.menu.view;
    menuMain.hidden = settingsOpen;
    settingsPanel.hidden = !settingsOpen;

    menuContextLabel.textContent = context.eyebrow;
    menuCopy.textContent = context.copy;
    startButton.textContent = context.primaryLabel;
    exitButton.textContent = context.exitLabel;
    menuFootnote.textContent = state.menu.notice || context.footnote;
    audioSettingButton.textContent = state.audio.enabled ? "on" : "off";
    snowfallSettingButton.textContent = getSnowfallProfile().label;
    fullscreenSettingButton.textContent = document.fullscreenElement ? "leave" : "enter";
    settingsBackButton.textContent = context.backLabel;
  }

  function applySnowfallProfile(profileId) {
    const profile = getSnowfallProfile(profileId);
    state.settings.snowfall = profile.id;
    state.snowflakes = createSnowflakes(profile.count);
  }

  function cycleSnowfallProfile() {
    applySnowfallProfile(getNextSnowfallProfile().id);
    syncMenu(true);
    updateStatusLine();
    syncHud();
  }

  async function setAudioEnabled(enabled) {
    state.audio.enabled = enabled;

    if (!enabled) {
      state.audio.focus = null;
      state.audio.unlocked = false;
      if (state.audio.context && state.audio.context.state === "running") {
        try {
          await state.audio.context.suspend();
        } catch (error) {
          state.audio.error = String(error);
        }
      }
    } else {
      state.audio.error = null;
      if (state.audio.masterGain) {
        state.audio.masterGain.gain.value = 0.1;
      }
      await resumeAmbientAudio();
    }

    syncMenu(true);
    updateStatusLine();
    syncHud();
  }

  function toggleSlimepedia(forceOpen) {
    const nextOpen = typeof forceOpen === "boolean" ? forceOpen : !state.slimepedia.open;

    if (nextOpen === state.slimepedia.open) {
      return;
    }

    state.slimepedia.open = nextOpen;
    state.slimepedia.nextRefreshAt = state.time + 0.28;
    stopCameraDrag();
    clearHoverState();
    syncHoverTooltip();
    syncSlimepedia(true);
    updateStatusLine();
    syncHud();

    if (nextOpen) {
      slimepediaCloseButton.focus();
    } else if (state.mode === "playing") {
      canvas.focus();
    }
  }

  function closeSlimepedia() {
    toggleSlimepedia(false);
  }

  function toggleObserverOverlay(overlayId) {
    if (!OBSERVER_OVERLAY_ORDER.includes(overlayId)) {
      return;
    }

    state.observer.overlays[overlayId] = !state.observer.overlays[overlayId];
    updateStatusLine();
    syncHud();
  }

  function toggleAllObserverOverlays() {
    const shouldEnable = OBSERVER_OVERLAY_ORDER.some((overlayId) => !state.observer.overlays[overlayId]);
    for (const overlayId of OBSERVER_OVERLAY_ORDER) {
      state.observer.overlays[overlayId] = shouldEnable;
    }
    updateStatusLine();
    syncHud();
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen();
    } catch (error) {
      state.menu.notice = "fullscreen is unavailable right now.";
      syncMenu(true);
      updateStatusLine();
      syncHud();
    }
  }

  function toggleCameraMode() {
    const availableTargets = getAvailableFollowTargets();

    if (!availableTargets.length) {
      state.camera.mode = "free";
      updateStatusLine();
      syncHud();
      return;
    }

    if (state.camera.mode === "free") {
      stopCameraDrag();
      state.camera.mode = "follow";
      state.camera.followTarget = availableTargets[0];
      snapCameraToTarget(getFollowTarget());
    } else {
      const currentIndex = availableTargets.indexOf(state.camera.followTarget);

      if (currentIndex >= 0 && currentIndex < availableTargets.length - 1) {
        state.camera.followTarget = availableTargets[currentIndex + 1];
        snapCameraToTarget(getFollowTarget());
      } else {
        stopCameraDrag();
        state.camera.mode = "free";
        state.camera.velocityX = 0;
        state.camera.velocityY = 0;
      }
    }

    updateStatusLine();
    syncHud();
  }

  function recenterCamera() {
    if (state.camera.mode === "follow") {
      snapCameraToTarget(getFollowTarget());
    } else {
      const leadTarget = getCameraTargetById(getAvailableFollowTargets()[0]);
      snapCameraToTarget(leadTarget);
    }

    updateStatusLine();
    syncHud();
  }

  function despawnAllCharacters() {
    stopCameraDrag();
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
    state.camera.followTarget = "player";
    state.camera.velocityX = 0;
    state.camera.velocityY = 0;
    updateStatusLine();
    syncHud();
  }

  function respawnAllCharacters() {
    respawnPlayer();
    respawnWanderer();
    state.camera.followTarget = "player";

    if (state.camera.mode === "follow") {
      snapCameraToTarget(getFollowTarget());
    }

    updateStatusLine();
    syncHud();
  }

  function hasActiveCharacters() {
    return state.player.active || state.wanderer.active;
  }

  function getAvailableFollowTargets() {
    const targets = [];

    if (state.player.active) {
      targets.push("player");
    }
    if (state.wanderer.active) {
      targets.push("wanderer");
    }

    return targets;
  }

  function getCameraTargetById(targetId) {
    if (targetId === "wanderer") {
      return state.wanderer.active ? state.wanderer : null;
    }
    if (targetId === "player") {
      return state.player.active ? state.player : null;
    }
    return null;
  }

  function snapCameraToTarget(target) {
    if (!target) {
      return;
    }

    state.camera.x = target.x;
    state.camera.y = target.y;
    state.camera.z = target.z;
    state.camera.velocityX = 0;
    state.camera.velocityY = 0;
  }

  function getFollowTarget() {
    if (state.camera.mode !== "follow") {
      return null;
    }

    const target = getCameraTargetById(state.camera.followTarget);
    if (target) {
      return target;
    }

    const fallbackTargetId = getAvailableFollowTargets()[0];
    if (fallbackTargetId) {
      state.camera.followTarget = fallbackTargetId;
      return getCameraTargetById(fallbackTargetId);
    }

    return null;
  }

  function getObservationOrigin() {
    if (state.camera.mode === "free") {
      return state.camera;
    }

    return getFollowTarget() || state.camera;
  }

  function handleSlimepediaListClick(event) {
    const button = event.target.closest("[data-entry-id]");
    if (!button) {
      return;
    }

    selectSlimepediaEntry(button.dataset.entryId || "player");
  }

  function selectSlimepediaEntry(entryId) {
    state.slimepedia.selectedId = entryId;
    state.slimepedia.nextRefreshAt = state.time + 0.28;
    syncSlimepedia(true);
  }

  function getSpeciesSpecimens(speciesId) {
    const specimens = [];

    if (state.player.active && state.player.speciesId === speciesId) {
      specimens.push(state.player);
    }
    if (state.wanderer.active && state.wanderer.speciesId === speciesId) {
      specimens.push(state.wanderer);
    }

    if (state.world?.slimes?.length) {
      specimens.push(...state.world.slimes.filter((slime) => slime.speciesId === speciesId));
    }

    return specimens;
  }

  function getSpeciesPopulation(speciesId) {
    const specimens = getSpeciesSpecimens(speciesId);
    return {
      total: specimens.length,
      lead: specimens.filter((slime) => slime.isLead).length,
      wild: specimens.filter((slime) => !slime.isLead).length,
    };
  }

  function getSpeciesIdentitySummary(specimens) {
    const lineages = [...new Set(specimens.map((slime) => slime.lineageName).filter(Boolean))];
    const territories = [...new Set(specimens.map((slime) => slime.territoryName).filter(Boolean))];
    const notableNames = [...new Set(specimens.map((slime) => slime.notableName).filter(Boolean))];
    const migrationRoutes = [...new Set(specimens.map((slime) => slime.migration?.routeName).filter(Boolean))];
    const patrolRoutes = [...new Set(specimens.map((slime) => slime.patrolRoute?.routeName).filter(Boolean))];
    const younglings = specimens.filter((slime) => slime.ageStage === "youngling").length;
    const elders = specimens.filter((slime) => slime.ageStage === "elder").length;
    const socialIntents = [...new Set(specimens.map((slime) => slime.intent).filter(Boolean))].filter((intent) =>
      [
        "leading-migration",
        "following-elder",
        "shadowing-elder",
        "guarding-young",
        "huddling-with-kin",
        "splitting-range",
        "regrouping-lineage",
      ].includes(intent)
    );

    return {
      lineages,
      territories,
      notableNames,
      migrationRoutes,
      patrolRoutes,
      migratingCount: specimens.filter((slime) => Boolean(slime.migration)).length,
      younglings,
      elders,
      socialIntents,
    };
  }

  function formatShortIdentityList(values, fallback) {
    if (!values.length) {
      return fallback;
    }
    if (values.length === 1) {
      return values[0];
    }
    return `${values[0]} +${values.length - 1}`;
  }

  function getSpeciesEntryTrace(speciesId, specimens) {
    const lead = specimens.find((slime) => slime.isLead);
    if (lead) {
      return describeLeadGoalForStatus(lead);
    }

    const dominant =
      specimens.find(
        (slime) =>
          slime.intent.includes("dominating") ||
          slime.intent.includes("warning") ||
          slime.intent.includes("steadying") ||
          slime.intent.includes("skating") ||
          slime.intent.includes("leading") ||
          slime.intent.includes("following") ||
          slime.intent.includes("guarding") ||
          slime.intent.includes("huddling")
      ) ||
      specimens.find((slime) => slime.warningPulse > 0.18) ||
      specimens[0] ||
      null;
    return dominant ? dominant.intent.replace(/-/g, " ") : "unseen this watch";
  }

  function getSpeciesEntryNote(species, specimens, population, identity) {
    const lead = specimens.find((slime) => slime.isLead) || null;
    const dominant = specimens.find((slime) => !slime.isLead) || lead;

    if (!dominant) {
      return `Current field note: no ${species.title} has come within view during this watch yet.`;
    }

    if (lead) {
      const territoryNote = formatShortIdentityList(identity.territories, "the wider basin");
      return `Current field note: the lead ${species.title} is ${describeLeadGoalForStatus(lead)} while ${population.wild} wild specimen${population.wild === 1 ? "" : "s"} keep ${territoryNote} active.`;
    }

    if (species.id === "lantern") {
      return `Current field note: ${formatShortIdentityList(identity.notableNames, dominant.lineageName || "a hearth keeper")} is ${dominant.intent.replace(/-/g, " ")}, holding ${formatShortIdentityList(identity.territories, "a shelter pocket")} while ${identity.younglings} young hearth slime${identity.younglings === 1 ? "" : "s"} stay tucked inside the family glow.`;
    }

    if (species.id === "iceglass") {
      return `Current field note: ${formatShortIdentityList(identity.notableNames, dominant.lineageName || "an iceglass lineage")} is ${dominant.intent.replace(/-/g, " ")}, working ${formatShortIdentityList(identity.migrationRoutes, "a migration lane")} while younger skaters trail the elder route.`;
    }

    if (species.id === "apex-snow") {
      return `Current field note: ${formatShortIdentityList(identity.notableNames, dominant.lineageName || "an apex patrol")} is ${dominant.intent.replace(/-/g, " ")}, and the basin is reorganizing around ${formatShortIdentityList(identity.patrolRoutes, "its perimeter route")}.`;
    }

    return `Current field note: nearby ${species.title} specimens from ${formatShortIdentityList(identity.lineages, "one lineage")} are ${dominant.intent.replace(/-/g, " ")} across ${formatShortIdentityList(identity.territories, "their range")}, with ${identity.younglings} youngling${identity.younglings === 1 ? "" : "s"} and ${identity.elders} elder${identity.elders === 1 ? "" : "s"} keeping the family rhythm.`;
  }

  function getSlimepediaEntries() {
    return SLIME_SPECIES_ORDER.map((speciesId) => {
      const species = getSpeciesConfig(speciesId);
      const observed = Boolean(state.slimepedia.observedSpecies?.[speciesId]);
      const specimens = getSpeciesSpecimens(speciesId);
      const population = getSpeciesPopulation(speciesId);
      const identity = getSpeciesIdentitySummary(specimens);
      const journal = getSlimepediaJournalSummary(speciesId);
      const strongestPower = specimens.length ? Math.max(...specimens.map((slime) => slime.power || species.basePower)) : species.basePower;
      const longestSightRange = specimens.length ? Math.max(...specimens.map((slime) => slime.sightRange || species.sightRange)) : species.sightRange;
      const comfortSignal = specimens.length
        ? Math.max(...specimens.map((slime) => slime.comfortPulse || slime.comfortValue || species.comfortValue))
        : species.comfortValue;
      const socialSignal = specimens.length
        ? clamp(sampleSpeciesPresence(speciesId, getObservationOrigin().x, getObservationOrigin().y, species.socialRadius + 2), 0, 1)
        : 0;

      if (!observed) {
        return {
          id: species.id,
          accent: `${species.accent} slimepedia-sigil--locked`,
          name: species.name,
          tag: "undiscovered field strain",
          locked: true,
          trace: "unseen",
          meta: ["status · locked", "first sighting required"],
          description: "This species has not been observed during the current watch yet.",
          note: "Current field note: only a silhouette and field heading are available until the basin watcher sees a live specimen.",
          traits: ["Silhouette logged.", "Behavioral details pending.", "Habitat notes pending."],
          journal,
          stats: [
            { label: "Readings", value: 0.08, fillClass: "" },
            { label: "Detail", value: 0.06, fillClass: "" },
            { label: "Range", value: 0.04, fillClass: "" },
            { label: "Confidence", value: 0.03, fillClass: "" },
          ],
        };
      }

      return {
        id: species.id,
        accent: species.accent,
        name: species.name,
        tag: species.tag,
        locked: false,
        trace: getSpeciesEntryTrace(speciesId, specimens),
        meta: [
          `habitat · ${species.habitat}`,
          `temperament · ${species.temperament}`,
          `observed · ${population.total} in basin`,
          `lineages · ${identity.lineages.length || 0} active`,
          `ranges · ${formatShortIdentityList(identity.territories, "not yet traced")}`,
          `families · ${identity.elders} elders / ${identity.younglings} younglings`,
          `journal · ${journal.progressLabel}`,
        ],
        description: species.description,
        note: getSpeciesEntryNote(species, specimens, population, identity),
        traits: [...species.traits, species.relations],
        journal,
        stats: [
          { label: "Threat", value: clamp(species.threatValue / 1.6, 0, 1), fillClass: species.id === "apex-snow" ? "slimepedia-stat-fill--apex" : "" },
          { label: "Comfort", value: clamp(Math.max(species.comfortValue, comfortSignal) / 1.05, 0, 1), fillClass: species.id === "lantern" ? "slimepedia-stat-fill--lantern" : "" },
          { label: "Mobility", value: clamp(species.baseSpeed / 1.35, 0, 1), fillClass: species.id === "iceglass" ? "slimepedia-stat-fill--iceglass" : "" },
          { label: "Numbers", value: clamp(population.total / (species.id === "apex-snow" ? 4 : 6), 0, 1), fillClass: socialSignal > 0.4 ? "slimepedia-stat-fill--social" : "" },
          { label: "Reach", value: clamp(longestSightRange / 14, 0, 1), fillClass: "" },
          { label: "Power", value: clamp(strongestPower / 1.7, 0, 1), fillClass: species.id === "apex-snow" ? "slimepedia-stat-fill--apex" : "" },
        ],
      };
    });
  }

  function syncSlimepedia(force = false) {
    if (!slimepedia || !slimepediaList || !slimepediaDetail || !slimepediaButton) {
      return;
    }

    const entries = getSlimepediaEntries();
    if (!entries.some((entry) => entry.id === state.slimepedia.selectedId)) {
      state.slimepedia.selectedId = entries[0]?.id || "player";
    }

    const selectedEntry = entries.find((entry) => entry.id === state.slimepedia.selectedId) || entries[0];
    const signature = JSON.stringify({
      open: state.slimepedia.open,
      selected: state.slimepedia.selectedId,
      entries: entries.map((entry) => ({
        id: entry.id,
        locked: entry.locked,
        trace: entry.trace,
        note: entry.note,
        meta: entry.meta,
        journal: entry.journal.rows.map((row) => row.value),
        stats: entry.stats.map((stat) => round(stat.value, 3)),
      })),
    });

    if (!force && signature === state.slimepedia.lastSignature) {
      return;
    }

    state.slimepedia.lastSignature = signature;
    const slimepediaOpen = state.slimepedia.open;
    slimepedia.classList.toggle("visible", slimepediaOpen);
    slimepedia.setAttribute("aria-hidden", String(!slimepediaOpen));
    slimepedia.style.opacity = slimepediaOpen ? "1" : "0";
    slimepedia.style.visibility = slimepediaOpen ? "visible" : "hidden";
    slimepedia.style.pointerEvents = slimepediaOpen ? "auto" : "none";
    slimepediaButton.classList.toggle("is-active", slimepediaOpen);

    slimepediaList.innerHTML = entries
      .map(
        (entry) => `
          <button
            type="button"
            class="slimepedia-entry-btn ${entry.id === state.slimepedia.selectedId ? "is-active" : ""} ${entry.locked ? "is-locked" : ""}"
            data-entry-id="${entry.id}"
          >
            <span class="slimepedia-sigil slimepedia-sigil--${entry.accent}"></span>
            <span>
              <p class="slimepedia-entry-name">${entry.name}</p>
              <p class="slimepedia-entry-tag">${entry.tag}</p>
            </span>
            <span class="slimepedia-entry-trace">${entry.trace}</span>
          </button>
        `
      )
      .join("");

    if (!selectedEntry) {
      slimepediaDetail.innerHTML = "";
      return;
    }

    slimepediaDetail.innerHTML = `
      <div>
        <p class="slimepedia-eyebrow">mountain record</p>
        <h3 class="slimepedia-title">${selectedEntry.name}</h3>
        <p class="slimepedia-subtitle">${selectedEntry.tag}</p>
      </div>
      <div class="slimepedia-meta">
        ${selectedEntry.meta.map((item) => `<span class="slimepedia-chip">${item}</span>`).join("")}
      </div>
      <p class="slimepedia-body">${selectedEntry.description}</p>
      <div class="slimepedia-note">${selectedEntry.note}</div>
      <div>
        <p class="slimepedia-section-title">Watch Journal</p>
        <div class="slimepedia-journal-grid">
          ${selectedEntry.journal.rows
            .map(
              (row) => `
                <div class="slimepedia-journal-row">
                  <span class="slimepedia-journal-label">${row.label}</span>
                  <span class="slimepedia-journal-value">${row.value}</span>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
      <div>
        <p class="slimepedia-section-title">Trait Notes</p>
        <ul class="slimepedia-traits">
          ${selectedEntry.traits.map((trait) => `<li>${trait}</li>`).join("")}
        </ul>
      </div>
      <div>
        <p class="slimepedia-section-title">Readings</p>
        <div class="slimepedia-stats">
          ${selectedEntry.stats
            .map(
              (stat) => `
                <div class="slimepedia-stat">
                  <div class="slimepedia-stat-labels">
                    <span>${stat.label}</span>
                    <span>${Math.round(stat.value * 100)}%</span>
                  </div>
                  <div class="slimepedia-stat-meter">
                    <div class="slimepedia-stat-fill ${stat.fillClass || ""}" style="width: ${Math.round(stat.value * 100)}%"></div>
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function syncHud() {
    const freeCamera = state.camera.mode === "free";
    const followTarget = getFollowTarget();
    const availableTargets = getAvailableFollowTargets();
    const activeOverlays = getActiveObserverOverlayIds();
    const overlaySummary =
      activeOverlays.length > 0
        ? activeOverlays.length <= 2
          ? `${activeOverlays.map((overlayId) => OBSERVER_OVERLAY_LABELS[overlayId]).join(" + ")} live`
          : `${activeOverlays.length} overlay${activeOverlays.length === 1 ? "" : "s"} live`
        : "observer overlays muted";
    let nextCameraLabel = "Free Camera";

    if (hud) {
      hud.classList.toggle("hidden", state.mode === "menu");
    }

    if (availableTargets.length) {
      if (freeCamera) {
        nextCameraLabel = availableTargets[0] === "player" ? "Follow Blue" : "Follow Red";
      } else {
        const currentIndex = availableTargets.indexOf(state.camera.followTarget);
        if (currentIndex >= 0 && currentIndex < availableTargets.length - 1) {
          nextCameraLabel = availableTargets[currentIndex + 1] === "player" ? "Follow Blue" : "Follow Red";
        }
      }
    }

    cameraToggleButton.textContent = nextCameraLabel;
    cameraToggleButton.classList.toggle("is-active", freeCamera);
    cameraToggleButton.disabled = !hasActiveCharacters();
    slimepediaButton.classList.toggle("is-active", state.slimepedia.open);
    for (const button of overlayToggleButtons) {
      const overlayId = button.dataset.overlayToggle;
      const active = Boolean(state.observer.overlays[overlayId]);
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    despawnButton.disabled = !hasActiveCharacters();
    respawnButton.disabled = state.player.active && state.wanderer.active;
    canvas.style.cursor = freeCamera ? (state.pointer.dragging ? "grabbing" : "grab") : "default";
    if (touchJoystickEl) {
      touchJoystickEl.classList.toggle("visible", state.mode === "playing" && freeCamera);
    }
    syncSlimepedia();

    if (state.mode === "menu") {
      if (state.menu.view === "settings") {
        hudHint.textContent = `Settings open. Audio ${state.audio.enabled ? "on" : "off"}, snowfall ${getSnowfallProfile().label}, fullscreen ${document.fullscreenElement ? "on" : "off"}.`;
        return;
      }

      if (state.menu.context === "pause") {
        hudHint.textContent = "Paused. Resume the basin watch, open settings, or exit back to the title deck.";
        return;
      }

      hudHint.textContent = "Title deck ready. Start begins the basin watch while the observer tools wait underneath.";
      return;
    }

    if (state.slimepedia.open) {
      hudHint.textContent = "Slimepedia open. B or the close button returns you to the basin.";
      return;
    }

    if (!hasActiveCharacters()) {
      hudHint.textContent = `No characters spawned. Use respawn to bring them back. ${overlaySummary}.`;
      return;
    }

    if (freeCamera) {
      hudHint.textContent = `Free camera: drag or WASD/arrows pan, Shift speeds up, Space recenters, Tab cycles focus. ${overlaySummary}.`;
      return;
    }

    if (followTarget === state.wanderer) {
      hudHint.textContent = `Following red slime. Tab cycles focus, Space snaps back to the target. ${overlaySummary}.`;
      return;
    }

    hudHint.textContent = `Following blue slime. Tab cycles focus, Space snaps back to the target. ${overlaySummary}.`;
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
      }
      if (state.wanderer.active) {
        updateWanderer(dt);
      }
      updateHumanoidNpcs(dt);
      updateSlimes(dt);
      discoverVisibleSpecies();
      updateSlimepediaJournal();
      updateCamera(dt);
      updateMapProps(dt);
      updateTracks(dt);
      updateStatusLine();
      if (state.slimepedia.open && state.time >= state.slimepedia.nextRefreshAt) {
        state.slimepedia.nextRefreshAt = state.time + 0.28;
        syncSlimepedia();
      }
    }

    updateAmbientIceChimes(dt);
    updateSnowflakes(dt);
    updateFogBanks(dt);
    state.player.lantern = Math.max(0, state.player.lantern - dt * 0.8);
  }

  function updatePlayer(dt) {
    updateLeadSlime(state.player, state.wanderer.active ? state.wanderer : null, LEAD_SLIME_PROFILES.player, dt);
  }

  function updateWanderer(dt) {
    updateLeadSlime(state.wanderer, state.player.active ? state.player : null, LEAD_SLIME_PROFILES.wanderer, dt);
  }

  function updateHumanoidNpcs(dt) {
    if (!state.world?.npcs?.length) {
      return;
    }

    for (const npc of state.world.npcs) {
      updateHumanoidNpc(npc, dt);
    }
  }

  function updateHumanoidNpc(npc, dt) {
    if (!npc.active) {
      return;
    }

    const nearbyLamp = findClosestPoint(state.world.lamps, npc, 4.8);
    const lanternTarget = nearbyLamp ? clamp(npc.lanternBias + 0.18, 0.16, 0.84) : clamp(npc.lanternBias, 0.06, 0.42);
    npc.lantern = easeValue(npc.lantern, lanternTarget, nearbyLamp ? 0.48 : 0.22, dt);

    if (npc.pauseTimer > 0) {
      npc.pauseTimer = Math.max(0, npc.pauseTimer - dt);
      updateActorIceDrift(npc, dt, { avoidProps: true });
      npc.stride *= 0.84;
    } else {
      npc.retargetTimer = Math.max(0, npc.retargetTimer - dt);

      if (!npc.target || npc.retargetTimer <= 0) {
        chooseHumanoidNpcTarget(npc);
      }

      if (npc.target) {
        const targetX = npc.target.x + 0.5;
        const targetY = npc.target.y + 0.5;
        const dx = targetX - npc.x;
        const dy = targetY - npc.y;
        const distance = Math.hypot(dx, dy);

        if (distance < (npc.target.arrivalRadius || 0.26)) {
          npc.pauseTimer = npc.target.linger || 0.8;
          npc.intent = npc.target.arriveIntent || npc.intent;
          npc.mode = "resting";
          npc.target = null;
          npc.retargetTimer = 0.45 + hash2(npc.seed, npc.decisionCount, 983) * 0.55;
        } else {
          const previousX = npc.x;
          const previousY = npc.y;
          const moved = moveActorOnSurface(npc, dx / distance, dy / distance, npc.target.speed || npc.speed, dt, {
            avoidProps: true,
          });

          if (moved) {
            recordHumanoidNpcTracks(npc, Math.hypot(npc.x - previousX, npc.y - previousY));
            npc.stride += dt * (npc.target.speed || npc.speed) * 4;
            npc.stuckTimer = 0;
            npc.mode = "walking";
            npc.intent = npc.target.travelIntent || npc.intent;
          } else {
            npc.stuckTimer += dt;
            npc.stride *= 0.78;
            if (npc.stuckTimer > 0.32) {
              npc.target = null;
              npc.retargetTimer = 0;
              npc.mode = "rerouting";
              npc.intent = "rerouting";
              npc.stuckTimer = 0;
            }
          }
        }
      }
    }

    const currentTile = getTile(Math.floor(npc.x), Math.floor(npc.y));
    const targetHeight = currentTile ? currentTile.height : 0;
    npc.z += (targetHeight - npc.z) * Math.min(1, dt * 8);
  }

  function chooseHumanoidNpcTarget(npc) {
    const nearbyPoints = [...state.world.lamps, ...state.world.landmarks, ...state.world.crystals]
      .map((point) => ({
        ...point,
        distance: Math.hypot(point.x + 0.5 - npc.x, point.y + 0.5 - npc.y),
      }))
      .filter((point) => point.distance <= 8.8)
      .sort((left, right) => left.distance - right.distance)
      .slice(0, 6);

    const candidates = [];

    for (const point of nearbyPoints) {
      const preference = getHumanoidNpcPointPreference(npc, point.kind);
      if (preference <= 0) {
        continue;
      }

      const approach = findApproachTile(point.x, point.y, npc.x, npc.y);
      if (!approach) {
        continue;
      }

      const distanceFromHome = Math.hypot(approach.x + 0.5 - npc.homeX, approach.y + 0.5 - npc.homeY);
      if (!npc.featured && distanceFromHome > npc.homeRadius + 2.6) {
        continue;
      }

      candidates.push({
        score:
          preference +
          (point.kind === npc.anchorKind ? 0.2 : 0) +
          Math.max(0, 1 - point.distance / 8.8) * 0.18 +
          hash2(npc.seed, npc.decisionCount + point.x + point.y, 991) * 0.12,
        x: approach.x,
        y: approach.y,
        speed: npc.speed * (point.kind === "frost-lamp" ? 0.92 : 1),
        linger: 0.8 + preference * 0.36,
        retargetTimer: 1.2 + hash2(npc.seed, npc.decisionCount, 997) * 0.9,
        travelIntent: describeHumanoidNpcTravel(npc, point.kind),
        arriveIntent: describeHumanoidNpcArrival(npc, point.kind),
        arrivalRadius: 0.26,
      });
    }

    const roamTile = findNearbyWalkableTile(
      Math.floor(npc.homeX),
      Math.floor(npc.homeY),
      1,
      Math.max(2, Math.round(npc.homeRadius)),
      npc.seed + npc.decisionCount * 11,
      {
        allowIce: npc.allowIce,
      }
    );

    if (roamTile) {
      candidates.push({
        score: 0.42 + hash2(npc.seed, npc.decisionCount, 1003) * 0.16,
        x: roamTile.x,
        y: roamTile.y,
        speed: npc.speed,
        linger: 0.45,
        retargetTimer: 0.95 + hash2(npc.seed, npc.decisionCount, 1009) * 0.75,
        travelIntent: npc.role === "watcher" ? "patrolling the ridge" : "walking the basin",
        arriveIntent: npc.role === "keeper" ? "standing watch" : "listening to the snow",
        arrivalRadius: 0.22,
      });
    }

    const best = candidates.sort((left, right) => right.score - left.score)[0];
    npc.decisionCount += 1;

    if (!best) {
      npc.target = null;
      npc.intent = "standing watch";
      npc.mode = "idle";
      npc.pauseTimer = 0.6 + hash2(npc.seed, npc.decisionCount, 1013) * 0.5;
      return;
    }

    npc.target = best;
    npc.retargetTimer = best.retargetTimer;
    npc.intent = best.travelIntent;
    npc.mode = "walking";
  }

  function getHumanoidNpcPointPreference(npc, pointKind) {
    if (npc.role === "keeper") {
      return pointKind === "frost-lamp" ? 1.12 : pointKind === "moon-shrine" ? 0.62 : pointKind === "watch-stone" ? 0.28 : 0.16;
    }
    if (npc.role === "watcher") {
      return pointKind === "watch-stone" ? 1.08 : pointKind === "rune-monolith" ? 0.82 : pointKind === "moon-shrine" ? 0.58 : 0.14;
    }
    if (npc.role === "pilgrim") {
      return pointKind === "blue-crystal" ? 1.12 : pointKind === "moon-shrine" ? 0.84 : pointKind === "frost-lamp" ? 0.32 : 0.18;
    }
    return pointKind === "moon-shrine"
      ? 1
      : pointKind === "blue-crystal"
        ? 0.88
        : pointKind === "watch-stone"
          ? 0.66
          : pointKind === "frost-lamp"
            ? 0.58
            : 0.2;
  }

  function describeHumanoidNpcTravel(npc, pointKind) {
    if (pointKind === "frost-lamp") {
      return npc.role === "keeper" ? "tending the lamp" : "walking to the lamp";
    }
    if (pointKind === "blue-crystal") {
      return "crossing toward a crystal";
    }
    if (pointKind === "moon-shrine") {
      return "walking toward the shrine";
    }
    if (pointKind === "watch-stone") {
      return "climbing to a watch-stone";
    }
    return npc.role === "watcher" ? "patrolling the ridge" : "walking the basin";
  }

  function describeHumanoidNpcArrival(npc, pointKind) {
    if (pointKind === "frost-lamp") {
      return npc.role === "keeper" ? "keeping the lamp" : "warming up";
    }
    if (pointKind === "blue-crystal") {
      return "listening to the crystal";
    }
    if (pointKind === "moon-shrine") {
      return "keeping watch";
    }
    if (pointKind === "watch-stone") {
      return "surveying the basin";
    }
    return npc.featured ? "watching the basin" : "standing watch";
  }

  function updateLeadSlime(actor, partner, profile, dt) {
    if (!actor.active) {
      return;
    }

    updateLeadSlimeNeeds(actor, partner, profile, dt);
    tickLeadSlimeInterest(actor, dt);
    tickLeadSlimeMemory(actor, dt);
    refreshLeadThreatAwareness(actor, partner);

    if (actor.pauseTimer > 0) {
      actor.pauseTimer = Math.max(0, actor.pauseTimer - dt);
      updateActorIceDrift(actor, dt, {
        avoidProps: true,
        avoidActor: partner,
      });
      actor.stride *= 0.9;
    } else {
      actor.retargetTimer = Math.max(0, actor.retargetTimer - dt);

      if (!actor.target || actor.retargetTimer <= 0) {
        chooseLeadSlimeTarget(actor, partner, profile);
      }

      if (actor.target) {
        const targetX = actor.target.x + 0.5;
        const targetY = actor.target.y + 0.5;
        const dx = targetX - actor.x;
        const dy = targetY - actor.y;
        const distance = Math.hypot(dx, dy);

        if (distance < (actor.target.arrivalRadius || 0.2)) {
          actor.pauseTimer = actor.target.linger || getLeadSlimePauseDuration(actor, actor.target, profile);
          actor.intent = describeLeadSlimeArrival(actor, actor.target);
          actor.mode = "resting";
          noteLeadSlimeInterest(actor, actor.target, partner);
          actor.target = null;
          actor.retargetTimer = 0.35 + hash2(actor.seed, actor.decisionCount, 607) * 0.35;
        } else {
          const direction = chooseLeadMoveDirection(actor, partner, profile, dx / distance, dy / distance, actor.target);
          const speed = actor.target.speed || getLeadSlimeMoveSpeed(actor, actor.target, profile);
          const previousX = actor.x;
          const previousY = actor.y;
          const moved = moveActorOnSurface(actor, direction.x, direction.y, speed, dt, {
            avoidProps: true,
            avoidActor: partner,
            avoidActorDistance:
              actor.target.goal === "regroup" || actor.target.goal === "investigate-partner-find" ? 0.42 : 0.8,
            allowIce: actor.target.allowIce,
          });

          if (moved) {
            recordAvatarSlimeTracks(actor, Math.hypot(actor.x - previousX, actor.y - previousY));
            actor.stride += dt * speed * 4.25;
            actor.stuckTimer = 0;
            actor.mode = "wandering";
            const surfaceTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
            actor.intent = describeLeadSlimeTravel(actor, actor.target, surfaceTile);
          } else {
            actor.stuckTimer += dt;
            actor.stride *= 0.82;
            if (actor.stuckTimer > 0.35) {
              actor.target = null;
              actor.retargetTimer = 0;
              actor.mode = "rerouting";
              actor.goal = "rerouting";
              actor.goalReason = "blocked";
              actor.intent = "rerouting";
              actor.stuckTimer = 0;
            }
          }
        }
      }
    }

    updateLeadSlimeLantern(actor, profile, dt);
    refreshLeadAmbientMemory(actor);

    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const targetHeight = currentTile ? currentTile.height : 0;
    actor.z += (targetHeight - actor.z) * Math.min(1, dt * 8);
  }

  function updateCamera(dt) {
    const camera = state.camera;
    const followTarget = getFollowTarget();

    if (camera.mode === "follow" && followTarget) {
      camera.velocityX = 0;
      camera.velocityY = 0;
      camera.x += (followTarget.x - camera.x) * Math.min(1, dt * 8);
      camera.y += (followTarget.y - camera.y) * Math.min(1, dt * 8);
    } else if (camera.mode === "free") {
      const inputLocked = state.slimepedia.open;
      const up = !inputLocked && (state.keys.KeyW || state.keys.ArrowUp) ? 1 : 0;
      const down = !inputLocked && (state.keys.KeyS || state.keys.ArrowDown) ? 1 : 0;
      const left = !inputLocked && (state.keys.KeyA || state.keys.ArrowLeft) ? 1 : 0;
      const right = !inputLocked && (state.keys.KeyD || state.keys.ArrowRight) ? 1 : 0;
      // Joystick blends with keyboard: isometric axes
      const jx = !inputLocked && state.joystick.active ? state.joystick.dx : 0;
      const jy = !inputLocked && state.joystick.active ? state.joystick.dy : 0;
      const vertical = (down - up) + (jy + jx) * 0.5;
      const horizontal = (right - left) + (jx - jy) * 0.5;
      let dx = horizontal + vertical;
      let dy = vertical - horizontal;
      const magnitude = Math.hypot(dx, dy);

      const speed = (state.keys.ShiftLeft || state.keys.ShiftRight) ? 8.8 : 5.4;
      const targetVelocityX = magnitude > 0 ? (dx / magnitude) * speed : 0;
      const targetVelocityY = magnitude > 0 ? (dy / magnitude) * speed : 0;
      const response = magnitude > 0 ? 10 : 7;

      camera.velocityX += (targetVelocityX - camera.velocityX) * Math.min(1, dt * response);
      camera.velocityY += (targetVelocityY - camera.velocityY) * Math.min(1, dt * response);

      const nextX = clamp(camera.x + camera.velocityX * dt, 1, WORLD_SIZE - 2);
      const nextY = clamp(camera.y + camera.velocityY * dt, 1, WORLD_SIZE - 2);

      if (nextX === 1 || nextX === WORLD_SIZE - 2) {
        camera.velocityX *= 0.25;
      }
      if (nextY === 1 || nextY === WORLD_SIZE - 2) {
        camera.velocityY *= 0.25;
      }

      camera.x = nextX;
      camera.y = nextY;
    }

    const tile = getTile(Math.floor(camera.x), Math.floor(camera.y));
    const targetHeight = tile ? tile.height : 0;
    camera.z += (targetHeight - camera.z) * Math.min(1, dt * 6);
  }

  function beginCameraDrag(event) {
    updatePointerFromEvent(event);

    if (event.button !== 0 || state.mode !== "playing" || state.camera.mode !== "free" || state.slimepedia.open) {
      return;
    }

    state.pointer.dragging = true;
    state.pointer.pointerId = event.pointerId;
    state.pointer.lastX = event.clientX;
    state.pointer.lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
    clearHoverState();
    syncHoverTooltip();
    event.preventDefault();
  }

  function handlePointerMove(event) {
    updatePointerFromEvent(event);

    if (!state.pointer.dragging || state.pointer.pointerId !== event.pointerId || state.camera.mode !== "free") {
      if (state.mode === "playing") {
        refreshHoverState();
        syncHoverTooltip();
      }
      return;
    }

    const deltaX = event.clientX - state.pointer.lastX;
    const deltaY = event.clientY - state.pointer.lastY;
    state.pointer.lastX = event.clientX;
    state.pointer.lastY = event.clientY;

    panFreeCameraByScreenDelta(deltaX, deltaY);
    clearHoverState();
    syncHoverTooltip();
    render();
    event.preventDefault();
  }

  function endCameraDrag(event) {
    updatePointerFromEvent(event);

    if (state.pointer.dragging && state.pointer.pointerId !== event.pointerId) {
      return;
    }

    stopCameraDrag();
    refreshHoverState();
    syncHoverTooltip();
  }

  function handlePointerLeave() {
    state.pointer.inside = false;
    stopCameraDrag();
    clearHoverState();
    syncHoverTooltip();
  }

  function stopCameraDrag() {
    if (state.pointer.dragging && state.pointer.pointerId !== null) {
      try {
        canvas.releasePointerCapture(state.pointer.pointerId);
      } catch {}
    }

    state.pointer.dragging = false;
    state.pointer.pointerId = null;
    canvas.style.cursor = state.camera.mode === "free" ? "grab" : "default";
  }

  function panFreeCameraByScreenDelta(deltaX, deltaY) {
    const camera = state.camera;
    const worldDeltaX = -deltaX / TILE_W - deltaY / TILE_H;
    const worldDeltaY = deltaX / TILE_W - deltaY / TILE_H;
    camera.x = clamp(camera.x + worldDeltaX, 1, WORLD_SIZE - 2);
    camera.y = clamp(camera.y + worldDeltaY, 1, WORLD_SIZE - 2);
    camera.velocityX = 0;
    camera.velocityY = 0;
  }

  function updatePointerFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    state.pointer.inside = localX >= 0 && localY >= 0 && localX <= rect.width && localY <= rect.height;
    state.pointer.canvasX = clamp((localX / rect.width) * WIDTH, 0, WIDTH - 1);
    state.pointer.canvasY = clamp((localY / rect.height) * HEIGHT, 0, HEIGHT - 1);
    state.pointer.cssX = clamp(localX, 0, rect.width);
    state.pointer.cssY = clamp(localY, 0, rect.height);
  }

  function clearHoverState() {
    state.pointer.hover = null;
  }

  function refreshHoverState() {
    if (state.mode !== "playing" || state.slimepedia.open || !state.pointer.inside || state.pointer.dragging) {
      clearHoverState();
      return;
    }

    state.pointer.hover = resolveHoveredTarget(state.pointer.canvasX, state.pointer.canvasY);
  }

  function syncHoverTooltip() {
    if (!hoverTooltip) {
      return;
    }

    const hover = state.pointer.hover;
    if (!hover || !state.pointer.inside || state.pointer.dragging || state.mode !== "playing" || state.slimepedia.open) {
      hoverTooltip.classList.remove("visible");
      hoverTooltip.textContent = "";
      return;
    }

    hoverTooltip.textContent = hover.label;
    hoverTooltip.style.left = `${Math.round(state.pointer.cssX)}px`;
    hoverTooltip.style.top = `${Math.round(state.pointer.cssY)}px`;
    hoverTooltip.classList.add("visible");
  }

  function resolveHoveredTarget(canvasX, canvasY) {
    const camera = getCamera();
    const actorHit = resolveHoveredActor(canvasX, canvasY, camera);
    if (actorHit) {
      return actorHit;
    }

    const npcHit = resolveHoveredNpc(canvasX, canvasY, camera);
    if (npcHit) {
      return npcHit;
    }

    const slimeHit = resolveHoveredSlime(canvasX, canvasY, camera);
    if (slimeHit) {
      return slimeHit;
    }

    const visibleTiles = getVisibleTiles(camera);
    for (let index = visibleTiles.length - 1; index >= 0; index -= 1) {
      const tile = visibleTiles[index];
      const projected = projectTile(tile.x, tile.y, tile.height, camera);

      if (projected.y > HEIGHT + 40 || projected.y < -100 || projected.x < -140 || projected.x > WIDTH + 140) {
        continue;
      }

      const propHit = resolveHoveredProp(tile, projected, canvasX, canvasY);
      if (propHit) {
        return propHit;
      }

      if (pointInDiamond(canvasX, canvasY, projected.x, projected.y, TILE_W * 0.5, TILE_H * 0.5)) {
        return {
          kind: tile.type,
          label: describeTileHover(tile),
          x: tile.x,
          y: tile.y,
        };
      }
    }

    return null;
  }

  function resolveHoveredActor(canvasX, canvasY, camera) {
    const actors = [
      { actor: state.player, label: "blue slime" },
      { actor: state.wanderer, label: "red slime" },
    ];
    let best = null;

    for (const entry of actors) {
      if (!entry.actor.active) {
        continue;
      }

      const scale = SLIME_VISUAL_SCALE;
      const projected = projectTile(entry.actor.x, entry.actor.y, entry.actor.z, camera);
      const dx = canvasX - projected.x;
      const dy = canvasY - (projected.y - 12 * scale);
      if (Math.abs(dx) > 10 * scale || dy < -18 * scale || dy > 18 * scale) {
        continue;
      }

      const score = Math.abs(dx) + Math.abs(dy) * 0.8;
      if (!best || score < best.score) {
        best = {
          kind: entry.label,
          label: entry.label,
          x: Math.floor(entry.actor.x),
          y: Math.floor(entry.actor.y),
          score,
        };
      }
    }

    return best;
  }

  function resolveHoveredNpc(canvasX, canvasY, camera) {
    let best = null;

    for (const npc of state.world.npcs) {
      if (!npc.active) {
        continue;
      }

      const projected = projectTile(npc.x, npc.y, npc.z, camera);
      const dx = canvasX - projected.x;
      const dy = canvasY - (projected.y - 11);
      if (Math.abs(dx) > 9 || dy < -18 || dy > 18) {
        continue;
      }

      const score = Math.abs(dx) + Math.abs(dy) * 0.85;
      if (!best || score < best.score) {
        const label = npc.featured
          ? `${npc.title} · original wanderer`
          : npc.anchorLabel
            ? `${npc.title} · ${npc.anchorLabel}`
            : npc.title;
        best = {
          kind: "humanoid-npc",
          label,
          x: Math.floor(npc.x),
          y: Math.floor(npc.y),
          score,
        };
      }
    }

    return best;
  }

  function resolveHoveredSlime(canvasX, canvasY, camera) {
    let best = null;

    for (const slime of state.world.slimes) {
      const projected = projectTile(slime.x, slime.y, slime.z, camera);
      const bulk = slime.size || 1;
      const dx = canvasX - projected.x;
      const dy = canvasY - (projected.y - 4);
      if (Math.abs(dx) > 11 * bulk || dy < -12 * bulk || dy > 12 * bulk) {
        continue;
      }

      const score = Math.abs(dx) + Math.abs(dy) * 0.75;
      if (!best || score < best.score) {
        const species = getSpeciesConfig(slime.speciesId);
        const label = slime.notableName
          ? `${slime.notableName} · ${species.title}`
          : slime.lineageName
            ? `${species.title} · ${slime.lineageName}`
            : species.title;
        best = {
          kind: slime.speciesId,
          label,
          x: Math.floor(slime.x),
          y: Math.floor(slime.y),
          score,
        };
      }
    }

    return best;
  }

  function resolveHoveredProp(tile, projected, canvasX, canvasY) {
    if (tile.tree && isPointInBox(canvasX, canvasY, projected.x, projected.y - 26, 18, tile.tree.startsWith("tall") ? 34 : 26)) {
      return { kind: "tree", label: "tree", x: tile.x, y: tile.y };
    }

    if (tile.crystal && isPointInBox(canvasX, canvasY, projected.x, projected.y - 16, 12, 18)) {
      return { kind: "blue-crystal", label: "blue crystal", x: tile.x, y: tile.y };
    }

    if (tile.landmark && isPointInBox(canvasX, canvasY, projected.x, projected.y - 20, 14, 24)) {
      return { kind: tile.landmark.kind, label: tile.landmark.kind.replace(/-/g, " "), x: tile.x, y: tile.y };
    }

    if (tile.lamp && isPointInBox(canvasX, canvasY, projected.x, projected.y - 16, 10, 22)) {
      return { kind: "frost-lamp", label: "frost lamp", x: tile.x, y: tile.y };
    }

    if (tile.rock && isPointInBox(canvasX, canvasY, projected.x, projected.y - 6, 12, 12)) {
      return { kind: "rock", label: "rock", x: tile.x, y: tile.y };
    }

    return null;
  }

  function describeTileHover(tile) {
    if (tile.type === "ice") {
      if (tile.iceFeature === "frozenRiver") {
        return "ice · frozen river";
      }
      if (tile.iceFeature === "iceField") {
        return "ice · ice field";
      }
      return "ice · frozen lake";
    }

    return `land · ${tile.label}`;
  }

  function updateSlimes(dt) {
    for (const slime of state.world.slimes) {
      slime.hop += dt * (4.4 + slime.speed * 1.8);
      slime.squish += ((slime.intent.startsWith("chasing") || slime.intent.startsWith("rushing") ? 1 : 0) - slime.squish) * Math.min(1, dt * 5);
      slime.retargetTimer = Math.max(0, slime.retargetTimer - dt);
      slime.pauseTimer = Math.max(0, slime.pauseTimer - dt);
      slime.warningPulse = Math.max(0, (slime.warningPulse || 0) - dt * 0.18);
      if (slime.warningOrigin && slime.warningPulse <= 0.04) {
        slime.warningOrigin = null;
      }

      if (isComfortSlime(slime)) {
        slime.comfortPulse += (0.72 - slime.comfortPulse) * Math.min(1, dt * 1.3);
      } else {
        slime.comfortPulse += (0 - slime.comfortPulse) * Math.min(1, dt * 1.8);
      }

      if (isApexSlime(slime)) {
        updateApexSlime(slime, dt);
      } else {
        updateAmbientWildSlime(slime, dt);
      }

      const currentTile = getTile(Math.floor(slime.x), Math.floor(slime.y));
      const targetHeight = currentTile ? currentTile.height : slime.z;
      slime.z += (targetHeight - slime.z) * Math.min(1, dt * 8);
    }
  }

  function sampleSpeciesPresence(speciesId, x, y, radius, excludeSlime = null) {
    let presence = 0;

    for (const slime of state.world.slimes) {
      if (slime === excludeSlime || slime.speciesId !== speciesId) {
        continue;
      }

      const distance = Math.hypot(slime.x - x, slime.y - y);
      if (distance >= radius) {
        continue;
      }

      const influence = 1 - distance / radius;
      presence += influence * (0.66 + influence * 0.34);
    }

    return clamp(presence, 0, 1.3);
  }

  function sampleLineagePresence(lineageId, x, y, radius, excludeSlime = null) {
    if (!lineageId) {
      return 0;
    }

    let presence = 0;

    for (const slime of state.world.slimes) {
      if (slime === excludeSlime || slime.lineageId !== lineageId) {
        continue;
      }

      const distance = Math.hypot(slime.x - x, slime.y - y);
      if (distance >= radius) {
        continue;
      }

      const influence = 1 - distance / radius;
      presence += influence * (0.7 + influence * 0.3);
    }

    return clamp(presence, 0, 1.3);
  }

  function getLineageMembers(slime, radius = Infinity, excludeSelf = true) {
    return state.world.slimes
      .filter((other) => other.active && other.lineageId && other.lineageId === slime.lineageId && (!excludeSelf || other !== slime))
      .map((other) => ({
        slime: other,
        distance: Math.hypot(other.x - slime.x, other.y - slime.y),
      }))
      .filter((entry) => entry.distance <= radius)
      .sort((left, right) => left.distance - right.distance);
  }

  function getLineageLeaderEntry(slime) {
    const candidates = [slime, ...getLineageMembers(slime, Infinity, true).map((entry) => entry.slime)];
    const ranked = candidates
      .map((candidate) => ({
        slime: candidate,
        distance: Math.hypot(candidate.x - slime.x, candidate.y - slime.y),
        score:
          (candidate.isLineageLeader ? 2.2 : 0) +
          (candidate.notableName ? 1.6 : 0) +
          (candidate.ageStage === "elder" ? 0.8 : 0) +
          (candidate.leadership || 0),
      }))
      .sort((left, right) => right.score - left.score || left.distance - right.distance);

    return ranked[0] || null;
  }

  function getLineageContext(slime) {
    const nearbyMembers = getLineageMembers(slime, slime.socialRadius + 3.2, true);
    const allMembers = getLineageMembers(slime, Infinity, true);
    const leaderEntry = getLineageLeaderEntry(slime);
    const leaderDistance = leaderEntry && leaderEntry.slime !== slime ? leaderEntry.distance : 0;
    const nearbyYounglings = nearbyMembers.filter((entry) => entry.slime.ageStage === "youngling");

    return {
      nearbyMembers,
      allMembers,
      nearbyCount: nearbyMembers.length,
      familyCount: allMembers.length + 1,
      crowdedCount: nearbyMembers.filter((entry) => entry.distance <= Math.max(1.5, slime.socialRadius * 0.8)).length,
      leader: leaderEntry?.slime || slime,
      leaderDistance,
      leaderIsSelf: !leaderEntry || leaderEntry.slime === slime,
      nearbyYoungling: nearbyYounglings[0]?.slime || null,
      younglingCount: [slime, ...allMembers.map((entry) => entry.slime)].filter((member) => member.ageStage === "youngling").length,
      leaderIntent: leaderEntry?.slime?.intent || slime.intent,
    };
  }

  function chooseLineageEscortTarget(slime, leader, options = {}) {
    if (!leader) {
      return false;
    }

    const escortTile = findBestWildTile(slime, Math.floor(leader.x), Math.floor(leader.y), 0, options.maxRadius || 3, {
      allowIce: options.allowIce ?? (slime.behaviorArchetype === "glider" || slime.habitatAffinity.ice > 0.45),
      surfaceType: options.surfaceType,
      preferComfort: options.preferComfort ?? (slime.behaviorArchetype !== "glider"),
      preferLamp: Boolean(options.preferComfort),
      preferTracks: true,
      preferIceglassLane: Boolean(options.preferIceglassLane),
      preferGroup: true,
      preferLineage: true,
      anchorX: leader.x,
      anchorY: leader.y,
      anchorDistance: options.anchorDistance ?? (slime.ageStage === "youngling" ? 0.6 : 1.1),
      escapeFrom: options.escapeFrom || null,
    });

    if (!escortTile) {
      return false;
    }

    setWildSlimeTarget(slime, {
      ...escortTile,
      goal: options.goal || "follow-lineage",
      reason: options.reason || "staying-with-lineage",
      linger: options.linger ?? 0.35,
      allowIce: options.allowIce ?? (slime.behaviorArchetype === "glider" || slime.habitatAffinity.ice > 0.45),
      useSurfaceMotion: options.useSurfaceMotion ?? (slime.behaviorArchetype === "glider"),
      speed: options.speed || slime.speed,
      retargetTimer: options.retargetTimer || 1,
      arrivalRadius: options.arrivalRadius || 0.24,
      intent: options.intent || (slime.ageStage === "youngling" ? "following-elder" : "shadowing-elder"),
      focusKind: options.focusKind || "lineage",
    });
    return true;
  }

  function chooseLineageSplitTarget(slime, leader) {
    const anchorAngle = leader ? Math.atan2(slime.y - leader.y, slime.x - leader.x) : hash2(slime.seed, slime.decisionCount, 787) * Math.PI * 2;
    const targetX = slime.homeX + Math.cos(anchorAngle) * Math.min(3.8, (slime.territoryRadius || slime.homeRadius || 4) * 0.72);
    const targetY = slime.homeY + Math.sin(anchorAngle) * Math.min(3.8, (slime.territoryRadius || slime.homeRadius || 4) * 0.72);
    const splitTile = findBestWildTile(slime, Math.floor(targetX), Math.floor(targetY), 0, 4, {
      allowIce: slime.behaviorArchetype === "glider" || slime.habitatAffinity.ice > 0.45,
      surfaceType: slime.behaviorArchetype === "glider" ? "ice" : undefined,
      preferCrystal: slime.behaviorArchetype === "forager",
      preferHeight: slime.behaviorArchetype === "scout",
      preferTracks: true,
      avoidGroup: true,
      anchorX: slime.homeX,
      anchorY: slime.homeY,
      anchorDistance: Math.min(3.4, (slime.homeRadius || 4) * 0.68),
    });

    if (!splitTile) {
      return false;
    }

    setWildSlimeTarget(slime, {
      ...splitTile,
      goal: "split-range",
      reason: "making-room-for-pack",
      linger: 0.45,
      allowIce: slime.behaviorArchetype === "glider" || slime.habitatAffinity.ice > 0.45,
      useSurfaceMotion: slime.behaviorArchetype === "glider",
      speed: slime.speed * 0.96,
      retargetTimer: 1.35,
      arrivalRadius: 0.28,
      intent: "splitting-range",
      focusKind: "lineage",
    });
    return true;
  }

  function getWildTerritoryPenalty(slime, x, y) {
    const territoryX = slime.territoryCenterX ?? slime.homeX;
    const territoryY = slime.territoryCenterY ?? slime.homeY;
    const territoryRadius = slime.territoryRadius ?? slime.homeRadius ?? 4;
    const distance = Math.hypot(x - territoryX, y - territoryY);

    if (isApexSlime(slime) && slime.patrolRoute?.radius) {
      const center = getWorldCenterPoint();
      const ringDistance = Math.abs(Math.hypot(x - center.x, y - center.y) - slime.patrolRoute.radius);
      return ringDistance * 0.14;
    }

    if (distance <= territoryRadius * 0.72) {
      return -0.16 * (1 - distance / Math.max(0.6, territoryRadius * 0.72));
    }

    return Math.max(0, distance - territoryRadius) * 0.24 + Math.max(0, distance - (slime.homeRadius || territoryRadius)) * 0.12;
  }

  function getWildMigrationWaypoint(slime) {
    if (!slime.migration?.waypoints?.length) {
      return null;
    }

    return slime.migration.waypoints[slime.migration.nextIndex] || slime.migration.waypoints[0] || null;
  }

  function shouldWildSlimeMigrate(slime) {
    if (!slime.migration || slime.pauseTimer > 0 || state.time < slime.migration.nextShiftAt) {
      return false;
    }

    if (slime.behaviorArchetype === "glider") {
      return true;
    }

    const lineagePull = sampleLineagePresence(slime.lineageId, slime.x, slime.y, slime.socialRadius + 1.2, slime);
    return lineagePull < 0.42 || hash2(slime.seed, slime.decisionCount + state.time, 783) > 0.64;
  }

  function advanceWildMigration(slime) {
    if (!slime.migration || slime.migration.waypoints.length < 2) {
      return;
    }

    slime.migration.currentIndex = slime.migration.nextIndex;
    if (slime.migration.currentIndex >= slime.migration.waypoints.length - 1 || slime.migration.currentIndex <= 0) {
      slime.migration.direction *= -1;
    }
    slime.migration.nextIndex = clamp(slime.migration.currentIndex + slime.migration.direction, 0, slime.migration.waypoints.length - 1);
    slime.migration.nextShiftAt = state.time + slime.migration.cadence * (0.72 + hash2(slime.seed, slime.migration.currentIndex, 785) * 0.45);
  }

  function chooseWildMigrationTarget(slime, overrides = {}) {
    const waypoint = getWildMigrationWaypoint(slime);
    if (!waypoint) {
      return false;
    }

    const migrationTile = findBestWildTile(slime, waypoint.x, waypoint.y, 0, slime.behaviorArchetype === "glider" ? 3 : 4, {
      allowIce: slime.behaviorArchetype === "glider" || slime.habitatAffinity.ice > 0.45,
      surfaceType: slime.behaviorArchetype === "glider" ? "ice" : undefined,
      preferComfort: slime.behaviorArchetype !== "glider",
      preferTracks: true,
      preferIceglassLane: slime.speciesId !== "lantern",
      preferLineage: true,
      anchorX: waypoint.x + 0.5,
      anchorY: waypoint.y + 0.5,
      anchorDistance: 0,
    });

    if (!migrationTile) {
      return false;
    }

    setWildSlimeTarget(slime, {
      ...migrationTile,
      goal: overrides.goal || "migrate",
      reason: overrides.reason || slime.migration.routeName,
      linger: overrides.linger ?? (slime.behaviorArchetype === "glider" ? 0.2 : 0.48),
      allowIce: overrides.allowIce ?? (slime.behaviorArchetype === "glider" || slime.habitatAffinity.ice > 0.45),
      useSurfaceMotion: overrides.useSurfaceMotion ?? (slime.behaviorArchetype === "glider"),
      speed: overrides.speed || (slime.behaviorArchetype === "glider" ? slime.speed * 1.12 : slime.speed * 0.98),
      retargetTimer: overrides.retargetTimer || (slime.behaviorArchetype === "glider" ? 1.15 : 1.7),
      arrivalRadius: overrides.arrivalRadius || 0.26,
      intent: overrides.intent || (slime.behaviorArchetype === "glider" ? "migrating" : "moving-range"),
      focusKind: overrides.focusKind || "migration",
    });
    return true;
  }

  function chooseApexPatrolTarget(slime) {
    if (!slime.patrolRoute?.waypoints?.length) {
      return false;
    }

    const waypoint = slime.patrolRoute.waypoints[slime.patrolRoute.index] || slime.patrolRoute.waypoints[0];
    const patrolTile = findBestWildTile(slime, waypoint.x, waypoint.y, 0, 3, {
      preferHeight: true,
      anchorX: waypoint.x + 0.5,
      anchorY: waypoint.y + 0.5,
      anchorDistance: 0,
    });

    if (!patrolTile) {
      return false;
    }

    setWildSlimeTarget(slime, {
      ...patrolTile,
      goal: "patrol",
      reason: slime.patrolRoute.routeName,
      linger: 0.3,
      speed: slime.speed * 0.88,
      retargetTimer: 1.25,
      arrivalRadius: 0.32,
      intent: "patrolling-rim",
      focusKind: "perimeter",
    });
    return true;
  }

  function isApexTargetInsideTerritory(slime, actor) {
    if (!slime?.patrolRoute) {
      return true;
    }

    const center = getWorldCenterPoint();
    const actorRingDistance = Math.abs(Math.hypot(actor.x - center.x, actor.y - center.y) - slime.patrolRoute.radius);
    const territoryDistance = Math.hypot(actor.x - (slime.territoryCenterX || slime.homeX), actor.y - (slime.territoryCenterY || slime.homeY));
    return actorRingDistance <= (slime.territoryRadius || slime.homeRadius || 4) + 1.2 || territoryDistance <= (slime.territoryRadius || slime.homeRadius || 4) + 2.1;
  }

  function scoreWildTile(slime, tile, options = {}) {
    const worldX = tile.x + 0.5;
    const worldY = tile.y + 0.5;
    const distance = Math.hypot(worldX - slime.x, worldY - slime.y);
    const threatPenalty = sampleWildThreat(worldX, worldY, 6.4) * (2.2 + slime.threatValue * 0.6);
    const warningPenalty = sampleScoutWarningPresence(worldX, worldY, 5.6) * (0.62 + slime.threatValue * 0.3);
    const comfort = sampleComfortSources(worldX, worldY, 5.4);
    const trail = sampleTrackPresence(worldX, worldY, 2.2);
    const iceglassTrail = sampleTrackPresence(worldX, worldY, 2.4, { speciesId: "iceglass" });
    const sameSpecies = sampleSpeciesPresence(options.groupSpeciesId || slime.speciesId, worldX, worldY, slime.socialRadius, slime);
    const sameLineage = sampleLineagePresence(slime.lineageId, worldX, worldY, Math.max(2.8, slime.socialRadius * 0.82), slime);
    let score = distance * 0.14 + threatPenalty + warningPenalty + getWildTerritoryPenalty(slime, worldX, worldY);

    if (tile.type === "stone") {
      score += 0.18;
    }
    if (tile.type === "ice") {
      score += options.allowIce ? 0 : 2.8;
      if (options.preferIce) {
        score -= 0.82;
      }
    } else if (options.preferIce) {
      score += 0.42;
    }

    if (options.preferComfort) {
      score -= comfort * (0.92 + slime.comfortValue * 0.4);
    }
    if (options.preferCrystal) {
      score -= samplePointPresence(state.world.crystals, worldX, worldY, 5.8) * 0.88;
    }
    if (options.preferLandmark) {
      score -= samplePointPresence(state.world.landmarks, worldX, worldY, 6) * 0.74;
    }
    if (options.preferLamp) {
      score -= samplePointPresence(state.world.lamps, worldX, worldY, 5.8) * 1.02;
    }
    if (options.preferTracks) {
      score -= trail * 0.42;
    }
    if (options.preferIceglassLane) {
      score -= iceglassTrail * 0.86;
    }
    if (options.preferHeight) {
      score -= clamp(tile.height / 8, 0, 1) * 0.34;
    }
    if (options.preferGroup) {
      score -= sameSpecies * (0.48 + slime.socialBias * 0.18);
    }
    if (options.preferLineage) {
      score -= sameLineage * (0.4 + slime.socialBias * 0.14);
    }
    if (options.avoidGroup) {
      score += sameSpecies * 0.4;
    }
    if (options.anchorX != null && options.anchorY != null) {
      const anchorDistance = Math.hypot(worldX - options.anchorX, worldY - options.anchorY);
      score += Math.abs(anchorDistance - (options.anchorDistance || 0.8)) * 0.16;
    }
    if (options.escapeFrom) {
      const threatDistance = Math.hypot(worldX - options.escapeFrom.x, worldY - options.escapeFrom.y);
      score -= Math.min(3.2, threatDistance) * 0.22;
    }

    score += hash2(tile.x + slime.seed, tile.y - slime.seed, 741) * 0.14;
    return score;
  }

  function findBestWildTile(slime, centerX, centerY, minRadius, maxRadius, options = {}) {
    let best = null;
    const currentThreatDistance = options.escapeFrom ? Math.hypot(slime.x - options.escapeFrom.x, slime.y - options.escapeFrom.y) : 0;

    for (let radius = minRadius; radius <= maxRadius; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(centerX + offsetX, centerY + offsetY);
          if (!isWalkableTile(tile, true, options.allowIce)) {
            continue;
          }
          if (options.surfaceType && tile.type !== options.surfaceType) {
            continue;
          }

          const worldX = tile.x + 0.5;
          const worldY = tile.y + 0.5;
          if (options.escapeFrom) {
            const nextThreatDistance = Math.hypot(worldX - options.escapeFrom.x, worldY - options.escapeFrom.y);
            if (nextThreatDistance <= currentThreatDistance + 0.5) {
              continue;
            }
          }

          const score = scoreWildTile(slime, tile, options);
          if (!best || score < best.score) {
            best = { x: tile.x, y: tile.y, score };
          }
        }
      }
    }

    return best;
  }

  function setWildSlimeTarget(slime, target) {
    slime.target = {
      x: target.x,
      y: target.y,
      goal: target.goal,
      reason: target.reason,
      speed: target.speed || slime.speed,
      linger: target.linger,
      allowIce: target.allowIce,
      useSurfaceMotion: target.useSurfaceMotion,
      arrivalRadius: target.arrivalRadius,
      intent: target.intent,
      focusKind: target.focusKind || null,
    };
    slime.retargetTimer = target.retargetTimer;
    slime.intent = target.intent;
  }

  function chooseWildSlimeTarget(slime) {
    slime.decisionCount += 1;
    const threat = findNearestWildSlime(slime, slime.sightRange * 0.82);
    const warning = sampleScoutWarningPresence(slime.x, slime.y, 5.8);
    const lineage = getLineageContext(slime);
    const familyPressure = warning > 0.18 || Boolean(threat && threat.pressure > 0.16);

    if ((threat && threat.pressure > 0.22) || warning > 0.32) {
      const retreat = findBestWildTile(slime, Math.floor(slime.x), Math.floor(slime.y), 2, 7, {
        allowIce: slime.behaviorArchetype === "glider",
        preferComfort: true,
        preferLamp: true,
        preferLandmark: true,
        preferGroup: slime.behaviorArchetype === "scout",
        preferLineage: true,
        escapeFrom: threat ? threat.slime : slime.warningOrigin,
      });

      if (retreat) {
        setWildSlimeTarget(slime, {
          ...retreat,
          goal: "evade",
          reason: warning > 0.34 && !threat ? "shared-warning" : "apex-pressure",
          linger: 0.7,
          allowIce: slime.behaviorArchetype === "glider",
          useSurfaceMotion: slime.behaviorArchetype === "glider",
          retargetTimer: 0.95 + hash2(slime.seed, slime.decisionCount, 743) * 0.55,
          intent: slime.behaviorArchetype === "scout" ? "warning-run" : "retreating",
        });
        return;
      }
    }

    if (
      slime.ageStage === "youngling" &&
      lineage.leader &&
      !lineage.leaderIsSelf &&
      (familyPressure || lineage.leaderDistance > 2.2) &&
      chooseLineageEscortTarget(slime, lineage.leader, {
        goal: familyPressure ? "huddle-lineage" : "follow-lineage",
        reason: familyPressure ? "staying-near-elder" : "rejoining-family",
        intent: familyPressure ? "huddling-with-kin" : "following-elder",
        preferComfort: true,
        preferIceglassLane: slime.behaviorArchetype === "glider",
        useSurfaceMotion: slime.behaviorArchetype === "glider",
        speed: slime.speed * 1.04,
        retargetTimer: 0.9,
      })
    ) {
      return;
    }

    if (
      lineage.nearbyYoungling &&
      slime.protectsYoung &&
      chooseLineageEscortTarget(slime, lineage.nearbyYoungling, {
        goal: "protect-young",
        reason: familyPressure ? "protecting-youngling" : "escorting-youngling",
        intent: familyPressure ? "guarding-young" : "escorting-young",
        preferComfort: true,
        speed: slime.speed * 1.02,
        retargetTimer: 0.85,
      })
    ) {
      return;
    }

    if (
      !slime.isLineageLeader &&
      lineage.leader &&
      !lineage.leaderIsSelf &&
      (lineage.leader.target?.goal === "migrate" ||
        lineage.leader.target?.goal === "follow-lineage" ||
        ["leading-migration", "moving-range", "migrating", "holding-route"].includes(lineage.leader.intent)) &&
      chooseLineageEscortTarget(slime, lineage.leader, {
        goal: "follow-lineage",
        reason: "following-lineage-elder",
        intent: slime.ageStage === "youngling" ? "following-elder" : "shadowing-elder",
        preferComfort: slime.behaviorArchetype !== "glider",
        preferIceglassLane: slime.behaviorArchetype === "glider" || Boolean(slime.migration),
        useSurfaceMotion: slime.behaviorArchetype === "glider",
        speed: slime.speed * 1.03,
        retargetTimer: 0.92,
      })
    ) {
      return;
    }

    if (
      slime.isLineageLeader &&
      shouldWildSlimeMigrate(slime) &&
      chooseWildMigrationTarget(slime, {
        intent: "leading-migration",
      })
    ) {
      return;
    }

    if (
      !slime.isLineageLeader &&
      lineage.leader &&
      !lineage.leaderIsSelf &&
      lineage.leaderDistance > (slime.ageStage === "youngling" ? 2.6 : 4.2) &&
      chooseLineageEscortTarget(slime, lineage.leader, {
        goal: "regroup-lineage",
        reason: "reforming-pack",
        intent: "regrouping-lineage",
        preferComfort: familyPressure,
        preferIceglassLane: Boolean(slime.migration),
        useSurfaceMotion: slime.behaviorArchetype === "glider",
        speed: slime.speed,
        retargetTimer: 1.12,
      })
    ) {
      return;
    }

    if (
      !familyPressure &&
      !slime.isLineageLeader &&
      slime.ageStage !== "youngling" &&
      lineage.familyCount >= 2 &&
      lineage.crowdedCount >= 1 &&
      hash2(slime.seed, slime.decisionCount, 789) > 0.46 &&
      chooseLineageSplitTarget(slime, lineage.leader)
    ) {
      return;
    }

    if (shouldWildSlimeMigrate(slime) && chooseWildMigrationTarget(slime)) {
      return;
    }

    if (slime.behaviorArchetype === "hearth") {
      const hearthTile = findBestWildTile(slime, Math.floor(slime.homeX), Math.floor(slime.homeY), 0, 2, {
        preferComfort: true,
        preferLamp: true,
        preferLandmark: true,
        preferLineage: true,
        anchorX: slime.homeX,
        anchorY: slime.homeY,
        anchorDistance: 0.6,
      });

      if (hearthTile) {
        setWildSlimeTarget(slime, {
          ...hearthTile,
          goal: "hearth",
          reason: "holding-shelter",
          linger: 1.2,
          retargetTimer: 1.9 + hash2(slime.seed, slime.decisionCount, 745) * 0.8,
          intent: "keeping-hearth",
        });
        return;
      }
    }

    if (slime.behaviorArchetype === "glider") {
      const glideTile = findBestWildTile(slime, Math.floor(slime.homeX), Math.floor(slime.homeY), 2, 9, {
        allowIce: true,
        surfaceType: "ice",
        preferIce: true,
        preferCrystal: true,
        preferIceglassLane: true,
        preferTracks: true,
        preferLineage: true,
        anchorX: slime.territoryCenterX,
        anchorY: slime.territoryCenterY,
        anchorDistance: Math.min(3.8, (slime.territoryRadius || 6) * 0.34),
      });

      if (glideTile) {
        setWildSlimeTarget(slime, {
          ...glideTile,
          goal: "glide",
          reason: "migration-lane",
          linger: 0.35,
          allowIce: true,
          useSurfaceMotion: true,
          speed: slime.speed * 1.08,
          retargetTimer: 1.4 + hash2(slime.seed, slime.decisionCount, 747) * 0.65,
          intent: "skating",
        });
        return;
      }
    }

    if (slime.behaviorArchetype === "scout") {
      const scoutTile = findBestWildTile(slime, Math.floor(slime.homeX), Math.floor(slime.homeY), 2, 8, {
        preferComfort: warning > 0.2,
        preferLamp: true,
        preferLandmark: true,
        preferHeight: true,
        preferGroup: warning > 0.14,
        preferLineage: true,
        anchorX: slime.homeX,
        anchorY: slime.homeY,
        anchorDistance: 3.2,
      });

      if (scoutTile) {
        setWildSlimeTarget(slime, {
          ...scoutTile,
          goal: warning > 0.14 ? "regroup" : "scout",
          reason: warning > 0.14 ? "warning-ripple" : "range-check",
          linger: 0.55,
          speed: slime.speed * 1.04,
          retargetTimer: 1.35 + hash2(slime.seed, slime.decisionCount, 749) * 0.9,
          intent: warning > 0.14 ? "regrouping" : "ranging",
        });
        return;
      }
    }

    const foragerTile = findBestWildTile(slime, Math.floor(slime.homeX), Math.floor(slime.homeY), 1, 7, {
      allowIce: slime.behaviorArchetype === "forager" && slime.habitatAffinity.ice > 0.4,
      preferComfort: true,
      preferCrystal: true,
      preferLandmark: true,
      preferTracks: true,
      preferIceglassLane: true,
      preferGroup: true,
      preferLineage: true,
      anchorX: slime.homeX,
      anchorY: slime.homeY,
      anchorDistance: 2.6,
    });

    if (foragerTile) {
      setWildSlimeTarget(slime, {
        ...foragerTile,
        goal: "forage",
        reason:
          sampleTrackPresence(foragerTile.x + 0.5, foragerTile.y + 0.5, 2.2, { speciesId: "iceglass" }) > 0.16
            ? "following-iceglass-lane"
            : "basin-forage",
        linger: 0.7,
        allowIce: slime.behaviorArchetype === "forager" && slime.habitatAffinity.ice > 0.4,
        useSurfaceMotion: slime.behaviorArchetype === "glider",
        retargetTimer: 1.5 + hash2(slime.seed, slime.decisionCount, 751) * 0.9,
        intent: "foraging",
      });
      return;
    }

    slime.target = null;
    slime.pauseTimer = 0.4 + hash2(slime.seed, state.time, 753) * 0.5;
    slime.intent = slime.behaviorArchetype === "hearth" ? "keeping-hearth" : "idling";
  }

  function updateApexSlime(slime, dt) {
    const chaseTarget = findNearestSlimeTarget(slime);

    if (chaseTarget && isApexTargetInsideTerritory(slime, chaseTarget.actor)) {
      slime.target = null;
      slime.intent = `chasing-${chaseTarget.name}`;
      const dx = chaseTarget.actor.x - slime.x;
      const dy = chaseTarget.actor.y - slime.y;
      const distance = Math.hypot(dx, dy);

      if (distance > slime.menaceRadius) {
        const dirX = dx / distance;
        const dirY = dy / distance;
        slime.facing = Math.atan2(dirY, dirX);
        const previousX = slime.x;
        const previousY = slime.y;
        const moved = moveActor(slime, dirX * slime.chaseSpeed * dt, dirY * slime.chaseSpeed * dt, {
          avoidProps: true,
          avoidActor: chaseTarget.blocker,
          avoidActorDistance: 0.72,
        });

        if (moved) {
          recordWildSlimeTracks(slime, Math.hypot(slime.x - previousX, slime.y - previousY));
        }

        if (!moved && slime.retargetTimer <= 0) {
          chooseSlimeWanderTarget(slime, 1, 3);
          slime.retargetTimer = 0.35;
          slime.intent = "skittering";
        }
      } else {
        slime.pauseTimer = 0.18 + hash2(slime.seed, state.time, 611) * 0.18;
        slime.intent = `dominating-${chaseTarget.name}`;
      }
      return;
    }

    if (slime.pauseTimer > 0) {
      return;
    }

    if (!slime.target || slime.retargetTimer <= 0) {
      if (!chooseApexPatrolTarget(slime)) {
        chooseSlimeWanderTarget(slime, 1, 4);
      }
    }

    if (slime.target) {
      moveAmbientWildSlime(slime, dt, slime.target.goal === "patrol" ? "patrolling-rim" : "stalking", slime.target.goal === "patrol" ? 0.78 : 0.68);
    }
  }

  function getAmbientArrivalIntent(slime, target, idleIntent) {
    if (target.goal === "follow-lineage" || target.goal === "regroup-lineage" || target.goal === "huddle-lineage") {
      return slime.ageStage === "youngling" ? "huddling-with-kin" : "holding-lineage";
    }
    if (target.goal === "protect-young") {
      return "guarding-young";
    }
    if (target.goal === "split-range") {
      return "watching-range";
    }
    if (slime.behaviorArchetype === "hearth") {
      return "keeping-hearth";
    }
    if (slime.behaviorArchetype === "glider") {
      return target.goal === "migrate" ? "holding-route" : "listening-on-ice";
    }
    if (target.goal === "regroup") {
      return "regrouping";
    }
    if (target.goal === "migrate") {
      return "holding-range";
    }
    if (target.goal === "patrol") {
      return "holding-perimeter";
    }
    if (target.goal === "evade") {
      return "hunkering-down";
    }
    return idleIntent;
  }

  function moveAmbientWildSlime(slime, dt, idleIntent = "roaming", speedScale = 1) {
    if (!slime.target) {
      return;
    }

    const target = slime.target;
    const targetX = slime.target.x + 0.5;
    const targetY = slime.target.y + 0.5;
    const dx = targetX - slime.x;
    const dy = targetY - slime.y;
    const distance = Math.hypot(dx, dy);

    if (distance < (target.arrivalRadius || 0.2)) {
      if (target.goal === "migrate") {
        advanceWildMigration(slime);
      } else if (target.goal === "patrol" && slime.patrolRoute?.waypoints?.length) {
        slime.patrolRoute.index = (slime.patrolRoute.index + 1) % slime.patrolRoute.waypoints.length;
      }
      slime.target = null;
      slime.pauseTimer = target.linger || 0.45;
      slime.intent = getAmbientArrivalIntent(slime, target, idleIntent);
      return;
    }

    const dirX = dx / distance;
    const dirY = dy / distance;
    slime.facing = Math.atan2(dirY, dirX);
    const previousX = slime.x;
    const previousY = slime.y;
    const moved = target.useSurfaceMotion
      ? moveActorOnSurface(slime, dirX, dirY, (target.speed || slime.speed) * speedScale, dt, {
          avoidProps: true,
        })
      : moveActor(slime, dirX * (target.speed || slime.speed) * speedScale * dt, dirY * (target.speed || slime.speed) * speedScale * dt, {
          avoidProps: true,
        });

    if (moved) {
      recordWildSlimeTracks(slime, Math.hypot(slime.x - previousX, slime.y - previousY));
    }

    slime.intent = moved ? target.intent || idleIntent : "hesitating";
    if (!moved) {
      slime.target = null;
      slime.retargetTimer = 0.25;
    }
  }

  function updateAmbientWildSlime(slime, dt) {
    const threat = findNearestWildSlime(slime, slime.sightRange * 0.82);
    const warning = sampleScoutWarningPresence(slime.x, slime.y, 5.8);
    const nearbyComfort = sampleComfortSources(slime.x, slime.y, 5.6);
    const sameLineage = sampleLineagePresence(slime.lineageId, slime.x, slime.y, slime.socialRadius + 1, slime);

    if (slime.behaviorArchetype === "hearth") {
      slime.comfortPulse = clamp(0.56 + nearbyComfort * 0.18 + sameLineage * 0.12, 0.48, 1);
    }

    if (slime.speciesId === "red-ridge" && threat && threat.pressure > 0.18) {
      slime.warningPulse = Math.max(slime.warningPulse, clamp(threat.pressure * 0.62, 0.18, 1));
      slime.warningOrigin = {
        x: threat.slime.x,
        y: threat.slime.y,
      };
      slime.lastThreatAt = state.time;
    }

    if (slime.pauseTimer > 0) {
      updateActorIceDrift(slime, dt, {
        avoidProps: true,
      });

      if (slime.behaviorArchetype === "hearth") {
        slime.intent = nearbyComfort > 0.2 ? "steadying-basin" : "keeping-hearth";
      } else if (slime.behaviorArchetype === "glider") {
        slime.intent = shouldWildSlimeMigrate(slime) ? "waiting-to-migrate" : "listening-on-ice";
      } else if (slime.ageStage === "youngling" && sameLineage > 0.14) {
        slime.intent = "huddling-with-kin";
      } else if (slime.target?.goal === "protect-young") {
        slime.intent = "guarding-young";
      } else if (slime.migration && state.time >= slime.migration.nextShiftAt) {
        slime.intent = "watching-route";
      }
      return;
    }

    if ((threat && threat.pressure > 0.22) || warning > 0.32) {
      slime.target = null;
      slime.retargetTimer = 0;
    }

    if (!slime.target || slime.retargetTimer <= 0) {
      chooseWildSlimeTarget(slime);
    }

    if (slime.target) {
      moveAmbientWildSlime(slime, dt, slime.behaviorArchetype === "scout" ? "ranging" : "roaming", slime.behaviorArchetype === "hearth" ? 0.82 : 1);
    }
  }

  function chooseWandererTarget() {
    chooseLeadSlimeTarget(state.wanderer, state.player.active ? state.player : null, LEAD_SLIME_PROFILES.wanderer);
  }

  function choosePlayerTarget() {
    chooseLeadSlimeTarget(state.player, state.wanderer.active ? state.wanderer : null, LEAD_SLIME_PROFILES.player);
  }

  function chooseLeadSlimeTarget(actor, partner, profile) {
    actor.decisionCount += 1;

    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const nearbyPoints = collectLeadSlimePoints(actor, 20).slice(0, 6);
    const candidates = [];
    const threatCandidate = buildLeadThreatCandidate(actor, partner, profile);

    if (actor.needs.rest < 0.34 && currentTile && currentTile.type !== "ice" && actor.needs.safety > 0.48) {
      actor.target = null;
      actor.pauseTimer = 0.9 + (1 - actor.needs.rest) * 1.3;
      actor.mode = "resting";
      actor.goal = "rest";
      actor.goalReason = "catching-breath";
      actor.relationshipMode = partner ? (Math.hypot(partner.x - actor.x, partner.y - actor.y) < 3.2 ? "paired" : "solo") : "solo";
      actor.intent = "nestling";
      return;
    }

    if (threatCandidate) {
      candidates.push(threatCandidate);
    }
    candidates.push(...buildLeadRelationshipCandidates(actor, partner, profile));
    candidates.push(...buildLeadPoiCandidates(actor, partner, profile, nearbyPoints));

    const iceCandidate = buildLeadIceCandidate(actor, partner, profile);
    if (iceCandidate) {
      candidates.push(iceCandidate);
    }

    const trailCandidate = buildLeadTrailCandidate(actor, partner, profile);
    if (trailCandidate) {
      candidates.push(trailCandidate);
    }

    candidates.sort((left, right) => right.score - left.score);
    const selected = candidates[0];

    if (selected) {
      assignLeadSlimeTarget(actor, selected);
      return;
    }

    actor.target = null;
    actor.pauseTimer = 0.55 + hash2(actor.seed, actor.decisionCount, 619) * 0.45;
    actor.mode = "resting";
    actor.goal = "rest";
    actor.goalReason = "listening";
    actor.relationshipMode = partner ? "paired" : "solo";
    actor.intent = "still";
  }

  function collectLeadSlimePoints(actor, radius) {
    return [...state.world.crystals, ...state.world.landmarks, ...state.world.lamps]
      .map((point) => ({
        ...point,
        distance: Math.hypot(point.x + 0.5 - actor.x, point.y + 0.5 - actor.y),
      }))
      .filter((point) => point.distance <= radius)
      .sort((left, right) => left.distance - right.distance);
  }

  function getLeadRecentVisit(actor, kind, x, y) {
    return actor.recentVisits.find((visit) => visit.kind === kind && visit.x === x && visit.y === y) || null;
  }

  function rememberLeadVisit(actor, kind, x, y, timer = 17.5) {
    if (kind == null || x == null || y == null) {
      return;
    }

    const existing = getLeadRecentVisit(actor, kind, x, y);
    if (existing) {
      existing.timer = Math.max(existing.timer, timer);
      return;
    }

    actor.recentVisits.unshift({ kind, x, y, timer });
    actor.recentVisits.length = Math.min(actor.recentVisits.length, 5);
  }

  function tickLeadSlimeMemory(actor, dt) {
    if (actor.recentVisits.length) {
      actor.recentVisits = actor.recentVisits.filter((visit) => {
        visit.timer -= dt;
        return visit.timer > 0;
      });
    }

    if (actor.threatMemory) {
      actor.threatMemory.timer -= dt;
      actor.threatMemory.pressure = Math.max(0.12, actor.threatMemory.pressure - dt * 0.08);
      if (actor.threatMemory.timer <= 0) {
        actor.threatMemory = null;
      }
    }
  }

  function rememberLeadThreat(actor, threat, source = "apex-sighting") {
    if (!threat) {
      return;
    }

    const slime = threat.slime || threat;
    if (!slime) {
      return;
    }

    const pressure = clamp(
      threat.pressure || (slime.threat || slime.power || 1) / Math.max(0.75, threat.distance || Math.hypot(slime.x - actor.x, slime.y - actor.y)),
      0.18,
      2.6
    );
    const timer = source === "partner-warning" ? 4.8 : 5.8;

    if (actor.threatMemory && Math.hypot(actor.threatMemory.x - slime.x, actor.threatMemory.y - slime.y) < 2.6) {
      actor.threatMemory.x = slime.x;
      actor.threatMemory.y = slime.y;
      actor.threatMemory.pressure = Math.max(actor.threatMemory.pressure, pressure);
      actor.threatMemory.timer = Math.max(actor.threatMemory.timer, timer);
      actor.threatMemory.source = source;
      return;
    }

    actor.threatMemory = {
      x: slime.x,
      y: slime.y,
      pressure,
      timer,
      source,
    };
  }

  function refreshLeadAmbientMemory(actor) {
    const nearbyPoint = findNearbyPointsOfInterest(1.3, actor)[0];
    if (!nearbyPoint) {
      return;
    }

    rememberLeadVisit(actor, nearbyPoint.kind, nearbyPoint.x, nearbyPoint.y, 14);
  }

  function refreshLeadThreatAwareness(actor, partner) {
    const nearbyThreat = findNearestWildSlime(actor, 7.8);
    if (nearbyThreat && nearbyThreat.pressure >= 0.24) {
      rememberLeadThreat(actor, nearbyThreat, "apex-sighting");

      if (partner && partner.active && Math.hypot(partner.x - actor.x, partner.y - actor.y) < 8.2) {
        rememberLeadThreat(
          partner,
          {
            slime: nearbyThreat.slime,
            distance: Math.hypot(nearbyThreat.slime.x - partner.x, nearbyThreat.slime.y - partner.y),
            pressure: Math.max(0.18, nearbyThreat.pressure * 0.82),
          },
          "partner-warning"
        );
      }
      return;
    }

    const scoutWarning = findStrongestScoutWarning(actor, 8.6);
    if (!scoutWarning) {
      return;
    }

    rememberLeadThreat(
      actor,
      {
        slime: {
          x: scoutWarning.slime.warningOrigin.x,
          y: scoutWarning.slime.warningOrigin.y,
          threat: 1.1 + scoutWarning.slime.warningPulse,
        },
        distance: Math.hypot(scoutWarning.slime.warningOrigin.x - actor.x, scoutWarning.slime.warningOrigin.y - actor.y),
        pressure: clamp(scoutWarning.strength * 0.9, 0.18, 1.4),
      },
      "ridge-warning"
    );
  }

  function buildLeadRelationshipCandidates(actor, partner, profile) {
    if (!partner || !partner.active) {
      return [];
    }

    const candidates = [];
    const partnerDistance = Math.hypot(partner.x - actor.x, partner.y - actor.y);

    if (partner.threatMemory && partner.threatMemory.timer > 0.5 && partner.needs.safety < 0.58 && actor.needs.safety > 0.34) {
      const supportTile = findBestLeadWanderTile(
        actor,
        partner,
        profile,
        Math.floor(partner.x),
        Math.floor(partner.y),
        1,
        4,
        actor.seed + actor.decisionCount * 41,
        {
          allowIce: actor.needs.warmth > 0.64 && actor.needs.safety > 0.7,
          preferredPartnerDistance: 1.4,
        }
      );

      if (supportTile) {
        candidates.push({
          score:
            0.54 +
            profile.companionship * 0.58 +
            (1 - partner.needs.safety) * 0.76 +
            Math.max(0, partner.threatMemory.pressure - 0.4) * 0.34 -
            Math.max(0, 0.45 - actor.needs.safety) * 0.42,
          x: supportTile.x,
          y: supportTile.y,
          kind: "support-step",
          goal: "support-partner",
          reason: "partner-alarmed",
          relationshipMode: "protecting",
          retargetTimer: 1.15 + hash2(actor.seed, actor.decisionCount, 699) * 0.75,
          linger: 0.5,
          speed: profile.baseSpeed * 1.04,
          arrivalRadius: 0.3,
        });
      }
    }

    if (partnerDistance > 6.2) {
      const regroupTile = findBestLeadWanderTile(
        actor,
        partner,
        profile,
        Math.floor(partner.x),
        Math.floor(partner.y),
        1,
        4,
        actor.seed + actor.decisionCount * 53,
        {
          allowIce: actor.needs.warmth > 0.62,
          preferredPartnerDistance: 1.8,
        }
      );

      if (regroupTile) {
        candidates.push({
          score: 0.64 + (partnerDistance - 6.2) * 0.16 + (1 - actor.needs.safety) * 0.8 + profile.companionship * 0.46,
          x: regroupTile.x,
          y: regroupTile.y,
          kind: "regroup-step",
          goal: "regroup",
          reason: "partner-gap",
          relationshipMode: "regrouping",
          retargetTimer: 1.35 + hash2(actor.seed, actor.decisionCount, 701) * 0.75,
          linger: 0.45,
          speed: profile.baseSpeed * 1.03,
          arrivalRadius: 0.3,
        });
      }
    }

    if (partner.interest && partner.interest.timer > 0.2 && actor.needs.curiosity > 0.48) {
      const followUp = findBestLeadApproachTile(actor, partner, profile, partner.interest, {
        preferredPartnerDistance: 2.4,
      });

      if (followUp && Math.hypot(partner.interest.x + 0.5 - actor.x, partner.interest.y + 0.5 - actor.y) < 16) {
        candidates.push({
          score:
            0.5 +
            actor.needs.curiosity * 0.7 +
            profile.companionship * 0.42 +
            Math.max(0, 1 - partner.interest.timer / 6) * 0.12,
          x: followUp.x,
          y: followUp.y,
          kind: partner.interest.kind,
          goal: "investigate-partner-find",
          reason: "partner-signal",
          relationshipMode: "investigating-partner-find",
          retargetTimer: 2.4 + hash2(actor.seed, actor.decisionCount, 703) * 1.2,
          linger: 1 + hash2(actor.seed, actor.decisionCount, 705) * 0.8,
          speed: profile.baseSpeed * 0.98,
          focusKind: partner.interest.kind,
          focusX: partner.interest.x,
          focusY: partner.interest.y,
        });
      }
    }

    if (partnerDistance < 2.35 && actor.needs.curiosity > 0.58 && actor.needs.safety > 0.52) {
      const splitTile = findBestLeadWanderTile(
        actor,
        partner,
        profile,
        Math.floor(actor.x),
        Math.floor(actor.y),
        3,
        8,
        actor.seed + actor.decisionCount * 59,
        {
          allowIce: actor.needs.warmth > 0.52 && actor.needs.safety > 0.6,
          preferredPartnerDistance: 4.8,
        }
      );

      if (splitTile) {
        candidates.push({
          score: 0.42 + actor.needs.curiosity * 0.52 + Math.max(0, 2.35 - partnerDistance) * 0.34,
          x: splitTile.x,
          y: splitTile.y,
          kind: "idle-step",
          goal: "split-up",
          reason: "crowded",
          relationshipMode: "scouting",
          retargetTimer: 1.8 + hash2(actor.seed, actor.decisionCount, 707) * 1.1,
          linger: 0.6,
          speed: profile.baseSpeed,
        });
      }
    }

    return candidates;
  }

  function buildLeadPoiCandidates(actor, partner, profile, nearbyPoints) {
    const candidates = [];

    for (const point of nearbyPoints) {
      const approach = findBestLeadApproachTile(actor, partner, profile, point, {
        preferredPartnerDistance: point.kind === "frost-lamp" ? 1.8 : 3,
      });

      if (!approach) {
        continue;
      }

      let score = 0;
      let goal = "investigate";
      let reason = "curious";
      let relationshipMode = "paired";
      let linger = 0.9;
      const recentVisit = getLeadRecentVisit(actor, point.kind, point.x, point.y);

      if (point.kind === "frost-lamp") {
        score = 0.3 + (1 - actor.needs.warmth) * 1.08 + (1 - actor.needs.safety) * 0.54 - point.distance * 0.04;
        goal = "warmth";
        reason = actor.needs.warmth < 0.48 ? "cold" : "uneasy";
        relationshipMode = actor.needs.safety < 0.5 ? "regrouping" : "paired";
        linger = 1.2 + (1 - actor.needs.warmth) * 0.8;
      } else if (point.kind === "blue-crystal") {
        score = 0.36 + actor.needs.curiosity * (0.88 + profile.crystalAffinity) - point.distance * 0.05;
        goal = "investigate";
        reason = "curious";
        linger = 1.15 + actor.needs.curiosity * 0.7;
      } else {
        score = 0.32 + actor.needs.curiosity * (0.74 + profile.shrineAffinity) + (1 - actor.needs.safety) * 0.2 - point.distance * 0.045;
        goal = point.kind === "moon-shrine" ? "investigate" : "warmth";
        reason = point.kind === "moon-shrine" ? "curious" : "seeking-shelter";
        linger = 1 + actor.needs.curiosity * 0.6;
      }

      if (recentVisit) {
        score -= 0.38 + recentVisit.timer * 0.045;
      } else {
        score += 0.06 + actor.needs.curiosity * 0.08;
      }

      if (actor.threatMemory && point.kind === "blue-crystal") {
        score -= 0.18 + actor.threatMemory.pressure * 0.12;
      }

      if (
        actor.interest &&
        actor.interest.kind === point.kind &&
        actor.interest.x === point.x &&
        actor.interest.y === point.y
      ) {
        score -= 0.46 + actor.interest.timer * 0.06;
      }

      if (
        partner &&
        partner.interest &&
        partner.interest.kind === point.kind &&
        partner.interest.x === point.x &&
        partner.interest.y === point.y
      ) {
        score += 0.08 + profile.companionship * 0.12;
        relationshipMode = "investigating-partner-find";
      }

      candidates.push({
        score,
        x: approach.x,
        y: approach.y,
        kind: point.kind,
        goal,
        reason,
        relationshipMode,
        retargetTimer: 2.2 + hash2(actor.seed, actor.decisionCount + point.x + point.y, 709) * 1.9,
        linger,
        speed: point.kind === "frost-lamp" ? profile.baseSpeed * 0.96 : profile.baseSpeed * 1.02,
        focusKind: point.kind,
        focusX: point.x,
        focusY: point.y,
      });
    }

    return candidates;
  }

  function buildLeadThreatCandidate(actor, partner, profile) {
    const liveThreat = findNearestWildSlime(actor, 8.4);
    const rememberedThreat = actor.threatMemory;
    const threat = liveThreat
      ? {
          x: liveThreat.slime.x,
          y: liveThreat.slime.y,
          pressure: clamp(liveThreat.pressure * 0.86, 0.18, 2.4),
          source: "apex-sighting",
        }
      : rememberedThreat
        ? {
            x: rememberedThreat.x,
            y: rememberedThreat.y,
            pressure: rememberedThreat.pressure * clamp(rememberedThreat.timer / 5.8, 0.38, 1),
            source: rememberedThreat.source,
          }
        : null;

    if (!threat) {
      return null;
    }

    if (
      !liveThreat &&
      threat.source === "partner-warning" &&
      partner &&
      partner.active &&
      actor.needs.safety > 0.66 &&
      partner.needs.safety < actor.needs.safety - 0.06
    ) {
      return null;
    }

    if (threat.pressure < 0.3 && actor.needs.safety > 0.56) {
      return null;
    }

    const shelterPoints = [...state.world.lamps, ...state.world.landmarks]
      .map((point) => ({
        ...point,
        distance: Math.hypot(point.x + 0.5 - actor.x, point.y + 0.5 - actor.y),
        threatDistance: Math.hypot(point.x + 0.5 - threat.x, point.y + 0.5 - threat.y),
      }))
      .filter((point) => point.distance <= 15 && point.threatDistance > 2.8)
      .sort((left, right) => left.distance - right.distance)
      .slice(0, 4);

    let bestCandidate = null;
    const actorThreatDistance = Math.hypot(actor.x - threat.x, actor.y - threat.y);

    for (const point of shelterPoints) {
      const approach = findBestLeadApproachTile(actor, partner, profile, point, {
        preferredPartnerDistance: partner && partner.threatMemory ? 2.2 : null,
      });

      if (!approach) {
        continue;
      }

      const score =
        0.72 +
        threat.pressure * 1.16 +
        (1 - actor.needs.safety) * 0.94 +
        (point.kind === "frost-lamp" ? 0.24 + (1 - actor.needs.warmth) * 0.2 : 0.12) +
        Math.max(0, point.threatDistance - actorThreatDistance) * 0.05;

      if (!bestCandidate || score > bestCandidate.score) {
        bestCandidate = {
          score,
          x: approach.x,
          y: approach.y,
          kind: point.kind,
          goal: "evade",
          reason: point.kind === "frost-lamp" ? "cold-under-pressure" : threat.source === "partner-warning" ? "partner-warning" : "apex-pressure",
          relationshipMode: partner && partner.active ? (Math.hypot(partner.x - actor.x, partner.y - actor.y) > 4.4 ? "warning-partner" : "paired") : "solo",
          retargetTimer: 1 + hash2(actor.seed, actor.decisionCount, 725) * 0.8,
          linger: 0.85,
          speed: profile.baseSpeed * 1.12,
          arrivalRadius: 0.28,
          focusKind: point.kind,
          focusX: point.x,
          focusY: point.y,
        };
      }
    }

    const escapeTile = findBestLeadEscapeTile(actor, partner, profile, threat);
    if (escapeTile) {
      const fallback = {
        score: 0.62 + threat.pressure * 1.08 + (1 - actor.needs.safety) * 0.88,
        x: escapeTile.x,
        y: escapeTile.y,
        kind: "idle-step",
        goal: "evade",
        reason: threat.source === "partner-warning" ? "partner-warning" : "apex-pressure",
        relationshipMode: partner && partner.active ? "warning-partner" : "solo",
        retargetTimer: 0.95 + hash2(actor.seed, actor.decisionCount, 727) * 0.7,
        linger: 0.4,
        speed: profile.baseSpeed * 1.14,
      };

      if (!bestCandidate || fallback.score > bestCandidate.score) {
        bestCandidate = fallback;
      }
    }

    return bestCandidate;
  }

  function buildLeadIceCandidate(actor, partner, profile) {
    if (actor.needs.warmth < 0.5 || actor.needs.safety < 0.54) {
      return null;
    }

    const slideSpot = findBestLeadWanderTile(
      actor,
      partner,
      profile,
      Math.floor(actor.x),
      Math.floor(actor.y),
      2,
      8,
      actor.seed + actor.decisionCount * 61,
      {
        allowIce: true,
        surfaceType: "ice",
        preferIce: true,
        preferredPartnerDistance: partner ? 3.8 : null,
      }
    );

    if (!slideSpot) {
      return null;
    }

    return {
      score: actor.needs.curiosity * 0.38 + profile.iceAffinity * 0.88 + actor.needs.rest * 0.18,
      x: slideSpot.x,
      y: slideSpot.y,
      kind: "frozen-lake",
      goal: "glide",
      reason: "playful",
      relationshipMode: partner ? "scouting" : "solo",
      retargetTimer: 1.5 + hash2(actor.seed, actor.decisionCount, 711) * 1.2,
      linger: 0.45,
      speed: profile.baseSpeed * 1.08,
      allowIce: true,
    };
  }

  function buildLeadTrailCandidate(actor, partner, profile) {
    const nearbyIceglass = state.world.slimes
      .map((slime) => ({
        slime,
        distance: Math.hypot(slime.x - actor.x, slime.y - actor.y),
      }))
      .filter((entry) => entry.slime.speciesId === "iceglass" && entry.distance <= 12)
      .sort((left, right) => left.distance - right.distance)[0];

    if (nearbyIceglass && actor.needs.curiosity > 0.42) {
      const guideTile = findBestLeadWanderTile(
        actor,
        partner,
        profile,
        Math.floor(nearbyIceglass.slime.x),
        Math.floor(nearbyIceglass.slime.y),
        1,
        3,
        actor.seed + actor.decisionCount * 63,
        {
          allowIce: true,
          preferIce: true,
          preferredPartnerDistance: partner ? 3.6 : null,
        }
      );

      if (guideTile) {
        return {
          score: 0.34 + actor.needs.curiosity * 0.46 + Math.max(0, 1 - nearbyIceglass.distance / 12) * 0.28,
          x: guideTile.x,
          y: guideTile.y,
          kind: "iceglass-lane",
          goal: "trail",
          reason: "following-iceglass-lane",
          relationshipMode: partner ? (Math.hypot(partner.x - actor.x, partner.y - actor.y) < 3 ? "scouting" : "paired") : "solo",
          retargetTimer: 1.55 + hash2(actor.seed, actor.decisionCount, 717) * 1.1,
          linger: 0.45,
          speed: profile.baseSpeed * 1.04,
          allowIce: true,
          focusKind: "iceglass-lane",
          focusX: Math.floor(nearbyIceglass.slime.x),
          focusY: Math.floor(nearbyIceglass.slime.y),
        };
      }
    }

    const fallback = findBestLeadWanderTile(
      actor,
      partner,
      profile,
      Math.floor(actor.x),
      Math.floor(actor.y),
      2 + Math.floor(hash2(actor.seed, actor.decisionCount, 713) * 2),
      7 + Math.floor(hash2(actor.seed, actor.decisionCount, 719) * 4),
      actor.seed + actor.decisionCount * 67,
      {
        allowIce: actor.needs.warmth > 0.62 && actor.needs.safety > 0.68,
        preferredPartnerDistance: partner ? 3.6 : null,
      }
    );

    if (!fallback) {
      return null;
    }

    const iceglassTrail = sampleTrackPresence(fallback.x + 0.5, fallback.y + 0.5, 2.2, { speciesId: "iceglass" });

    return {
      score: 0.22 + actor.needs.curiosity * 0.34 + actor.needs.rest * 0.16 + iceglassTrail * 0.34,
      x: fallback.x,
      y: fallback.y,
      kind: iceglassTrail > 0.16 ? "iceglass-lane" : "idle-step",
      goal: "trail",
      reason:
        iceglassTrail > 0.16
          ? "following-iceglass-lane"
          : sampleTrackPresence(fallback.x + 0.5, fallback.y + 0.5, 1.7) > 0.18
            ? "trail-reading"
            : "looking-around",
      relationshipMode: partner ? (Math.hypot(partner.x - actor.x, partner.y - actor.y) < 3 ? "scouting" : "paired") : "solo",
      retargetTimer: 1.85 + hash2(actor.seed, actor.decisionCount, 721) * 1.45,
      linger: 0.55 + (1 - actor.needs.rest) * 0.25,
      speed: profile.baseSpeed,
    };
  }

  function assignLeadSlimeTarget(actor, candidate) {
    actor.target = {
      x: candidate.x,
      y: candidate.y,
      kind: candidate.kind,
      goal: candidate.goal,
      reason: candidate.reason,
      linger: candidate.linger,
      speed: candidate.speed,
      allowIce: candidate.allowIce,
      arrivalRadius: candidate.arrivalRadius,
      focusKind: candidate.focusKind,
      focusX: candidate.focusX,
      focusY: candidate.focusY,
    };
    actor.retargetTimer = candidate.retargetTimer;
    actor.mode = "wandering";
    actor.goal = candidate.goal;
    actor.goalReason = candidate.reason;
    actor.relationshipMode = candidate.relationshipMode;
    actor.intent = describeLeadSlimeIntent(candidate.goal, candidate.kind);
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

  function isApexSlime(slime) {
    return Boolean(slime && slime.behaviorArchetype === "apex");
  }

  function isComfortSlime(slime) {
    return Boolean(slime && slime.behaviorArchetype === "hearth");
  }

  function getNearbyWildSlimes(origin, radius, predicate = null) {
    return state.world.slimes
      .filter((slime) => slime.active && slime !== origin)
      .map((slime) => ({
        slime,
        distance: Math.hypot(slime.x - origin.x, slime.y - origin.y),
      }))
      .filter((entry) => entry.distance <= radius && (!predicate || predicate(entry.slime, entry.distance)))
      .sort((left, right) => left.distance - right.distance);
  }

  function findNearestSlimeTarget(slime) {
    const candidates = [
      state.player.active ? { actor: state.player, name: state.player.label, weight: 0.24 } : null,
      state.wanderer.active ? { actor: state.wanderer, name: state.wanderer.label, weight: 0.24 } : null,
      ...state.world.slimes
        .filter((other) => other !== slime && other.active && !isApexSlime(other))
        .map((other) => ({
          actor: other,
          name: other.title,
          weight: other.isLead ? 0.2 : 0,
        })),
    ]
      .filter(Boolean)
      .map((entry) => ({
        ...entry,
        distance: Math.hypot(entry.actor.x - slime.x, entry.actor.y - slime.y),
      }))
      .filter((entry) => entry.distance <= slime.sightRange)
      .sort((left, right) => left.distance - left.weight - (right.distance - right.weight));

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
      if (distanceToActor < (options.avoidActorDistance ?? 0.8)) {
        return false;
      }
    }

    actor.x = nextX;
    actor.y = nextY;
    return true;
  }

  function moveActorOnSurface(actor, dirX, dirY, speed, dt, options = {}) {
    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const nextTile = getTile(Math.floor(clamp(actor.x + dirX * 0.8, 1, WORLD_SIZE - 2)), Math.floor(clamp(actor.y + dirY * 0.8, 1, WORLD_SIZE - 2)));
    const icySurface = (currentTile && currentTile.type === "ice") || (nextTile && nextTile.type === "ice");
    const traction = icySurface ? 0.18 : 0.72;

    actor.driftX += (dirX * speed - actor.driftX) * traction;
    actor.driftY += (dirY * speed - actor.driftY) * traction;

    const slideBoost =
      currentTile && currentTile.type === "ice"
        ? currentTile.iceFeature === "frozenLake"
          ? 1.58
          : currentTile.iceFeature === "frozenRiver"
            ? 1.38
            : 1.24
        : nextTile && nextTile.type === "ice"
          ? 1.22
          : 1;

    const moved = moveActor(actor, actor.driftX * slideBoost * dt, actor.driftY * slideBoost * dt, options);
    if (!moved) {
      actor.driftX *= icySurface ? 0.55 : 0.2;
      actor.driftY *= icySurface ? 0.55 : 0.2;
      return false;
    }

    if (!icySurface) {
      actor.driftX *= 0.42;
      actor.driftY *= 0.42;
    }

    if (Math.hypot(actor.driftX, actor.driftY) > 0.04) {
      actor.facing = Math.atan2(actor.driftY, actor.driftX);
    }

    return true;
  }

  function updateActorIceDrift(actor, dt, options = {}) {
    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    if (!currentTile || currentTile.type !== "ice") {
      actor.driftX *= 0.25;
      actor.driftY *= 0.25;
      return false;
    }

    const driftMagnitude = Math.hypot(actor.driftX, actor.driftY);
    if (driftMagnitude < 0.06) {
      actor.driftX *= 0.7;
      actor.driftY *= 0.7;
      return false;
    }

    const slideBoost = currentTile.iceFeature === "frozenLake" ? 1.46 : currentTile.iceFeature === "frozenRiver" ? 1.28 : 1.18;
    const moved = moveActor(actor, actor.driftX * slideBoost * dt, actor.driftY * slideBoost * dt, options);

    if (!moved) {
      actor.driftX *= 0.45;
      actor.driftY *= 0.45;
      return false;
    }

    actor.driftX *= 0.93;
    actor.driftY *= 0.93;

    if (Math.hypot(actor.driftX, actor.driftY) > 0.04) {
      actor.facing = Math.atan2(actor.driftY, actor.driftX);
    }

    return true;
  }

  function isActorSliding(actor) {
    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    return Boolean(currentTile && currentTile.type === "ice" && Math.hypot(actor.driftX || 0, actor.driftY || 0) > 0.12);
  }

  function samplePointPresence(points, x, y, radius) {
    let presence = 0;

    for (const point of points) {
      const distance = Math.hypot(point.x + 0.5 - x, point.y + 0.5 - y);
      if (distance >= radius) {
        continue;
      }

      const influence = 1 - distance / radius;
      presence += influence * influence;
    }

    return clamp(presence, 0, 1);
  }

  function sampleTrackPresence(x, y, radius, options = {}) {
    let presence = 0;

    for (const track of state.tracks) {
      if (options.kind && track.kind !== options.kind) {
        continue;
      }
      if (options.speciesId && track.speciesId !== options.speciesId) {
        continue;
      }

      const distance = Math.hypot(track.x - x, track.y - y);
      if (distance >= radius) {
        continue;
      }

      const freshness = 1 - track.age / track.maxAge;
      presence += (1 - distance / radius) * Math.max(0.2, freshness) * (track.trailStrength || 1);
    }

    return clamp(presence * 0.42, 0, 1);
  }

  function sampleWildThreat(x, y, radius) {
    let threat = 0;

    for (const slime of state.world.slimes) {
      if (!isApexSlime(slime)) {
        continue;
      }

      const distance = Math.hypot(slime.x - x, slime.y - y);
      if (distance >= radius) {
        continue;
      }

      const influence = 1 - distance / radius;
      const menace = slime.intent.startsWith("chasing") || slime.intent.startsWith("dominating") ? 1.24 : 0.78;
      threat += influence * menace * (slime.threat || slime.power || 1);
    }

    return clamp(threat, 0, 1);
  }

  function sampleComfortSources(x, y, radius) {
    const lampComfort = samplePointPresence(state.world.lamps, x, y, radius) * 0.74;
    const landmarkComfort = samplePointPresence(state.world.landmarks, x, y, radius + 0.8) * 0.34;
    const lanternComfort = state.world.slimes.reduce((sum, slime) => {
      if (!isComfortSlime(slime)) {
        return sum;
      }
      const distance = Math.hypot(slime.x - x, slime.y - y);
      if (distance >= radius) {
        return sum;
      }
      const influence = 1 - distance / radius;
      return sum + influence * (slime.comfortPulse || slime.comfortValue || 0.4);
    }, 0);

    return clamp(lampComfort + landmarkComfort + lanternComfort, 0, 1.25);
  }

  function sampleScoutWarningPresence(x, y, radius) {
    let warning = 0;

    for (const slime of state.world.slimes) {
      if (slime.speciesId !== "red-ridge" || !slime.warningPulse) {
        continue;
      }

      const distance = Math.hypot(slime.x - x, slime.y - y);
      if (distance >= radius) {
        continue;
      }

      warning += (1 - distance / radius) * slime.warningPulse;
    }

    return clamp(warning, 0, 1.2);
  }

  function findStrongestScoutWarning(actor, radius) {
    let strongest = null;

    for (const slime of state.world.slimes) {
      if (slime.speciesId !== "red-ridge" || !slime.warningPulse || !slime.warningOrigin) {
        continue;
      }

      const distance = Math.hypot(slime.x - actor.x, slime.y - actor.y);
      if (distance > radius) {
        continue;
      }

      const strength = slime.warningPulse / Math.max(0.6, distance);
      if (!strongest || strength > strongest.strength) {
        strongest = { slime, distance, strength };
      }
    }

    return strongest;
  }

  function findNearestWildSlime(actor, radius, options = {}) {
    let closest = null;

    for (const slime of state.world.slimes) {
      if (!options.includeAll && !isApexSlime(slime)) {
        continue;
      }
      if (options.speciesId && slime.speciesId !== options.speciesId) {
        continue;
      }
      if (options.excludeSpeciesId && slime.speciesId === options.excludeSpeciesId) {
        continue;
      }

      const distance = Math.hypot(slime.x - actor.x, slime.y - actor.y);
      if (distance > radius) {
        continue;
      }
      const pressure = (slime.threat || slime.power || 1) / Math.max(0.5, distance);
      if (!closest || pressure > closest.pressure) {
        closest = { slime, distance, pressure };
      }
    }

    return closest;
  }

  function scoreLeadTile(actor, partner, profile, tile, options = {}) {
    const originTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const worldX = tile.x + 0.5;
    const worldY = tile.y + 0.5;
    const distanceFromActor = Math.hypot(worldX - actor.x, worldY - actor.y);
    const slopePenalty = originTile ? Math.abs(tile.height - originTile.height) * (1.3 + (1 - actor.needs.safety) * 1.7) : 0;
    const lampComfort = samplePointPresence(state.world.lamps, worldX, worldY, 4.8) * ((1 - actor.needs.warmth) * 2.1 + 0.16);
    const shrineComfort = samplePointPresence(state.world.landmarks, worldX, worldY, 5.5) * (actor.needs.curiosity * 0.44 + (1 - actor.needs.safety) * 0.18);
    const ecologicalComfort = sampleComfortSources(worldX, worldY, 5.4) * ((1 - actor.needs.warmth) * 0.48 + (1 - actor.needs.safety) * 0.34);
    const trailComfort = sampleTrackPresence(worldX, worldY, 1.8) * (0.62 + actor.needs.safety * 0.48);
    const iceglassTrailComfort = sampleTrackPresence(worldX, worldY, 2.1, { speciesId: "iceglass" }) * (0.5 + actor.needs.curiosity * 0.72);
    const threatPenalty = sampleWildThreat(worldX, worldY, 6.4) * (2.35 + profile.caution * 0.82 + (1 - actor.needs.safety) * 1.5);
    const warningPenalty = sampleScoutWarningPresence(worldX, worldY, 5.8) * (0.64 + (1 - actor.needs.safety) * 0.6);
    const rememberedThreatPenalty = actor.threatMemory
      ? clamp((1 - Math.hypot(worldX - actor.threatMemory.x, worldY - actor.threatMemory.y) / 7.2) * actor.threatMemory.pressure, 0, 1.2) *
        (0.58 + (1 - actor.needs.safety) * 0.52)
      : 0;
    const stonePenalty = tile.type === "stone" ? 0.28 + (1 - actor.needs.rest) * 0.22 : 0;
    const icePenalty =
      tile.type === "ice"
        ? options.preferIce
          ? -0.48 - profile.iceAffinity * 0.18
          : (1 - actor.needs.warmth) * 1.75 + (1 - actor.needs.safety) * 1.2 - profile.iceAffinity * 0.36
        : 0;
    const recentVisitPenalty = actor.recentVisits.reduce((sum, visit) => {
      const distance = Math.hypot(worldX - (visit.x + 0.5), worldY - (visit.y + 0.5));
      if (distance >= 3.4) {
        return sum;
      }
      return sum + (1 - distance / 3.4) * Math.max(0.12, visit.timer / 20) * 0.44;
    }, 0);
    const partnerPenalty =
      partner && options.preferredPartnerDistance != null
        ? Math.abs(Math.hypot(worldX - partner.x, worldY - partner.y) - options.preferredPartnerDistance) * 0.16
        : 0;
    const poiBias = options.poiBias || 0;
    const randomJitter = hash2(tile.x + (options.seed || 0), tile.y - (options.seed || 0), 727) * 0.18;

    return (
      distanceFromActor * 0.14 +
      slopePenalty +
      threatPenalty +
      warningPenalty +
      rememberedThreatPenalty +
      stonePenalty +
      recentVisitPenalty +
      partnerPenalty +
      icePenalty -
      lampComfort -
      ecologicalComfort -
      shrineComfort -
      trailComfort -
      iceglassTrailComfort -
      poiBias +
      randomJitter
    );
  }

  function findBestLeadApproachTile(actor, partner, profile, point, options = {}) {
    let best = null;

    for (let radius = 1; radius <= 2; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(point.x + offsetX, point.y + offsetY);
          if (!isWalkableTile(tile, true, actor.needs.warmth > 0.58 || point.kind === "frost-lamp")) {
            continue;
          }

          const score = scoreLeadTile(actor, partner, profile, tile, {
            seed: actor.seed + actor.decisionCount * 11 + point.x * 3 + point.y,
            preferIce: point.kind === "blue-crystal" && profile.iceAffinity > 0.28,
            preferredPartnerDistance: options.preferredPartnerDistance,
            poiBias: point.kind === "frost-lamp" ? 0.32 : 0.2,
          });

          if (!best || score < best.score) {
            best = { x: tile.x, y: tile.y, score };
          }
        }
      }
    }

    return best;
  }

  function findBestLeadWanderTile(actor, partner, profile, centerX, centerY, minRadius, maxRadius, seed, options = {}) {
    let best = null;

    for (let radius = minRadius; radius <= maxRadius; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(centerX + offsetX, centerY + offsetY);
          if (!isWalkableTile(tile, true, options.allowIce)) {
            continue;
          }
          if (options.surfaceType && tile.type !== options.surfaceType) {
            continue;
          }

          const score = scoreLeadTile(actor, partner, profile, tile, {
            seed,
            preferIce: options.preferIce,
            preferredPartnerDistance: options.preferredPartnerDistance,
          });

          if (!best || score < best.score) {
            best = { x: tile.x, y: tile.y, score };
          }
        }
      }
    }

    return best;
  }

  function findBestLeadEscapeTile(actor, partner, profile, threat, options = {}) {
    let best = null;
    const currentThreatDistance = Math.hypot(actor.x - threat.x, actor.y - threat.y);

    for (let radius = 2; radius <= 8; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(Math.floor(actor.x) + offsetX, Math.floor(actor.y) + offsetY);
          if (!isWalkableTile(tile, true, options.allowIce)) {
            continue;
          }

          const worldX = tile.x + 0.5;
          const worldY = tile.y + 0.5;
          const threatDistance = Math.hypot(worldX - threat.x, worldY - threat.y);
          if (radius < 5 && threatDistance <= currentThreatDistance + 0.4) {
            continue;
          }

          const lampCover = samplePointPresence(state.world.lamps, worldX, worldY, 4.8);
          const shrineCover = samplePointPresence(state.world.landmarks, worldX, worldY, 5.4);
          const escapeBias = Math.max(0, threatDistance - currentThreatDistance) * 0.54 + lampCover * 0.4 + shrineCover * 0.22;
          const score =
            scoreLeadTile(actor, partner, profile, tile, {
              seed: actor.seed + actor.decisionCount * 73,
              preferredPartnerDistance: partner && partner.threatMemory ? 2.1 : null,
            }) - escapeBias;

          if (!best || score < best.score) {
            best = { x: tile.x, y: tile.y, score };
          }
        }
      }
    }

    return best;
  }

  function chooseLeadMoveDirection(actor, partner, profile, dirX, dirY, target) {
    const originAngle = Math.atan2(dirY, dirX);
    const angles = [0, -0.55, 0.55, -1.05, 1.05];
    let best = { x: dirX, y: dirY, score: Number.POSITIVE_INFINITY };

    for (const angle of angles) {
      const nextDirX = Math.cos(originAngle + angle);
      const nextDirY = Math.sin(originAngle + angle);
      const tile = getTile(
        Math.floor(clamp(actor.x + nextDirX * 0.9, 1, WORLD_SIZE - 2)),
        Math.floor(clamp(actor.y + nextDirY * 0.9, 1, WORLD_SIZE - 2))
      );

      if (!tile) {
        continue;
      }

      const score =
        scoreLeadTile(actor, partner, profile, tile, {
          seed: actor.seed + actor.decisionCount * 13,
          preferIce: Boolean(target.allowIce),
          preferredPartnerDistance:
            target.goal === "regroup"
              ? 1.8
              : target.goal === "support-partner"
                ? 1.4
                : target.goal === "split-up"
                  ? 4.6
                  : target.goal === "trail"
                    ? 3.6
                    : target.goal === "evade" && partner
                      ? 2.2
                      : null,
          poiBias: target.goal === "warmth" || target.goal === "investigate" || target.goal === "investigate-partner-find" ? 0.14 : 0,
        }) + Math.abs(angle) * 0.46;

      if (score < best.score) {
        best = { x: nextDirX, y: nextDirY, score };
      }
    }

    return best;
  }

  function updateLeadSlimeNeeds(actor, partner, profile, dt) {
    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    const nearbyLamp = findClosestPoint(state.world.lamps, actor, 6);
    const nearbyShrine = findClosestPoint(state.world.landmarks, actor, 7.5);
    const nearbyCrystal = findClosestPoint(state.world.crystals, actor, 7.5);
    const nearbyThreat = findNearestWildSlime(actor, 6.4);
    const nearbyWarning = sampleScoutWarningPresence(actor.x, actor.y, 5.8);
    const nearbyComfort = sampleComfortSources(actor.x, actor.y, 5.8);
    const iceglassTrail = sampleTrackPresence(actor.x, actor.y, 2.1, { speciesId: "iceglass" });
    const rememberedThreat = actor.threatMemory ? clamp(actor.threatMemory.pressure * clamp(actor.threatMemory.timer / 5.8, 0.24, 1), 0, 0.74) : 0;
    const partnerDistance = partner && partner.active ? Math.hypot(partner.x - actor.x, partner.y - actor.y) : Number.POSITIVE_INFINITY;
    const lampBonus = nearbyLamp ? (1 - nearbyLamp.distance / 6) * 0.4 : 0;
    const shrineBonus = nearbyShrine ? (1 - nearbyShrine.distance / 7.5) * 0.16 : 0;
    const crystalPull = nearbyCrystal ? (1 - nearbyCrystal.distance / 7.5) * 0.18 : 0;
    const threatPenalty = nearbyThreat ? clamp((1 - nearbyThreat.distance / 6.4) * 0.34 * (nearbyThreat.slime.threat || nearbyThreat.slime.power || 1), 0, 0.92) : 0;
    const partnerBonus = Number.isFinite(partnerDistance) ? clamp((5.8 - partnerDistance) / 5.8, 0, 1) * 0.2 : 0;
    const movingStrain = Math.min(0.26, Math.hypot(actor.driftX, actor.driftY) * 0.08) + (actor.target ? 0.08 : 0);

    const warmthTarget = clamp(
      0.5 +
        profile.warmthBias +
        lampBonus +
        shrineBonus +
        nearbyComfort * 0.2 -
        Math.abs(state.wind) * 0.05 -
        (currentTile && currentTile.type === "ice" ? 0.18 : 0) -
        threatPenalty * 0.12,
      0.08,
      1
    );
    const safetyTarget = clamp(
      0.58 +
        profile.caution * 0.24 +
        lampBonus * 0.36 +
        nearbyComfort * 0.22 +
        partnerBonus -
        threatPenalty * 0.82 -
        nearbyWarning * 0.22 -
        rememberedThreat * 0.28 -
        (currentTile && currentTile.type === "ice" ? 0.12 : 0) -
        Math.abs(state.wind) * 0.04,
      0.08,
      1
    );
    const restTarget = clamp(
      (actor.pauseTimer > 0 ? 0.92 : 0.58) - movingStrain - rememberedThreat * 0.08 + (currentTile && currentTile.type === "snow" ? 0.06 : 0),
      0.08,
      1
    );
    const curiosityTarget = clamp(
      0.36 +
        profile.curiosityBias +
        crystalPull +
        iceglassTrail * 0.18 +
        (nearbyShrine ? 0.14 : 0) +
        Math.max(0, actor.needs.rest - 0.44) * 0.22 +
        (partner && partner.interest ? 0.12 : 0) -
        rememberedThreat * 0.16 -
        (actor.pauseTimer > 0 && actor.goal === "investigate" ? 0.18 : 0),
      0.08,
      1
    );

    actor.needs.warmth += (warmthTarget - actor.needs.warmth) * Math.min(1, dt * 0.95);
    actor.needs.safety += (safetyTarget - actor.needs.safety) * Math.min(1, dt * 0.85);
    actor.needs.rest += (restTarget - actor.needs.rest) * Math.min(1, dt * 0.75);
    actor.needs.curiosity += (curiosityTarget - actor.needs.curiosity) * Math.min(1, dt * 0.6);
  }

  function tickLeadSlimeInterest(actor, dt) {
    if (!actor.interest) {
      return;
    }

    actor.interest.timer -= dt;
    if (actor.interest.timer <= 0) {
      actor.interest = null;
    }
  }

  function noteLeadSlimeInterest(actor, target, partner) {
    const shouldTrackInterest =
      target.goal === "investigate" || target.goal === "investigate-partner-find" || target.goal === "warmth";

    if (shouldTrackInterest && target.focusKind != null && target.focusX != null && target.focusY != null) {
      const sameInterest =
        actor.interest &&
        actor.interest.kind === target.focusKind &&
        actor.interest.x === target.focusX &&
        actor.interest.y === target.focusY;

      actor.interest = {
        kind: target.focusKind,
        x: target.focusX,
        y: target.focusY,
        timer: sameInterest ? actor.interest.timer : 6.2,
      };
    }

    rememberLeadVisit(actor, target.focusKind || target.kind, target.focusX ?? target.x, target.focusY ?? target.y);

    if (target.goal === "warmth") {
      actor.needs.warmth = clamp(actor.needs.warmth + 0.16, 0, 1);
      actor.needs.safety = clamp(actor.needs.safety + 0.08, 0, 1);
    } else if (target.goal === "rest") {
      actor.needs.rest = clamp(actor.needs.rest + 0.18, 0, 1);
    } else if (target.goal === "regroup") {
      actor.needs.safety = clamp(actor.needs.safety + 0.12, 0, 1);
    } else if (target.goal === "evade") {
      actor.needs.safety = clamp(actor.needs.safety + 0.18, 0, 1);
      actor.needs.warmth = clamp(actor.needs.warmth + 0.06, 0, 1);
    } else if (target.goal === "support-partner") {
      actor.needs.safety = clamp(actor.needs.safety + 0.1, 0, 1);
      if (partner && partner.active && Math.hypot(partner.x - actor.x, partner.y - actor.y) < 2.6) {
        partner.needs.safety = clamp(partner.needs.safety + 0.14, 0, 1);
      }
    } else if (target.goal === "investigate" || target.goal === "investigate-partner-find") {
      actor.needs.curiosity = clamp(actor.needs.curiosity - 0.2, 0, 1);
    }
  }

  function updateLeadSlimeLantern(actor, profile, dt) {
    const nearbyCrystal = findClosestPoint(state.world.crystals, actor, 6.5);
    const nearbyLamp = findClosestPoint(state.world.lamps, actor, 5.8);
    const crystalGlow = nearbyCrystal ? 0.14 + (1 - nearbyCrystal.distance / 6.5) * 0.22 : 0;
    const lampGlow = nearbyLamp ? 0.16 + (1 - nearbyLamp.distance / 5.8) * 0.28 : 0;
    const goalGlow = actor.goal === "warmth" ? 0.18 : actor.goal === "investigate" ? 0.12 : 0.08;
    const lanternTarget = Math.max(goalGlow + profile.warmthBias * 0.08, crystalGlow, lampGlow);
    actor.lantern += (lanternTarget - actor.lantern) * Math.min(1, dt * 4);
  }

  function getLeadSlimeMoveSpeed(actor, target, profile) {
    if (target.goal === "evade") {
      return profile.baseSpeed * 1.14;
    }
    if (target.goal === "regroup") {
      return profile.baseSpeed * 1.06;
    }
    if (target.goal === "support-partner") {
      return profile.baseSpeed * 1.08;
    }
    if (target.goal === "warmth") {
      return profile.baseSpeed * 0.96;
    }
    if (target.goal === "investigate-partner-find") {
      return profile.baseSpeed * 1.02;
    }
    if (target.allowIce) {
      return profile.baseSpeed * 1.08;
    }
    return target.kind === "blue-crystal" ? profile.baseSpeed * 0.94 : profile.baseSpeed;
  }

  function getLeadSlimePauseDuration(actor, target, profile) {
    if (target.goal === "evade") {
      return 0.82 + (1 - actor.needs.safety) * 0.58;
    }
    if (target.goal === "warmth") {
      return 1.1 + (1 - actor.needs.warmth) * 1.2;
    }
    if (target.goal === "investigate" || target.goal === "investigate-partner-find") {
      return 0.95 + actor.needs.curiosity * 0.8;
    }
    if (target.goal === "regroup") {
      return 0.55 + profile.companionship * 0.5;
    }
    if (target.goal === "support-partner") {
      return 0.45 + profile.companionship * 0.35;
    }
    if (target.goal === "trail") {
      return 0.45 + (1 - actor.needs.rest) * 0.28;
    }
    return 0.55;
  }

  function describeLeadSlimeIntent(goal, kind) {
    if (goal === "evade") {
      return "evading";
    }
    if (goal === "warmth") {
      return "warming";
    }
    if (goal === "regroup") {
      return "closing-the-gap";
    }
    if (goal === "support-partner") {
      return "guarding";
    }
    if (goal === "split-up") {
      return "scouting";
    }
    if (goal === "investigate-partner-find") {
      return "checking-partner-lead";
    }
    if (goal === "trail") {
      return "trail-reading";
    }
    if (goal === "glide") {
      return "gliding";
    }
    return kind === "idle-step" ? "strolling" : `seeking-${kind}`;
  }

  function describeLeadSlimeTravel(actor, target, surfaceTile) {
    if (surfaceTile && surfaceTile.type === "ice") {
      return "gliding";
    }
    return describeLeadSlimeIntent(target.goal, target.kind);
  }

  function describeLeadSlimeArrival(actor, target) {
    if (target.goal === "evade") {
      return target.kind === "frost-lamp" ? "hunkering-down" : "settling-by-cover";
    }
    if (target.goal === "warmth") {
      return target.kind === "frost-lamp" ? "thawing-out" : "settling-by-cover";
    }
    if (target.goal === "regroup") {
      return "reunited";
    }
    if (target.goal === "support-partner") {
      return "keeping-close";
    }
    if (target.goal === "split-up") {
      return "scouting";
    }
    if (target.goal === "investigate-partner-find") {
      return `observing-${target.kind}`;
    }
    if (target.goal === "trail") {
      return "listening";
    }
    if (target.goal === "glide") {
      return "gliding";
    }
    return target.kind === "idle-step" ? "listening" : `observing-${target.kind}`;
  }

  function getActiveAmbientActors() {
    const actors = [];
    if (state.player.active) {
      actors.push(state.player);
    }
    if (state.wanderer.active) {
      actors.push(state.wanderer);
    }
    if (state.world?.npcs?.length) {
      actors.push(...state.world.npcs.filter((npc) => npc.active));
    }
    return actors;
  }

  function sampleActorPresence(x, y, radius, actors) {
    let presence = 0;

    for (const actor of actors) {
      const distance = Math.hypot(actor.x - x, actor.y - y);
      if (distance >= radius) {
        continue;
      }

      const influence = 1 - distance / radius;
      presence += influence * (0.68 + influence * 0.32);
    }

    return clamp(presence, 0, 1);
  }

  function easeValue(current, target, speed, dt) {
    if (current === target) {
      return current;
    }
    const delta = Math.max(0, speed * dt);
    if (current < target) {
      return Math.min(target, current + delta);
    }
    return Math.max(target, current - delta);
  }

  function updateMapProps(dt) {
    const actors = getActiveAmbientActors();

    for (const landmark of state.world.landmarks) {
      const shrineBias = landmark.kind === "moon-shrine" ? 1 : landmark.kind === "rune-monolith" ? 0.78 : 0.56;
      const proximity = sampleActorPresence(landmark.x + 0.5, landmark.y + 0.5, landmark.kind === "moon-shrine" ? 8.4 : 6.8, actors);
      const breath = 0.5 + Math.sin(state.time * (0.34 + shrineBias * 0.08) + landmark.phase) * 0.5;
      const runicPulse = Math.pow(Math.max(0, Math.sin(state.time * (0.82 + shrineBias * 0.22) + landmark.phase * 1.2)), 3);
      const moonWash = landmark.kind === "moon-shrine" ? 0.5 + Math.cos(state.time * 0.18 + landmark.phase * 0.46) * 0.5 : 0;

      landmark.attention = easeValue(landmark.attention || 0, proximity, proximity > (landmark.attention || 0) ? 1.6 : 0.6, dt);
      landmark.pulse = clamp(0.18 + breath * 0.16 + runicPulse * 0.38 + landmark.attention * (0.34 + shrineBias * 0.26), 0, 1);
      landmark.omen = clamp((landmark.kind === "moon-shrine" ? 0.12 + moonWash * 0.28 : 0.05) + runicPulse * 0.18 + landmark.attention * (0.24 + shrineBias * 0.18), 0, 1);
      landmark.ring = (landmark.ring + dt * (0.07 + shrineBias * 0.03 + landmark.attention * 0.18)) % 1;
      landmark.glow = clamp(landmark.baseGlow + breath * 0.05 + landmark.pulse * 0.14 + landmark.omen * 0.16, 0.08, 0.95);
    }

    for (const crystal of state.world.crystals) {
      const proximity = sampleActorPresence(crystal.x + 0.5, crystal.y + 0.5, 7.2, actors);
      const shimmer = 0.5 + Math.sin(state.time * 1.12 + crystal.phase) * 0.5;
      const bloomTarget = clamp(proximity * 0.84 + shimmer * 0.12, 0, 1);
      const resonanceTarget = clamp(bloomTarget * 0.78 + proximity * 0.16, 0, 1);

      crystal.attention = easeValue(crystal.attention || 0, proximity, proximity > (crystal.attention || 0) ? 1.9 : 0.75, dt);
      crystal.bloom = easeValue(crystal.bloom || 0, bloomTarget, bloomTarget > (crystal.bloom || 0) ? 1.5 : 0.55, dt);
      crystal.resonance = easeValue(crystal.resonance || 0, resonanceTarget, resonanceTarget > (crystal.resonance || 0) ? 1.2 : 0.45, dt);
      crystal.motePhase = (crystal.motePhase + dt * (0.6 + crystal.attention * 0.8)) % (Math.PI * 2);
      crystal.glow = clamp(crystal.baseGlow + crystal.bloom * 0.14 + crystal.resonance * 0.09 + shimmer * 0.03, 0.12, 0.84);
    }

    for (const lamp of state.world.lamps) {
      const proximity = sampleActorPresence(lamp.x + 0.5, lamp.y + 0.5, 6.2, actors);
      const localGust =
        Math.abs(state.wind) * (0.74 + hash2(lamp.x, lamp.y, 367) * 0.32) +
        Math.max(0, Math.sin(state.time * 1.9 + lamp.phase * 0.5)) * 0.18;
      const flareTarget = clamp(localGust * 0.52 + proximity * 0.44, 0, 1);
      const flicker =
        0.52 +
        Math.sin(state.time * 5.6 + lamp.phase) * 0.14 +
        Math.sin(state.time * 11.2 + lamp.phase * 1.7) * 0.08 +
        lamp.attention * 0.08;

      lamp.attention = easeValue(lamp.attention || 0, proximity, proximity > (lamp.attention || 0) ? 1.3 : 0.55, dt);
      lamp.flare = easeValue(lamp.flare || 0, flareTarget, flareTarget > (lamp.flare || 0) ? 1.55 : 0.7, dt);
      lamp.flicker = clamp(flicker, 0.18, 0.96);
      lamp.windLean = clamp(state.wind * 1.95 + Math.sin(state.time * 0.7 + lamp.phase) * 0.35, -2.2, 2.2);
      lamp.glow = clamp(lamp.baseGlow + lamp.flare * 0.15 + lamp.attention * 0.08 + lamp.flicker * 0.04, 0.18, 0.78);
    }
  }

  function addTrack(tile, track) {
    if (!tile || (tile.type !== "snow" && !track.allowOnIce)) {
      return;
    }

    track.tileX = tile.x;
    track.tileY = tile.y;
    track.z = tile.height;
    tile.tracks.push(track);
    state.tracks.push(track);

    while (state.tracks.length > MAX_TRACKS) {
      removeTrack(state.tracks[0]);
    }
  }

  function removeTrack(track) {
    const index = state.tracks.indexOf(track);
    if (index >= 0) {
      state.tracks.splice(index, 1);
    }

    const tile = getTile(track.tileX, track.tileY);
    if (!tile || !tile.tracks) {
      return;
    }

    const tileIndex = tile.tracks.indexOf(track);
    if (tileIndex >= 0) {
      tile.tracks.splice(tileIndex, 1);
    }
  }

  function updateTracks(dt) {
    for (let index = state.tracks.length - 1; index >= 0; index -= 1) {
      const track = state.tracks[index];
      track.age += dt;
      if (track.age < track.maxAge) {
        continue;
      }
      removeTrack(track);
    }
  }

  function recordAvatarSlimeTracks(actor, movedDistance) {
    if (!movedDistance) {
      return;
    }

    actor.trackDistance += movedDistance;
    const currentTile = getTile(Math.floor(actor.x), Math.floor(actor.y));
    if (!currentTile || currentTile.type !== "snow") {
      actor.trackDistance = Math.min(actor.trackDistance, 0.08);
      return;
    }

    const stepLength = 0.3;
    while (actor.trackDistance >= stepLength) {
      actor.trackDistance -= stepLength;
      actor.footSide *= -1;

      const offset = -0.05 + hash2(actor.seed, state.time * 14 + actor.trackDistance * 100, 719) * 0.1;
      const lateral = 0.07 * actor.footSide;
      const stampX = actor.x + Math.cos(actor.facing) * offset - Math.sin(actor.facing) * lateral;
      const stampY = actor.y + Math.sin(actor.facing) * offset + Math.cos(actor.facing) * lateral;
      const tile = getTile(Math.floor(stampX), Math.floor(stampY));
      if (!tile || tile.type !== "snow") {
        continue;
      }

      addTrack(tile, {
        kind: "avatar-slime",
        x: stampX,
        y: stampY,
        age: 0,
        maxAge: 10.4,
        side: actor.footSide,
        facing: actor.facing,
        size: (0.94 + hash2(actor.seed, state.time * 18, 727) * 0.12) * SLIME_VISUAL_SCALE,
      });
    }
  }

  function recordWildSlimeTracks(slime, movedDistance) {
    if (!movedDistance) {
      return;
    }

    slime.trackDistance += movedDistance;
    const currentTile = getTile(Math.floor(slime.x), Math.floor(slime.y));
    if (!currentTile || (currentTile.type !== "snow" && slime.speciesId !== "iceglass")) {
      slime.trackDistance = Math.min(slime.trackDistance, 0.1);
      return;
    }

    const stepLength = slime.speciesId === "iceglass" ? 0.38 : 0.48;
    while (slime.trackDistance >= stepLength) {
      slime.trackDistance -= stepLength;
      const offset = -0.05 + hash2(slime.seed, state.time * 15 + slime.trackDistance * 100, 733) * 0.1;
      const stampX = slime.x - Math.cos(slime.facing) * offset;
      const stampY = slime.y - Math.sin(slime.facing) * offset;
      const tile = getTile(Math.floor(stampX), Math.floor(stampY));
      if (!tile || (tile.type !== "snow" && slime.speciesId !== "iceglass")) {
        continue;
      }

      addTrack(tile, {
        kind: "wild-slime",
        x: stampX,
        y: stampY,
        age: 0,
        maxAge: slime.speciesId === "iceglass" ? 14.4 : 9.2,
        facing: slime.facing,
        size: (0.92 + hash2(slime.seed, state.time * 17, 739) * 0.16) * SLIME_VISUAL_SCALE,
        speciesId: slime.speciesId,
        trailStrength: slime.trailStrength || 1,
        allowOnIce: slime.speciesId === "iceglass",
      });
    }
  }

  function recordHumanoidNpcTracks(npc, movedDistance) {
    if (!movedDistance) {
      return;
    }

    npc.trackDistance += movedDistance;
    const currentTile = getTile(Math.floor(npc.x), Math.floor(npc.y));
    if (!currentTile || currentTile.type !== "snow") {
      npc.trackDistance = Math.min(npc.trackDistance, 0.08);
      return;
    }

    const stepLength = 0.34;
    while (npc.trackDistance >= stepLength) {
      npc.trackDistance -= stepLength;
      npc.footSide *= -1;

      const forward = -0.08 + hash2(npc.seed, state.time * 13 + npc.trackDistance * 100, 983) * 0.14;
      const lateral = 0.09 * npc.footSide;
      const stampX = npc.x + Math.cos(npc.facing) * forward - Math.sin(npc.facing) * lateral;
      const stampY = npc.y + Math.sin(npc.facing) * forward + Math.cos(npc.facing) * lateral;
      const tile = getTile(Math.floor(stampX), Math.floor(stampY));
      if (!tile || tile.type !== "snow") {
        continue;
      }

      addTrack(tile, {
        kind: "humanoid-footprint",
        x: stampX,
        y: stampY,
        age: 0,
        maxAge: 11.8,
        side: npc.footSide,
        facing: npc.facing,
        size: 0.92 + hash2(npc.seed, state.time * 17, 991) * 0.12,
      });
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
    refreshHoverState();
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
    syncHoverTooltip();
  }

  // Day/night cycle — 480-second period, slow winter light
  const DAY_CYCLE = 480;

  function getDayPhase() {
    return (state.time % DAY_CYCLE) / DAY_CYCLE; // 0–1
  }

  // Smooth 0→1→0 brightness over the cycle (peaks at phase 0.5 = noon)
  function getDayBrightness() {
    const p = getDayPhase();
    return Math.max(0, Math.sin(p * Math.PI));
  }

  // Warm dawn/dusk glow — peaks near phase 0.15 (dawn) and 0.82 (dusk)
  function getDawnDuskGlow() {
    const p = getDayPhase();
    const dawn = Math.exp(-Math.pow((p - 0.15) * 14, 2));
    const dusk = Math.exp(-Math.pow((p - 0.82) * 14, 2));
    return Math.min(1, (dawn + dusk) * 1.2);
  }

  function lerpColor(a, b, t) {
    // a and b are [r,g,b] arrays, returns a hex string
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function drawSky() {
    const bright = getDayBrightness();
    const warmth = getDawnDuskGlow();

    // Night: [7,17,27] / [21,50,74]   Day: [24,42,62] / [48,72,96]
    const topNight = [7, 17, 27];
    const topDay   = [22, 40, 62];
    const botNight = [21, 50, 74];
    const botDay   = [44, 68, 92];

    const topColor = lerpColor(topNight, topDay, bright * 0.72);
    const midColor = lerpColor([16, 37, 59], [34, 56, 80], bright * 0.65);
    const botColor = lerpColor(botNight, botDay, bright * 0.68);

    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, topColor);
    gradient.addColorStop(0.62, midColor);
    gradient.addColorStop(0.86, lerpColor([26, 49, 70], [52, 76, 98], bright * 0.6));
    gradient.addColorStop(1, botColor);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Dawn/dusk warm glow on horizon
    const dawnAlpha = warmth * 0.28 + bright * 0.06;
    if (dawnAlpha > 0.005) {
      const horizonWarmth = ctx.createLinearGradient(0, HEIGHT * 0.36, 0, HEIGHT);
      horizonWarmth.addColorStop(0, `rgba(245, 196, 142, 0)`);
      horizonWarmth.addColorStop(0.68, `rgba(245, 196, 142, ${(dawnAlpha * 0.7).toFixed(3)})`);
      horizonWarmth.addColorStop(1, `rgba(255, 168, 96, ${(dawnAlpha * 0.45).toFixed(3)})`);
      ctx.fillStyle = horizonWarmth;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Rose blush at horizon during dawn/dusk
    if (warmth > 0.05) {
      const blush = ctx.createLinearGradient(0, HEIGHT * 0.5, 0, HEIGHT);
      blush.addColorStop(0, `rgba(220, 140, 140, 0)`);
      blush.addColorStop(0.7, `rgba(210, 120, 110, ${(warmth * 0.12).toFixed(3)})`);
      blush.addColorStop(1, `rgba(190, 100, 90, ${(warmth * 0.08).toFixed(3)})`);
      ctx.fillStyle = blush;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Stars fade with daylight
    const starFade = Math.max(0, 1 - bright * 1.8);
    drawStars(starFade);

    // Moon fades during day
    const moonFade = Math.max(0, 1 - bright * 1.4);
    if (moonFade > 0.02) drawMoon(moonFade);

    // Aurora only at night
    if (starFade > 0.2) drawAurora(starFade);
  }

  function drawStars(opacity = 1) {
    if (opacity < 0.01) return;
    for (const star of state.stars) {
      const twinkle = 0.35 + Math.sin(state.time * star.speed + star.phase) * 0.2;
      ctx.fillStyle = `rgba(208, 233, 255, ${((0.28 + twinkle) * opacity).toFixed(3)})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
  }

  function drawMoon(opacity = 1) {
    const moonX = WIDTH * 0.77;
    const moonY = HEIGHT * 0.16;

    const glow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 52);
    glow.addColorStop(0, `rgba(195, 229, 255, ${(0.46 * opacity).toFixed(3)})`);
    glow.addColorStop(1, "rgba(195, 229, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = opacity;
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

  function drawAurora(opacity = 1) {
    if (opacity < 0.02) return;
    const baseY = 86 + Math.sin(state.time * 0.18) * 4;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = opacity;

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

      const gradient = ctx.createLinearGradient(0, baseY, 0, baseY + 120);
      gradient.addColorStop(0, `rgba(111, 198, 255, ${0.05 + band * 0.02})`);
      gradient.addColorStop(1, "rgba(111, 198, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    ctx.restore();
  }

  function getFrostWispRuntime(wisp) {
    const orbit = state.time * wisp.speed + wisp.phase;
    const slide = wisp.anchorKind === "ice-lane" ? Math.sin(orbit * 0.55) * wisp.slideRadius : 0;
    const x = wisp.anchorX + Math.cos(orbit) * wisp.radiusX + Math.cos(wisp.slideAngle) * slide;
    const y = wisp.anchorY + Math.sin(orbit * wisp.loopRatio + wisp.phase * 0.3) * wisp.radiusY + Math.sin(wisp.slideAngle) * slide;
    const z = wisp.anchorZ + wisp.rise + Math.sin(orbit * 1.65 + wisp.phase) * 0.12;
    const pulse = 0.42 + (Math.sin(orbit * 1.9 + wisp.phase) + 1) * 0.2;

    return {
      ...wisp,
      x,
      y,
      z,
      pulse,
      drift: Math.cos(orbit * 1.1 + wisp.phase * 0.6),
      palette: PIXEL_WISP_PALETTES[wisp.anchorKind] || PIXEL_WISP_PALETTES["ice-lane"],
    };
  }

  function drawFrostWisps(camera) {
    if (!state.frostWisps.length) {
      return;
    }

    ctx.save();

    for (const wisp of state.frostWisps) {
      const runtime = getFrostWispRuntime(wisp);
      const projected = projectTile(runtime.x, runtime.y, runtime.z, camera);
      if (projected.y > HEIGHT + 20 || projected.y < -40 || projected.x < -32 || projected.x > WIDTH + 32) {
        continue;
      }
      drawFrostWispSprite(projected.x, projected.y - 8, runtime);
    }

    ctx.restore();
  }

  function drawFrostWispSprite(x, y, runtime) {
    const px = Math.round(x);
    const py = Math.round(y);
    const size = runtime.pixelSize;
    const palette = runtime.palette;
    const tailX = runtime.drift > 0 ? -size : size;
    const tailY = runtime.anchorKind === "ice-lane" ? size : 0;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `${palette.glow}${0.05 + runtime.pulse * 0.16})`;
    ctx.fillRect(px - size - 1, py - size - 1, size * 2 + 3, size * 2 + 3);

    ctx.fillStyle = `${palette.trail}${0.16 + runtime.pulse * 0.18})`;
    for (let segment = 1; segment <= runtime.tailLength; segment += 1) {
      ctx.fillRect(px + tailX * segment, py + tailY * segment, size, size);
    }

    ctx.fillStyle = `${palette.core}${0.4 + runtime.pulse * 0.34})`;
    ctx.fillRect(px, py, size + 1, size + 1);
    ctx.fillRect(px + (runtime.anchorKind === "ice-lane" ? size : 0), py - size, size, size);

    if (runtime.anchorKind !== "watch-stone") {
      ctx.fillStyle = `${palette.core}${0.16 + runtime.pulse * 0.2})`;
      ctx.fillRect(px - size, py, size, size);
    }

    ctx.restore();
  }

  function getPixelAmbienceDebug(camera) {
    const visibleWisps = state.frostWisps
      .map((wisp) => {
        const runtime = getFrostWispRuntime(wisp);
        const projected = projectTile(runtime.x, runtime.y, runtime.z, camera);
        return {
          ...runtime,
          screenX: projected.x,
          screenY: projected.y - 8,
        };
      })
      .filter((wisp) => wisp.screenX >= -32 && wisp.screenX <= WIDTH + 32 && wisp.screenY >= -40 && wisp.screenY <= HEIGHT + 24);

    return {
      skyCritters: {
        total: 0,
        visible: 0,
        samples: [],
      },
      frostWisps: {
        total: state.frostWisps.length,
        visible: visibleWisps.length,
        anchorKinds: [...new Set(visibleWisps.map((wisp) => wisp.anchorKind))],
        samples: visibleWisps.slice(0, 4).map((wisp) => ({
          anchorKind: wisp.anchorKind,
          x: round(wisp.x, 2),
          y: round(wisp.y, 2),
          pulse: round(wisp.pulse, 2),
        })),
      },
    };
  }

  function drawMountainBands() {
    const scroll = (state.player.x + state.player.y) * 0.5;

    for (const band of state.mountainBands) {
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
      ctx.fillStyle = band.color;
      ctx.fill();
    }
  }

  function drawWorld() {
    const camera = getCamera();
    const tiles = getVisibleTiles(camera);
    const observerOverlayData = getActiveObserverOverlayIds().length ? collectObserverOverlayData(camera) : null;

    for (const tile of tiles) {
      const projected = projectTile(tile.x, tile.y, tile.height, camera);
      if (projected.y > HEIGHT + 40 || projected.y < -100 || projected.x < -140 || projected.x > WIDTH + 140) {
        continue;
      }
      drawTile(tile, projected);
      if (tile.tracks && tile.tracks.length) {
        drawTracks(tile, camera);
      }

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

    drawFrostWisps(camera);
    if (observerOverlayData) {
      drawObserverOverlayZones(camera, observerOverlayData);
    }
    drawIceChimeEchoes(camera);
    drawActors(camera);
    if (observerOverlayData) {
      drawObserverOverlayMarkers(camera, observerOverlayData);
    }
  }

  function getVisibleTiles(camera) {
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
    return tiles;
  }

  function drawObserverOverlayZones(camera, overlayData) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (state.observer.overlays.territories) {
      for (const territory of overlayData.territories.slice(0, 8)) {
        drawObserverWorldZone(camera, territory.centerX, territory.centerY, territory.radius, {
          fill: territory.fill,
          stroke: territory.stroke,
          dash: [7, 4],
          lineWidth: 1.2,
        });
      }
    }

    if (state.observer.overlays.comfort) {
      for (const zone of overlayData.comfortZones) {
        drawObserverWorldZone(camera, zone.x, zone.y, zone.radius, {
          fill: zone.fill,
          stroke: zone.stroke,
          dash: [5, 5],
          lineWidth: 1,
        });
      }
    }

    if (state.observer.overlays.pressure) {
      for (const zone of overlayData.pressureZones) {
        drawObserverWorldZone(camera, zone.x, zone.y, zone.radius, {
          fill: zone.fill,
          stroke: zone.stroke,
          dash: zone.source === "warning" ? [4, 5] : [8, 5],
          lineWidth: zone.source === "warning" ? 1.1 : 1.35,
        });
      }
    }

    if (state.observer.overlays.migrations) {
      for (const trail of overlayData.migrationTrails) {
        drawObserverWorldTrail(camera, trail);
      }
    }

    ctx.restore();
  }

  function drawObserverOverlayMarkers(camera, overlayData) {
    if (!state.observer.overlays.lineageColors) {
      return;
    }

    ctx.save();

    for (const slime of overlayData.visibleWildSlimes) {
      if (!slime.lineageId) {
        continue;
      }

      const projected = projectTile(slime.x, slime.y, slime.z, camera);
      const color = getLineageOverlayTone(slime.lineageId, slime.speciesId, 0.86);
      const glow = getLineageOverlayTone(slime.lineageId, slime.speciesId, 0.18);
      const radius = 6.8 * (slime.size || 1) + 1.4;

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(projected.x, projected.y + 4.5, radius, 3.1 * (slime.size || 1), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(projected.x, projected.y + 4.5, radius, 3.1 * (slime.size || 1), 0, 0, Math.PI * 2);
      ctx.stroke();

      if (slime.isLineageLeader || slime.notableName) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(projected.x - 1), Math.round(projected.y - 12), 3, 3);
      }
    }

    for (const lineage of overlayData.lineages.slice(0, 4)) {
      const projected = projectTile(lineage.leaderX, lineage.leaderY, lineage.leaderZ, camera);
      drawObserverTag(lineage.name, projected.x, projected.y - 18, {
        fill: lineage.color,
        background: "rgba(5, 12, 19, 0.78)",
      });
    }

    ctx.restore();
  }

  function drawIceChimeEchoes(camera) {
    if (!state.audio.echoes.length) {
      return;
    }

    ctx.save();
    ctx.lineWidth = 1;

    for (const echo of state.audio.echoes) {
      const projected = projectTile(echo.x, echo.y, echo.z, camera);
      const fade = 1 - echo.age / echo.maxAge;
      if (fade <= 0) {
        continue;
      }

      const stroke =
        echo.kind === "iceglass"
          ? `rgba(196, 247, 255, ${fade * 0.3})`
          : echo.kind === "crystal"
            ? `rgba(182, 224, 255, ${fade * 0.26})`
            : echo.kind === "wind-ice"
              ? `rgba(226, 244, 255, ${fade * 0.22})`
              : `rgba(218, 234, 255, ${fade * 0.24})`;
      const fill =
        echo.kind === "iceglass"
          ? `rgba(164, 225, 255, ${fade * 0.08})`
          : `rgba(204, 230, 255, ${fade * 0.05})`;
      const width = 4 + echo.radius * 0.9;
      const height = 2.2 + echo.radius * 0.34;

      ctx.strokeStyle = stroke;
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(projected.x, projected.y - 10 - echo.rise, width, height, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(239, 250, 255, ${fade * 0.45})`;
      ctx.fillRect(Math.round(projected.x - 1), Math.round(projected.y - 11 - echo.rise), 2, 2);
    }

    ctx.restore();
  }

  function drawObserverWorldZone(camera, centerX, centerY, radius, style) {
    const points = [];
    const sampleCount = 28;

    for (let index = 0; index < sampleCount; index += 1) {
      const angle = (Math.PI * 2 * index) / sampleCount;
      const worldX = centerX + Math.cos(angle) * radius;
      const worldY = centerY + Math.sin(angle) * radius;
      const worldZ = getHeight(Math.floor(worldX), Math.floor(worldY));
      points.push(projectTile(worldX, worldY, worldZ, camera));
    }

    if (points.length < 3) {
      return;
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      ctx.lineTo(points[index].x, points[index].y);
    }
    ctx.closePath();
    ctx.fillStyle = style.fill;
    ctx.fill();

    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = style.lineWidth || 1;
    ctx.setLineDash(style.dash || []);
    ctx.stroke();
    ctx.restore();
  }

  function drawObserverWorldTrail(camera, trail) {
    if (trail.waypoints.length < 2) {
      return;
    }

    const projectedWaypoints = trail.waypoints.map((waypoint) => projectTile(waypoint.x, waypoint.y, waypoint.z, camera));

    ctx.save();
    ctx.strokeStyle = trail.glow;
    ctx.lineWidth = trail.type === "patrol" ? 5 : 4;
    ctx.beginPath();
    ctx.moveTo(projectedWaypoints[0].x, projectedWaypoints[0].y);
    for (let index = 1; index < projectedWaypoints.length; index += 1) {
      ctx.lineTo(projectedWaypoints[index].x, projectedWaypoints[index].y);
    }
    ctx.stroke();

    ctx.strokeStyle = trail.stroke;
    ctx.lineWidth = trail.type === "patrol" ? 1.35 : 1.1;
    ctx.setLineDash(trail.type === "patrol" ? [8, 5] : [4, 4]);
    ctx.beginPath();
    ctx.moveTo(projectedWaypoints[0].x, projectedWaypoints[0].y);
    for (let index = 1; index < projectedWaypoints.length; index += 1) {
      ctx.lineTo(projectedWaypoints[index].x, projectedWaypoints[index].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    for (let index = 0; index < projectedWaypoints.length; index += 1) {
      const waypoint = projectedWaypoints[index];
      const active = index === trail.activeIndex;
      ctx.fillStyle = active ? trail.stroke : trail.glow;
      ctx.fillRect(Math.round(waypoint.x - (active ? 2 : 1)), Math.round(waypoint.y - (active ? 2 : 1)), active ? 4 : 3, active ? 4 : 3);
    }

    ctx.restore();
  }

  function drawObserverTag(text, x, y, style = {}) {
    if (!text) {
      return;
    }

    ctx.save();
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = Math.ceil(ctx.measureText(text).width) + 12;
    const boxX = Math.round(x - width / 2);
    const boxY = Math.round(y - 9);
    ctx.fillStyle = style.background || "rgba(5, 12, 19, 0.74)";
    ctx.fillRect(boxX, boxY, width, 17);
    ctx.strokeStyle = style.fill || "rgba(226, 242, 255, 0.72)";
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, width - 1, 16);
    ctx.fillStyle = style.fill || "rgba(236, 247, 255, 0.92)";
    ctx.fillText(text, Math.round(x), Math.round(y));
    ctx.restore();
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
      if (tile.iceFeature === "frozenRiver") {
        ctx.moveTo(top.x - 2, top.y + 4);
        ctx.lineTo(bottom.x + 2, bottom.y - 4);
      }
      ctx.stroke();
    }
  }

  function drawTracks(tile, camera) {
    for (const track of tile.tracks) {
      const fade = 1 - track.age / track.maxAge;
      if (fade <= 0) {
        continue;
      }

      const projected = projectTile(track.x, track.y, track.z, camera);
      const px = Math.round(projected.x);
      const py = Math.round(projected.y + 1);

      if (track.kind === "humanoid-footprint") {
        const alpha = 0.06 + fade * 0.16;
        const toeOffsetX = Math.round(Math.sin(track.facing || 0));
        const heelOffsetX = track.side > 0 ? 1 : -1;
        ctx.fillStyle = `rgba(32, 49, 64, ${alpha})`;
        ctx.fillRect(px - 1 + heelOffsetX, py - 1, 2, 2);
        ctx.fillRect(px + toeOffsetX, py + 1, 1, 1);
        ctx.fillStyle = `rgba(219, 233, 243, ${0.04 + fade * 0.08})`;
        ctx.fillRect(px + heelOffsetX, py - 2, 1, 1);
      } else if (track.kind === "avatar-slime") {
        const alpha = 0.06 + fade * 0.17;
        const size = Math.round(track.size || 1);
        ctx.fillStyle = `rgba(47, 67, 85, ${alpha})`;
        ctx.fillRect(px - 1, py - 1, 3, 2);
        ctx.fillRect(px + (track.side > 0 ? 1 : -1), py, 1, 1);
        ctx.fillRect(px, py + 1, 1 + size, 1);
        ctx.fillStyle = `rgba(226, 240, 249, ${0.04 + fade * 0.09})`;
        ctx.fillRect(px, py - 2, 1, 1);
      } else {
        const alpha = 0.06 + fade * 0.15;
        const size = Math.round(track.size || 1);
        ctx.fillStyle =
          track.speciesId === "iceglass"
            ? `rgba(130, 198, 228, ${alpha})`
            : track.speciesId === "red-ridge"
              ? `rgba(130, 92, 104, ${alpha})`
              : track.speciesId === "blue-basin"
                ? `rgba(68, 103, 132, ${alpha})`
                : `rgba(62, 88, 108, ${alpha})`;
        ctx.fillRect(px - 1, py - 1, 3, 2);
        ctx.fillRect(px, py + 1, 1 + size, 1);
        ctx.fillStyle =
          track.speciesId === "iceglass"
            ? `rgba(236, 251, 255, ${0.06 + fade * 0.08})`
            : `rgba(224, 238, 247, ${0.04 + fade * 0.07})`;
        ctx.fillRect(px, py - 2, 2, 1);
      }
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
    const landmark = tile.landmark;
    const glowStrength = landmark.glow;
    const pulse = landmark.pulse || 0;
    const omen = landmark.omen || 0;
    const isMoonShrine = landmark.kind === "moon-shrine";
    const isWatchStone = landmark.kind === "watch-stone";
    const baseX = projected.x;
    const baseY = projected.y - 2;
    const centerHeight = isMoonShrine ? 22 : isWatchStone ? 16 : 19;
    const sideHeight = isMoonShrine ? 14 : isWatchStone ? 8 : 12;
    const centerWidth = isMoonShrine ? 7 : isWatchStone ? 5 : 6;
    const sideOffset = isWatchStone ? 7 : 10;
    const ringPhase = landmark.ring || 0;

    ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 5, 8 + omen * 3, 3.2 + omen * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(127, 199, 255, ${0.06 + glowStrength * 0.18 + omen * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY - 11, 18 + pulse * 10, 14 + omen * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = `rgba(178, 225, 255, ${0.08 + omen * 0.16})`;
    ctx.lineWidth = 1;
    for (let orbit = 0; orbit < 2; orbit += 1) {
      const spread = (ringPhase + orbit * 0.46) % 1;
      ctx.beginPath();
      ctx.ellipse(baseX, baseY + 3, 9 + spread * 12, 3.2 + spread * 3.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = palette.ruin;
    ctx.fillRect(Math.round(baseX - centerWidth / 2), Math.round(baseY - centerHeight), centerWidth, centerHeight - 2);
    if (!isWatchStone) {
      ctx.fillRect(Math.round(baseX - sideOffset), Math.round(baseY - sideHeight), 4, sideHeight);
      ctx.fillRect(Math.round(baseX + sideOffset - 4), Math.round(baseY - sideHeight - 2), 4, sideHeight + 2);
    } else {
      ctx.fillRect(Math.round(baseX - 8), Math.round(baseY - 10), 3, 8);
    }

    ctx.fillStyle = `rgba(148, 215, 255, ${0.18 + glowStrength * 0.36 + pulse * 0.18})`;
    ctx.fillRect(Math.round(baseX - 1), Math.round(baseY - centerHeight + 4), 2, centerHeight - 10);
    if (!isWatchStone) {
      ctx.fillRect(Math.round(baseX - sideOffset + 2), Math.round(baseY - sideHeight + 4), 1, sideHeight - 5);
      ctx.fillRect(Math.round(baseX + sideOffset - 2), Math.round(baseY - sideHeight - 1), 1, sideHeight - 4);
    }
    if (isMoonShrine) {
      ctx.fillRect(Math.round(baseX - 2), Math.round(baseY - centerHeight - 5), 5, 1);
      ctx.fillRect(Math.round(baseX - 1), Math.round(baseY - centerHeight - 7), 3, 2);
      ctx.fillStyle = `rgba(223, 241, 255, ${0.18 + omen * 0.34})`;
      ctx.fillRect(Math.round(baseX), Math.round(baseY - centerHeight - 8), 1, 1);
    }

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(127, 199, 255, ${0.05 + glowStrength * 0.12 + omen * 0.14})`;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 12, 18 + glowStrength * 10 + pulse * 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const moteCount = isMoonShrine ? 4 : 3;
    for (let index = 0; index < moteCount; index += 1) {
      const angle = landmark.phase + state.time * (0.46 + index * 0.04) + index * 1.9;
      const radiusX = 3 + index * 1.8 + omen * 3.2;
      const radiusY = 2 + index * 0.7 + pulse * 2.2;
      const moteX = baseX + Math.cos(angle) * radiusX;
      const moteY = baseY - 12 - index * 1.8 + Math.sin(angle) * radiusY;
      ctx.fillStyle = `rgba(226, 243, 255, ${0.16 + omen * 0.24})`;
      ctx.fillRect(Math.round(moteX), Math.round(moteY), 1, 1);
    }
  }

  function drawLamp(tile, projected) {
    const lamp = tile.lamp;
    const glowStrength = lamp.glow * (0.76 + lamp.flicker * 0.34) + lamp.flare * 0.18;
    const baseX = projected.x;
    const baseY = projected.y - 1;
    const poleLean = lamp.sway + lamp.windLean;

    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 5, 8 + lamp.flare * 3, 3.2 + lamp.flare * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(132, 188, 232, ${0.04 + glowStrength * 0.15 + lamp.flare * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(baseX, baseY + 4, 18 + lamp.attention * 5, 10 + glowStrength * 16 + lamp.flare * 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = palette.lampPole;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY + 2);
    ctx.lineTo(baseX + poleLean, baseY - lamp.poleHeight);
    ctx.stroke();

    ctx.strokeStyle = palette.lampMetal;
    ctx.beginPath();
    ctx.moveTo(baseX + poleLean, baseY - lamp.poleHeight + 1);
    ctx.lineTo(baseX + 5 + poleLean, baseY - lamp.poleHeight + 1);
    ctx.stroke();

    ctx.fillStyle = palette.lampMetal;
    ctx.fillRect(Math.round(baseX + 3 + poleLean), Math.round(baseY - lamp.poleHeight + 1), 2, 2);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `rgba(190, 228, 255, ${0.08 + glowStrength * 0.22 + lamp.flare * 0.12})`;
    ctx.beginPath();
    ctx.arc(baseX + 4 + poleLean, baseY - lamp.poleHeight + 4, 11 + glowStrength * 9 + lamp.attention * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.lampGlass;
    ctx.fillRect(Math.round(baseX + 2 + poleLean), Math.round(baseY - lamp.poleHeight + 2), 4, 5);
    ctx.fillStyle = `rgba(132, 188, 232, ${0.24 + glowStrength * 0.38 + lamp.flicker * 0.12})`;
    ctx.fillRect(Math.round(baseX + 3 + poleLean), Math.round(baseY - lamp.poleHeight + 3), 2, 3);

    const emberCount = lamp.flare > 0.44 ? 3 : lamp.attention > 0.18 ? 2 : 1;
    for (let index = 0; index < emberCount; index += 1) {
      const drift = (state.time * (0.54 + index * 0.08) + lamp.emberPhase + index * 0.27) % 1;
      const emberX = baseX + 4 + poleLean + Math.sin(state.time * 1.2 + lamp.phase + index * 1.4) * (1.3 + index * 0.7);
      const emberY = baseY - lamp.poleHeight + 3 - drift * (4.6 + index * 1.5);
      ctx.fillStyle = `rgba(229, 244, 255, ${0.12 + lamp.flare * 0.24})`;
      ctx.fillRect(Math.round(emberX), Math.round(emberY), 1, 1);
    }
  }

  function drawCrystal(tile, projected) {
    const { crystal } = tile;
    const shimmer = 0.52 + Math.sin(state.time * 1.55 + crystal.phase) * 0.22;
    const glowStrength = crystal.glow + crystal.resonance * 0.2 + crystal.bloom * 0.18 + shimmer * 0.08;
    const baseX = projected.x;
    const baseY = projected.y - 1;

    ctx.strokeStyle = `rgba(223, 238, 247, ${0.12 + crystal.resonance * 0.06 + crystal.bloom * 0.08})`;
    ctx.lineWidth = 1;
    for (let ring = 0; ring < 3; ring += 1) {
      ctx.beginPath();
      ctx.ellipse(
        baseX,
        baseY + 4 + ring * 0.5,
        crystal.gardenWidth - ring * 3 + crystal.attention * 1.4,
        crystal.gardenHeight - ring + crystal.bloom * 0.6,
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
    ctx.fillStyle = `rgba(188, 224, 240, ${0.04 + glowStrength * 0.14 + crystal.bloom * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(
      baseX,
      baseY - crystal.size * 5,
      crystal.gardenWidth * (0.92 + crystal.attention * 0.08),
      10 + crystal.size * 6 + glowStrength * 10 + crystal.bloom * 6,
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

      ctx.fillStyle =
        index === crystal.focusShard && crystal.attention > 0.18
          ? "rgba(249, 253, 255, 0.96)"
          : index === crystal.focusShard
            ? palette.crystalCore
            : palette.crystalMid;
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

    const moteCount = crystal.attention > 0.44 ? 4 : crystal.attention > 0.16 ? 3 : 2;
    for (let index = 0; index < moteCount; index += 1) {
      const angle = crystal.motePhase + index * ((Math.PI * 2) / moteCount);
      const radiusX = 3.8 + crystal.bloom * 4.8 + index * 0.7;
      const radiusY = 2.2 + crystal.attention * 2.8 + index * 0.4;
      const moteX = baseX + Math.cos(angle) * radiusX;
      const moteY = baseY - crystal.size * 6 - 1 + Math.sin(angle) * radiusY - index * 0.3;
      ctx.fillStyle = `rgba(236, 247, 255, ${0.12 + crystal.bloom * 0.24})`;
      ctx.fillRect(Math.round(moteX), Math.round(moteY), 1, 1);
    }

    ctx.fillStyle = `rgba(76, 102, 118, ${0.26 + glowStrength * 0.12})`;
    ctx.fillRect(Math.round(baseX - 2), Math.round(baseY + 1), 4, 1);
  }

  function drawActors(camera) {
    const actors = [
      { kind: "player", actor: state.player },
      { kind: "wanderer", actor: state.wanderer },
      ...state.world.npcs.map((npc) => ({ kind: "npc", actor: npc })),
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
      } else if (entry.kind === "npc") {
        drawHumanoidNpcActor(entry.actor, camera);
      } else {
        drawSnowSlime(entry.actor, camera);
      }
    }
  }

  function drawHumanoidNpcActor(npc, camera) {
    const projected = projectTile(npc.x, npc.y, npc.z, camera);
    const stridePulse = Math.sin(npc.stride * 0.95 + npc.seed * 0.11);
    const walkingLift = npc.mode === "walking" ? Math.abs(stridePulse) * 1.6 : 0;
    const sway = Math.round(clamp(state.wind * 1.1 + Math.sin(npc.stride * 0.48 + npc.seed) * 0.9, -2, 2));
    const lookX = Math.round(clamp(Math.cos(npc.facing) * 1.2, -1, 1));
    const x = Math.round(projected.x);
    const y = Math.round(projected.y - 12 - walkingLift);
    const lanternSide = Math.cos(npc.facing) >= 0 ? 1 : -1;
    const hemShift = npc.mode === "walking" ? (npc.footSide > 0 ? 1 : -1) : 0;

    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y + 4.5, 5.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `${npc.glow}${0.04 + npc.lantern * 0.18})`;
    ctx.beginPath();
    ctx.arc(projected.x, y - 1, 10 + npc.lantern * 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (npc.lantern > 0.24) {
      const lampX = x + lanternSide * 4;
      const lampY = y - 1;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `rgba(255, 197, 124, ${0.07 + npc.lantern * 0.2})`;
      ctx.beginPath();
      ctx.arc(lampX, lampY, 5 + npc.lantern * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#553724";
      ctx.fillRect(lampX - 1, lampY - 1, 1, 4);
      ctx.fillStyle = "#f8cf98";
      ctx.fillRect(lampX, lampY - 2, 2, 3);
      ctx.fillStyle = "#fff2d8";
      ctx.fillRect(lampX, lampY - 1, 1, 1);
    }

    ctx.fillStyle = npc.cloak;
    ctx.fillRect(x - 2, y - 7, 5, 2);
    ctx.fillRect(x - 3, y - 5, 7, 6);
    ctx.fillRect(x - 4 + Math.min(0, sway), y + 1, 9, 3);
    ctx.fillRect(x - 3 + Math.min(0, sway), y + 4, 7, 2);
    ctx.fillRect(x - 4 + hemShift + Math.min(0, sway), y + 6, 9, 1);

    ctx.fillStyle = npc.trim;
    ctx.fillRect(x - 1, y - 5, 1, 9);
    ctx.fillRect(x + 1, y - 5, 1, 8);
    ctx.fillRect(x - 3 + Math.min(0, sway), y + 5, 7, 1);

    ctx.fillStyle = npc.cloak;
    ctx.fillRect(x - 2, y - 9, 5, 2);
    ctx.fillRect(x - 3, y - 7, 7, 2);

    ctx.fillStyle = npc.face;
    ctx.fillRect(x - 1 + lookX, y - 6, 2, 2);
    ctx.fillStyle = palette.shadow;
    ctx.fillRect(x - 1 + lookX, y - 5, 1, 1);

    ctx.fillStyle = "rgba(247, 252, 255, 0.9)";
    ctx.fillRect(x - 2 + lookX, y - 7, 1, 1);
    if (npc.featured) {
      ctx.fillStyle = "rgba(236, 245, 250, 0.92)";
      ctx.fillRect(x + 2, y - 8, 1, 1);
    }

    ctx.fillStyle = "#253444";
    ctx.fillRect(x - 2, y + 6, 1, 2);
    ctx.fillRect(x + 1, y + 6, 1, 2);
  }

  function drawAvatarSlime(actor, camera, variant) {
    const scale = SLIME_VISUAL_SCALE;
    const projected = projectTile(actor.x, actor.y, actor.z, camera);
    const pulse = Math.sin(actor.stride * 0.8 + state.time * 1.6 + variant.phase);
    const bounce = Math.max(0, pulse);
    const bob = bounce * variant.bob * scale;
    const squash = 1 - bounce * 0.17 + Math.abs(Math.cos(actor.stride * 0.42 + variant.phase)) * 0.04;
    const x = Math.round(projected.x);
    const y = Math.round(projected.y - variant.baseLift * scale - bob);
    const width = variant.width * scale * squash;
    const height = variant.height * scale + bounce * 1.15 * scale;
    const lookX = Math.round(clamp(Math.cos(actor.facing) * 1.1, -1, 1));
    const lookY = Math.round(clamp(Math.sin(actor.facing) * 0.8, -1, 1));
    const capY = y - height * 0.34;

    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y + 4 * scale, (variant.shadowWidth + bounce) * scale, (2.8 + bounce * 0.32) * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (actor.lantern > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `${variant.auraBase}${0.05 + actor.lantern * variant.auraStrength})`;
      ctx.beginPath();
      ctx.arc(projected.x, y + 2 * scale, (variant.auraRadius + actor.lantern * variant.auraBoost) * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `${variant.glowBase}${0.06 + bounce * 0.06})`;
    ctx.beginPath();
    ctx.arc(projected.x, y + scale, (variant.glowRadius + bounce * 3) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (variant.frostBase) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = `${variant.frostBase}${0.04 + bounce * 0.03})`;
      ctx.beginPath();
      ctx.ellipse(projected.x, y + 1, width * 0.62, height * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = variant.deep;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant.mid;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, width * 0.79, height * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant.top;
    ctx.beginPath();
    ctx.ellipse(x - 1, y - 2, width * 0.46, height * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant.snow;
    ctx.beginPath();
    ctx.ellipse(x - 1, capY, width * 0.34, height * 0.14, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 3, Math.round(capY) - 1, 2, 1);
    ctx.fillRect(x + 1, Math.round(capY), 2, 1);

    ctx.fillStyle = variant.mark;
    ctx.fillRect(x - 1, y - Math.round(height) + 1, 2, 1);

    ctx.fillStyle = palette.eye;
    ctx.fillRect(x - 2 + lookX, y - 1 + lookY, 1, 1);
    ctx.fillRect(x + 1 + lookX, y - 1 + lookY, 1, 1);
  }

  function drawPlayerActor(actor, camera) {
    drawAvatarSlime(actor, camera, {
      phase: 0.15,
      baseLift: 4.8,
      width: 8.1,
      height: 5.8,
      shadowWidth: 6.5,
      bob: 2.2,
      auraBase: "rgba(174, 219, 250, ",
      auraStrength: 0.12,
      auraRadius: 14,
      auraBoost: 10,
      glowBase: "rgba(210, 238, 255, ",
      frostBase: "rgba(230, 246, 255, ",
      glowRadius: 10,
      deep: "#40698f",
      mid: "#7fadd8",
      top: "#dbeefd",
      snow: "#f7fcff",
      mark: "#aed6fb",
    });
  }

  function drawWandererActor(actor, camera) {
    drawAvatarSlime(actor, camera, {
      phase: 1.2,
      baseLift: 4.6,
      width: 7.7,
      height: 5.5,
      shadowWidth: 6.1,
      bob: 1.8,
      auraBase: "rgba(232, 214, 222, ",
      auraStrength: 0.11,
      auraRadius: 11,
      auraBoost: 9,
      glowBase: "rgba(241, 224, 230, ",
      frostBase: "rgba(235, 244, 252, ",
      glowRadius: 8,
      deep: "#6e4b58",
      mid: "#b98190",
      top: "#f3dce2",
      snow: "#f7fcff",
      mark: "#f0b9c5",
    });
  }

  function drawSnowSlime(slime, camera) {
    const scale = SLIME_VISUAL_SCALE;
    const species = getSpeciesConfig(slime.speciesId);
    const variant = species.render;
    const projected = projectTile(slime.x, slime.y, slime.z, camera);
    const bounce = Math.sin(slime.hop);
    const bob = Math.max(0, bounce) * 2.4 * scale;
    const squash = 1 - Math.max(0, bounce) * 0.18 + slime.squish * 0.06;
    const bulk = slime.size || 1;
    const x = Math.round(projected.x);
    const y = Math.round(projected.y - 4 * scale - bob);
    const width = variant.width * bulk * squash;
    const height = variant.height * bulk + Math.max(0, bounce) * 1.3 * scale;
    const lookX = Math.round(clamp(Math.cos(slime.facing) * 1.1, -1, 1));
    const lookY = Math.round(clamp(Math.sin(slime.facing) * 0.8, -1, 1));
    const glowBoost = variant.halo + (slime.behaviorArchetype === "hearth" ? slime.comfortPulse * 0.08 : 0);

    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y + 4.5 * scale, (6.5 * bulk + slime.squish) * scale, 2.6 * bulk * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = `${variant.glow}${0.06 + glowBoost + (slime.power || 1) * 0.025 + Math.max(0, bounce) * 0.05})`;
    ctx.beginPath();
    ctx.arc(projected.x, projected.y, (11 * bulk + slime.squish * 4) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = variant.deep;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant.mid;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, width * 0.78, height * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant.top;
    ctx.beginPath();
    ctx.ellipse(x - 1, y - 2, width * 0.44, height * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = variant.cap;
    ctx.fillRect(x - 1, y - height + 0.5, 1, 2);
    ctx.fillRect(x + 1, y - height + 1.3, 1, 2);
    ctx.fillRect(x + 3, y - height + 0.6, 1, 2);

    ctx.fillStyle = variant.mark;
    ctx.fillRect(x - 1, y - Math.round(height) + 1, 2, 1);
    if (slime.behaviorArchetype === "hearth") {
      ctx.fillRect(x + 2, y - Math.round(height) + 2, 1, 1);
    } else if (slime.behaviorArchetype === "glider") {
      ctx.fillRect(x + 2, y - Math.round(height) + 1, 1, 2);
    }

    ctx.fillStyle = variant.eye;
    ctx.fillRect(x - 2 + lookX, y - 1 + lookY, 1, 1);
    ctx.fillRect(x + 1 + lookX, y - 1 + lookY, 1, 1);

    if (slime.behaviorArchetype === "glider") {
      ctx.fillStyle = "rgba(235, 250, 255, 0.78)";
      ctx.fillRect(x - Math.round(width * 0.6), y + 1, 1, 1);
      ctx.fillRect(x + Math.round(width * 0.48), y + 1, 1, 1);
    } else if (slime.behaviorArchetype === "hearth") {
      ctx.fillStyle = "rgba(255, 241, 222, 0.82)";
      ctx.fillRect(x, y - Math.round(height) - 1, 1, 1);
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
    const veilAlpha = 0.014 + Math.abs(state.wind) * 0.004;

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    const veil = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    veil.addColorStop(0, "rgba(228, 244, 255, 0)");
    veil.addColorStop(0.45, `rgba(228, 244, 255, ${veilAlpha * 0.45})`);
    veil.addColorStop(1, `rgba(228, 244, 255, ${veilAlpha})`);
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
    const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 40, WIDTH / 2, HEIGHT / 2, HEIGHT * 0.72);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, 0.4)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const mist = ctx.createLinearGradient(0, HEIGHT * 0.42, 0, HEIGHT);
    mist.addColorStop(0, "rgba(150, 198, 232, 0)");
    mist.addColorStop(1, "rgba(150, 198, 232, 0.12)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const lowFog = ctx.createLinearGradient(0, HEIGHT * 0.5, 0, HEIGHT);
    lowFog.addColorStop(0, "rgba(115, 168, 208, 0)");
    lowFog.addColorStop(0.68, "rgba(103, 155, 196, 0.035)");
    lowFog.addColorStop(1, "rgba(180, 213, 240, 0.11)");
    ctx.fillStyle = lowFog;
    ctx.fillRect(0, HEIGHT * 0.36, WIDTH, HEIGHT * 0.64);

    const groundWarmth = ctx.createLinearGradient(0, HEIGHT * 0.54, 0, HEIGHT);
    groundWarmth.addColorStop(0, "rgba(244, 195, 140, 0)");
    groundWarmth.addColorStop(0.74, palette.warmMist);
    groundWarmth.addColorStop(1, "rgba(232, 164, 112, 0.08)");
    ctx.fillStyle = groundWarmth;
    ctx.fillRect(0, HEIGHT * 0.42, WIDTH, HEIGHT * 0.58);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const thawGlow = ctx.createRadialGradient(WIDTH * 0.5, HEIGHT * 0.9, 16, WIDTH * 0.5, HEIGHT * 0.9, WIDTH * 0.34);
    thawGlow.addColorStop(0, "rgba(255, 214, 168, 0.08)");
    thawGlow.addColorStop(0.58, palette.warmGlow);
    thawGlow.addColorStop(1, "rgba(255, 214, 168, 0)");
    ctx.fillStyle = thawGlow;
    ctx.beginPath();
    ctx.ellipse(WIDTH * 0.5, HEIGHT * 0.88, WIDTH * 0.34, HEIGHT * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let index = 0; index < 3; index += 1) {
      const x = WIDTH * (0.18 + index * 0.31) + Math.sin(state.time * (0.1 + index * 0.03)) * 24;
      const y = HEIGHT * (0.75 + index * 0.03);
      const radius = 90 + index * 26;
      const fogGlow = ctx.createRadialGradient(x, y, 10, x, y, radius);
      fogGlow.addColorStop(0, `rgba(210, 236, 255, ${0.05 + index * 0.018})`);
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
    const riverMask = [];
    const iceFieldMask = [];
    const smallLakeMask = [];
    const tiles = [];
    const landmarks = [];
    const crystals = [];
    const rocks = [];
    const lamps = [];
    const slimes = [];
    const npcs = [];
    const slimeCandidates = [];
    const smallMountains = createSmallMountainPeaks(worldSeed);
    const forestPatches = createForestBiomePatches(worldSeed);
    const icyRivers = createIcyRivers(worldSeed);
    const iceFields = createIceFields(worldSeed);
    const smallFrozenLakes = createSmallFrozenLakes(worldSeed);
    const biomeCounts = {
      forest: 0,
      snowPlains: 0,
      mountain: 0,
      frozenLake: 0,
    };
    let tallTrees = 0;
    let icyTiles = 0;
    const terrainSeed = worldSeed * 0.017;
    const ridgeSeed = worldSeed * 0.021;
    const driftSeed = worldSeed * 0.027;
    const basinSeed = worldSeed * 0.031;
    const biomeDetailSeed = worldSeed * 0.049;

    for (let y = 0; y < WORLD_SIZE; y += 1) {
      heights[y] = [];
      lakeMask[y] = [];
      riverMask[y] = [];
      iceFieldMask[y] = [];
      smallLakeMask[y] = [];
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
        const riverInfo = sampleIcyRiverInfo(x, y, icyRivers);
        const iceFieldInfluence = sampleIceFieldInfluence(x, y, iceFields);
        const smallLakeInfluence = sampleSmallFrozenLakeInfluence(x, y, smallFrozenLakes);
        let height = 2 + Math.floor(terrain * 3.4 + ridges * 2.8 + drift * 1.3 + mountainLift + smallMountainLift - basinPull);
        height -= Math.floor(riverInfo.influence * (2.4 + riverInfo.carve * 0.4));
        height -= Math.floor(Math.max(0, iceFieldInfluence - 0.34) * 2.2);
        height -= Math.floor(Math.max(0, smallLakeInfluence - 0.42) * 2.4);
        const frozenBasin =
          (((basin < 0.22 && terrain < 0.63 && radial < 0.58) || (radial < 0.2 && drift < 0.52)) &&
            smallMountainLift < 0.8);
        const frozenRiver = riverInfo.influence > 0.42 && smallMountainLift < 1.25;
        const iceField = iceFieldInfluence > 0.58 && smallMountainLift < 0.95 && terrain < 0.82;
        const smallLake = smallLakeInfluence > 0.56 && smallMountainLift < 0.7 && terrain < 0.76;

        if (frozenBasin) {
          height = 2 + Math.floor(drift * 1.2);
        } else if (frozenRiver) {
          height = Math.min(height, 2 + Math.floor(drift * 1.1 + riverInfo.influence * 0.9));
        } else if (iceField) {
          height = Math.min(height, 2 + Math.floor(drift * 1.4 + iceFieldInfluence * 0.5));
        } else if (smallLake) {
          height = Math.min(height, 2 + Math.floor(drift * 1.1 + smallLakeInfluence * 0.35));
        }

        height = clamp(height, 1, 9);
        heights[y][x] = height;
        lakeMask[y][x] = frozenBasin;
        riverMask[y][x] = frozenRiver;
        iceFieldMask[y][x] = iceField;
        smallLakeMask[y][x] = smallLake;
      }
    }

    for (let y = 0; y < WORLD_SIZE; y += 1) {
      tiles[y] = [];
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        const height = heights[y][x];
        const slope = localSlope(heights, x, y);
        const lake = lakeMask[y][x];
        const frozenRiver = riverMask[y][x];
        const iceField = iceFieldMask[y][x];
        const smallLake = smallLakeMask[y][x];
        const isIce = lake || frozenRiver || iceField || smallLake;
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
          type: isIce ? "ice" : height >= 8 && slope > 1 ? "stone" : "snow",
          biome,
          iceFeature: lake || smallLake ? "frozenLake" : frozenRiver ? "frozenRiver" : iceField ? "iceField" : null,
          label: lake
            ? "frozen lake"
            : smallLake
              ? "frozen lake"
            : frozenRiver
              ? "frozen river"
              : iceField
                ? "ice field"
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
          tracks: [],
        };

        if (tile.type === "ice") {
          icyTiles += 1;
        }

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

        if (tile.type !== "ice" && slope <= 1 && ruinChance > 0.974) {
          tile.landmark = createLandmarkProp(x, y, worldSeed, ruinChance > 0.988 ? "watch-stone" : "rune-monolith");
          landmarks.push(tile.landmark);
        }

        if (
          tile.type !== "ice" &&
          !tile.tree &&
          !tile.landmark &&
          slope <= 1 &&
          height >= 2 &&
          height <= 7 &&
          crystalField > 0.43 &&
          crystalChance > (tile.type === "stone" ? 0.968 : 0.979)
        ) {
          tile.crystal = createCrystalProp(x, y, worldSeed);
          tile.crystal.focusShard = Math.min(tile.crystal.focusShard, tile.crystal.shards - 1);
          crystals.push(tile.crystal);
        }

        if (
          tile.type !== "ice" &&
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
          tile.type !== "ice" &&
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
          slimeField > 0.34 &&
          slimeChance > (biome === "forest" ? 0.9 : 0.935)
        ) {
          slimeCandidates.push({
            x,
            y,
            height,
            score: slimeField * 0.62 + slimeChance * 0.38,
          });
        }

        tiles[y][x] = tile;
      }
    }

    ensureLandmarkNearCenter(tiles, landmarks, heights, worldSeed);
    ensureCrystalNearCenter(tiles, crystals, heights, worldSeed);
    ensureLampNearCenter(tiles, lamps, heights, worldSeed);
    populateSlimes(tiles, slimes, worldSeed, landmarks, crystals, lamps);
    populateHumanoidNpcs(tiles, npcs, worldSeed, landmarks, crystals, lamps, slimes);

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
      smallFrozenLakes,
      tallTrees,
      icyRivers,
      icyTiles,
      rocks: finalRocks,
      lamps: finalLamps,
      slimes,
      npcs,
    };
  }

  function samplePointPresenceFrom(points, x, y, radius, matcher = null) {
    let presence = 0;

    for (const point of points) {
      if (matcher && !matcher(point)) {
        continue;
      }

      const distance = Math.hypot(point.x + 0.5 - x, point.y + 0.5 - y);
      if (distance >= radius) {
        continue;
      }

      const influence = 1 - distance / radius;
      presence += influence * influence;
    }

    return clamp(presence, 0, 1);
  }

  function sampleTilePresence(tiles, centerX, centerY, radius, predicate) {
    let presence = 0;

    for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
      for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
        const tile = getTileFrom(tiles, centerX + offsetX, centerY + offsetY);
        if (!tile || !predicate(tile)) {
          continue;
        }

        const distance = Math.hypot(offsetX, offsetY);
        if (distance >= radius + 0.3) {
          continue;
        }

        const influence = 1 - distance / (radius + 0.3);
        presence += influence * 0.3;
      }
    }

    return clamp(presence, 0, 1);
  }

  function createWildSlime(candidate, worldSeed, index, tiles) {
    const species = getSpeciesConfig(candidate.speciesId);
    const seed = worldSeed * 0.01 + index * 19 + candidate.x * 0.7 + candidate.y * 0.4;
    const size =
      (species.baseSize + hash2(candidate.x, candidate.y, 543 + worldSeed * 0.01) * (species.id === "apex-snow" ? 0.22 : 0.14)) *
      SLIME_VISUAL_SCALE;
    const power = species.basePower + hash2(candidate.x, candidate.y, 541 + worldSeed * 0.01) * (species.id === "apex-snow" ? 0.34 : 0.16);
    const territory = buildWildTerritory(candidate, species, worldSeed);
    const lineage = buildWildLineage(species, territory, candidate, worldSeed, index);
    const family = buildWildFamilyProfile(species, lineage, candidate, worldSeed);
    const migration = buildWildMigration(candidate, species, territory, worldSeed, tiles);
    const patrolRoute = species.id === "apex-snow" ? buildApexPatrolRoute(candidate, territory, worldSeed, tiles) : null;
    const slime = {
      kind: `${species.id}-slime`,
      title: species.title,
      rank: species.id === "apex-snow" ? "apex" : species.id === "lantern" ? "hearth" : "wild",
      active: true,
      x: candidate.x + 0.5,
      y: candidate.y + 0.5,
      z: candidate.height,
      driftX: 0,
      driftY: 0,
      facing: hash2(candidate.x, candidate.y, 521 + worldSeed * 0.01) * Math.PI * 2,
      hop: hash2(candidate.x, candidate.y, 523 + worldSeed * 0.01) * Math.PI * 2,
      pauseTimer: hash2(candidate.x, candidate.y, 527 + worldSeed * 0.01) * (species.id === "lantern" ? 0.7 : 0.35),
      retargetTimer: 0,
      target: null,
      focus: null,
      intent: species.behaviorArchetype === "apex" ? "lurking" : species.behaviorArchetype === "hearth" ? "keeping-hearth" : "roaming",
      squish: 0,
      size,
      power,
      threat: species.threatValue + power * (species.id === "apex-snow" ? 0.56 : 0.12),
      speed: species.baseSpeed + hash2(candidate.x, candidate.y, 529 + worldSeed * 0.01) * (species.id === "lantern" ? 0.16 : 0.3),
      chaseSpeed: species.behaviorArchetype === "apex" ? species.baseSpeed * 1.34 : species.baseSpeed * 1.04,
      menaceRadius: species.behaviorArchetype === "apex" ? 0.9 + hash2(candidate.x, candidate.y, 531 + worldSeed * 0.01) * 0.25 : 0.6,
      sightRange: species.sightRange + hash2(candidate.x, candidate.y, 533 + worldSeed * 0.01) * (species.behaviorArchetype === "apex" ? 3.4 : 1.6),
      decisionCount: 0,
      seed,
      trackDistance: 0.18 + hash2(candidate.x, candidate.y, 537 + worldSeed * 0.01) * 0.18,
      homeX: territory.centerX,
      homeY: territory.centerY,
      homeRadius: candidate.homeRadius ?? territory.radius,
      territoryId: territory.id,
      territoryName: territory.name,
      territoryKind: territory.kind,
      territoryCenterX: territory.centerX,
      territoryCenterY: territory.centerY,
      territoryRadius: territory.radius,
      sectorName: territory.sectorName,
      anchorKind: candidate.anchorKind || null,
      lineageId: lineage.id,
      lineageName: lineage.name,
      groupRole: lineage.groupRole,
      notableName: lineage.notableName,
      ageStage: family.ageStage,
      familyRole: family.familyRole,
      isLineageLeader: family.isLineageLeader,
      leadership: family.leadership,
      protectsYoung: family.protectsYoung,
      migration,
      patrolRoute,
      comfortPulse: species.behaviorArchetype === "hearth" ? 0.68 : 0,
      warningPulse: 0,
      warningOrigin: null,
      lastThreatAt: 0,
      trailStrength: species.behaviorArchetype === "glider" ? 1.4 : 1,
      socialBias: 0.5 + hash2(candidate.x, candidate.y, 545 + worldSeed * 0.01) * 0.35,
    };
    applySpeciesIdentity(slime, species.id, false);
    return slime;
  }

  function populateSlimes(tiles, slimes, worldSeed, landmarks, crystals, lamps) {
    const center = WORLD_SIZE * 0.5;
    const candidatesBySpecies = Object.fromEntries(SLIME_SPECIES_ORDER.map((speciesId) => [speciesId, []]));

    for (let y = 0; y < WORLD_SIZE; y += 1) {
      for (let x = 0; x < WORLD_SIZE; x += 1) {
        const tile = getTileFrom(tiles, x, y);
        if (!tile || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp) {
          continue;
        }

        const worldX = x + 0.5;
        const worldY = y + 0.5;
        const centerDistance = Math.hypot(worldX - center, worldY - center);
        const lampPresence = samplePointPresenceFrom(lamps, worldX, worldY, 6.2);
        const shrinePresence = samplePointPresenceFrom(landmarks, worldX, worldY, 6.4, (point) => point.kind !== "watch-stone");
        const watchStonePresence = samplePointPresenceFrom(landmarks, worldX, worldY, 5.2, (point) => point.kind === "watch-stone");
        const ruinPresence = samplePointPresenceFrom(landmarks, worldX, worldY, 5.4);
        const crystalPresence = samplePointPresenceFrom(crystals, worldX, worldY, 6);
        const icePresence = sampleTilePresence(tiles, x, y, 3, (candidate) => candidate.type === "ice");
        const forestPresence = sampleTilePresence(tiles, x, y, 4, (candidate) => candidate.biome === "forest");
        const mountainPresence = sampleTilePresence(tiles, x, y, 4, (candidate) => candidate.biome === "mountain" || candidate.type === "stone");

        if (tile.type === "snow" && tile.slope <= 1.1 && tile.height >= 2 && tile.height <= 6) {
          const blueScore =
            (tile.biome === "snowPlains" ? 0.34 : 0.12) +
            watchStonePresence * 0.44 +
            crystalPresence * 0.52 +
            Math.max(0, 0.28 - forestPresence) * 0.22 -
            Math.max(0, 7.5 - centerDistance) * 0.05 +
            hash2(x, y, 551 + worldSeed * 0.01) * 0.18;
          if (blueScore > 0.42) {
            candidatesBySpecies["blue-basin"].push({
              speciesId: "blue-basin",
              x,
              y,
              height: tile.height,
              weight: blueScore,
            });
          }

          const redScore =
            0.2 +
            lampPresence * 0.42 +
            shrinePresence * 0.4 +
            forestPresence * 0.18 +
            clamp((tile.height - 2) / 5, 0, 1) * 0.14 -
            Math.max(0, 6.2 - centerDistance) * 0.05 +
            hash2(x, y, 553 + worldSeed * 0.01) * 0.18;
          if (redScore > 0.44) {
            candidatesBySpecies["red-ridge"].push({
              speciesId: "red-ridge",
              x,
              y,
              height: tile.height,
              weight: redScore,
            });
          }

          const lanternScore =
            lampPresence * 0.78 +
            ruinPresence * 0.58 +
            Math.max(0, 0.34 - icePresence) * 0.24 +
            hash2(x, y, 555 + worldSeed * 0.01) * 0.14;
          if (lanternScore > 0.66) {
            candidatesBySpecies.lantern.push({
              speciesId: "lantern",
              x,
              y,
              height: tile.height,
              weight: lanternScore,
              anchorKind: lampPresence >= ruinPresence ? "frost-lamp" : "ruin",
            });
          }

          const apexScore =
            (tile.biome === "snowPlains" ? 0.18 : 0) +
            mountainPresence * 0.36 +
            clamp((centerDistance - 9) / 18, 0, 1) * 0.52 +
            Math.max(0, 0.2 - lampPresence) * 0.2 +
            hash2(x, y, 557 + worldSeed * 0.01) * 0.16;
          if (centerDistance > 8.8 && apexScore > 0.42) {
            candidatesBySpecies["apex-snow"].push({
              speciesId: "apex-snow",
              x,
              y,
              height: tile.height,
              weight: apexScore,
            });
          }
        }

        if ((tile.type === "ice" || icePresence > 0.42) && tile.height >= 2 && tile.height <= 6) {
          const iceglassScore =
            (tile.type === "ice" ? 0.64 : 0.18) +
            crystalPresence * 0.44 +
            icePresence * 0.32 +
            hash2(x, y, 559 + worldSeed * 0.01) * 0.18;
          if (iceglassScore > 0.54) {
            candidatesBySpecies.iceglass.push({
              speciesId: "iceglass",
              x,
              y,
              height: tile.height,
              weight: iceglassScore,
            });
          }
        }
      }
    }

    const desiredCounts = {
      "blue-basin": 2 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 561) * 2),
      "red-ridge": 1 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 563) * 2),
      lantern: 1 + Number(hash2(worldSeed * 0.01, worldSeed * 0.02, 565) > 0.58),
      iceglass: 2 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 567) * 2),
      "apex-snow": 2 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 569) * 2),
    };

    selectSpeciesSpawns(tiles, slimes, candidatesBySpecies["blue-basin"], worldSeed, desiredCounts["blue-basin"], 3.2, 0.42);
    selectSpeciesSpawns(tiles, slimes, candidatesBySpecies["red-ridge"], worldSeed, desiredCounts["red-ridge"], 3.4, 0.48);
    selectSpeciesSpawns(tiles, slimes, candidatesBySpecies.lantern, worldSeed, desiredCounts.lantern, 5.2, 0);
    selectSpeciesSpawns(tiles, slimes, candidatesBySpecies.iceglass, worldSeed, desiredCounts.iceglass, 3.7, 0.16);
    selectSpeciesSpawns(tiles, slimes, candidatesBySpecies["apex-snow"], worldSeed, desiredCounts["apex-snow"], 7.2, 0);
    ensureSpeciesSpawn(tiles, slimes, candidatesBySpecies.lantern, worldSeed, "lantern", 4.8);
    ensureSpeciesSpawn(tiles, slimes, candidatesBySpecies.iceglass, worldSeed, "iceglass", 3.4);
    ensureSpeciesSpawn(tiles, slimes, candidatesBySpecies["apex-snow"], worldSeed, "apex-snow", 6.2);

    if (countSpecies(slimes, "apex-snow") === 0) {
      const center = WORLD_SIZE * 0.5;
      for (let radius = 9; radius <= 18; radius += 1) {
        let forcedApex = null;

        for (let y = 1; y < WORLD_SIZE - 1 && !forcedApex; y += 1) {
          for (let x = 1; x < WORLD_SIZE - 1; x += 1) {
            const tile = getTileFrom(tiles, x, y);
            if (!tile || tile.type !== "snow" || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp) {
              continue;
            }

            const centerDistance = Math.hypot(x + 0.5 - center, y + 0.5 - center);
            if (centerDistance < radius || centerDistance > radius + 1.2) {
              continue;
            }
            if (slimes.some((slime) => Math.hypot(slime.x - (x + 0.5), slime.y - (y + 0.5)) < 6.2)) {
              continue;
            }

            forcedApex = {
              speciesId: "apex-snow",
              x,
              y,
              height: tile.height,
              weight: 1,
            };
            break;
          }
        }

        if (forcedApex) {
          slimes.push(createWildSlime(forcedApex, worldSeed, slimes.length, tiles));
          break;
        }
      }
    }
  }

  function selectSpeciesSpawns(tiles, slimes, candidates, worldSeed, targetCount, minSpacing, pairChance) {
    const sortedCandidates = candidates
      .map((candidate) => ({
        ...candidate,
        weight: candidate.weight + hash2(candidate.x, candidate.y, 571 + worldSeed * 0.01) * 0.16,
      }))
      .sort((left, right) => right.weight - left.weight);

    const speciesId = sortedCandidates[0]?.speciesId;
    const species = speciesId ? getSpeciesConfig(speciesId) : null;

    for (const candidate of sortedCandidates) {
      if (!species || countSpecies(slimes, species.id) >= targetCount) {
        return;
      }

      const tile = getTileFrom(tiles, candidate.x, candidate.y);
      if (!tile || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp) {
        continue;
      }
      if (candidate.speciesId !== "iceglass" && tile.type === "ice") {
        continue;
      }
      if (
        slimes.some(
          (slime) =>
            Math.hypot(slime.x - (candidate.x + 0.5), slime.y - (candidate.y + 0.5)) <
            (slime.speciesId === candidate.speciesId ? minSpacing : minSpacing + (candidate.speciesId === "apex-snow" ? 1.4 : 0.6))
        )
      ) {
        continue;
      }

      let partner = null;

      if (
        pairChance > 0 &&
        countSpecies(slimes, species.id) < targetCount &&
        hash2(candidate.x, candidate.y, 573 + worldSeed * 0.01) < pairChance
      ) {
        partner = sortedCandidates.find((option) => {
          if (option === candidate || option.speciesId !== candidate.speciesId) {
            return false;
          }
          if (getCandidateLineageClusterKey(option) !== getCandidateLineageClusterKey(candidate)) {
            return false;
          }
          if (Math.hypot(option.x - candidate.x, option.y - candidate.y) > 4.2) {
            return false;
          }
          return !slimes.some((slime) => Math.hypot(slime.x - (option.x + 0.5), slime.y - (option.y + 0.5)) < 1.9);
        }) || sortedCandidates.find((option) => {
          if (option === candidate || option.speciesId !== candidate.speciesId) {
            return false;
          }
          if (Math.hypot(option.x - candidate.x, option.y - candidate.y) > 3.6) {
            return false;
          }
          return !slimes.some((slime) => Math.hypot(slime.x - (option.x + 0.5), slime.y - (option.y + 0.5)) < 1.9);
        });

      }

      candidate.lineageSourceX = candidate.x;
      candidate.lineageSourceY = candidate.y;
      candidate.lineageSectorIndex = getSectorIndexForPoint(candidate.x + 0.5, candidate.y + 0.5);
      if (partner) {
        candidate.familyPairRole = "leader";
      } else {
        candidate.familyPairRole = candidate.familyPairRole || null;
      }
      slimes.push(createWildSlime(candidate, worldSeed, slimes.length, tiles));

      if (partner) {
        partner.lineageSourceX = candidate.lineageSourceX;
        partner.lineageSourceY = candidate.lineageSourceY;
        partner.lineageSectorIndex = candidate.lineageSectorIndex;
        partner.familyPairRole = "junior";
        slimes.push(createWildSlime(partner, worldSeed, slimes.length, tiles));
      }
    }
  }

  function ensureSpeciesSpawn(tiles, slimes, candidates, worldSeed, speciesId, minSpacing) {
    if (countSpecies(slimes, speciesId) > 0) {
      return;
    }

    let fallback = [...candidates]
      .sort((left, right) => right.weight - left.weight)
      .find(
        (candidate) =>
          !slimes.some((slime) => Math.hypot(slime.x - (candidate.x + 0.5), slime.y - (candidate.y + 0.5)) < minSpacing)
      );

    if (!fallback) {
      const center = WORLD_SIZE * 0.5;
      let best = null;

      for (let y = 0; y < WORLD_SIZE; y += 1) {
        for (let x = 0; x < WORLD_SIZE; x += 1) {
          const tile = getTileFrom(tiles, x, y);
          if (!tile || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp) {
            continue;
          }
          if (slimes.some((slime) => Math.hypot(slime.x - (x + 0.5), slime.y - (y + 0.5)) < minSpacing)) {
            continue;
          }

          const centerDistance = Math.hypot(x + 0.5 - center, y + 0.5 - center);
          let weight = Number.NEGATIVE_INFINITY;

          if (speciesId === "apex-snow") {
            if (tile.type !== "snow" || centerDistance < 8 || centerDistance > 18) {
              continue;
            }
            weight =
              (tile.biome === "snowPlains" ? 1.1 : 0.55) +
              Math.max(0, 1 - Math.abs(centerDistance - 11.5) / 6) +
              clamp(tile.height / 8, 0, 1) * 0.35;
          } else if (speciesId === "iceglass") {
            if (tile.type !== "ice") {
              continue;
            }
            weight =
              0.9 +
              sampleTilePresence(tiles, x, y, 3, (neighbor) => Boolean(neighbor.crystal)) * 0.4 +
              Math.max(0, 1 - centerDistance / 24) * 0.2;
          } else if (speciesId === "lantern") {
            if (tile.type !== "snow") {
              continue;
            }
            weight =
              sampleTilePresence(tiles, x, y, 4, (neighbor) => Boolean(neighbor.lamp)) +
              sampleTilePresence(tiles, x, y, 4, (neighbor) => Boolean(neighbor.landmark)) * 0.8;
          }

          if (weight > (best?.weight ?? Number.NEGATIVE_INFINITY)) {
            best = {
              speciesId,
              x,
              y,
              height: tile.height,
              weight,
            };
          }
        }
      }

      fallback = best;
    }

    if (fallback) {
      slimes.push(createWildSlime(fallback, worldSeed, slimes.length, tiles));
    }
  }

  function countSpecies(slimes, speciesId) {
    return slimes.filter((slime) => slime.speciesId === speciesId).length;
  }

  function populateHumanoidNpcs(tiles, npcs, worldSeed, landmarks, crystals, lamps, slimes) {
    const center = WORLD_SIZE * 0.5;
    const anchors = [
      ...lamps.map((lamp) => ({ kind: "frost-lamp", label: "frost lamp", x: lamp.x, y: lamp.y, weight: 1.1 })),
      ...landmarks.map((landmark) => ({
        kind: landmark.kind,
        label: landmark.kind.replace(/-/g, " "),
        x: landmark.x,
        y: landmark.y,
        weight: landmark.kind === "moon-shrine" ? 1 : landmark.kind === "watch-stone" ? 0.92 : 0.76,
      })),
      ...crystals.map((crystal) => ({ kind: "blue-crystal", label: "blue crystal", x: crystal.x, y: crystal.y, weight: 0.96 })),
    ]
      .map((anchor) => ({
        ...anchor,
        centerDistance: Math.hypot(anchor.x + 0.5 - center, anchor.y + 0.5 - center),
      }))
      .sort((left, right) => left.centerDistance - right.centerDistance || right.weight - left.weight);

    const occupied = [...slimes];
    const usedAnchors = new Set();

    for (const archetype of HUMANOID_NPC_ARCHETYPES) {
      const anchor = anchors
        .filter((candidate) => !usedAnchors.has(`${candidate.kind}:${candidate.x}:${candidate.y}`))
        .sort((left, right) => {
          const leftScore = getHumanoidNpcAnchorScore(archetype, left);
          const rightScore = getHumanoidNpcAnchorScore(archetype, right);
          return rightScore - leftScore;
        })[0];

      const fallbackAnchor =
        anchor ||
        {
          kind: "snowfield",
          label: "snowfield",
          x: Math.floor(center),
          y: Math.floor(center),
          centerDistance: 0,
        };

      const spawnTile = findHumanoidNpcSpawnTile(tiles, fallbackAnchor.x, fallbackAnchor.y, occupied, archetype.allowIce);
      if (!spawnTile) {
        continue;
      }

      if (anchor) {
        usedAnchors.add(`${anchor.kind}:${anchor.x}:${anchor.y}`);
      }

      const npc = createHumanoidNpc(archetype, spawnTile, fallbackAnchor, worldSeed, npcs.length);
      npcs.push(npc);
      occupied.push(npc);
    }
  }

  function getHumanoidNpcAnchorScore(archetype, anchor) {
    const kindWeight =
      archetype.role === "keeper"
        ? anchor.kind === "frost-lamp"
          ? 1.2
          : anchor.kind === "moon-shrine"
            ? 0.62
            : 0.28
        : archetype.role === "watcher"
          ? anchor.kind === "watch-stone"
            ? 1.16
            : anchor.kind === "rune-monolith"
              ? 0.88
              : anchor.kind === "moon-shrine"
                ? 0.6
                : 0.18
          : archetype.role === "pilgrim"
            ? anchor.kind === "blue-crystal"
              ? 1.18
              : anchor.kind === "moon-shrine"
                ? 0.86
                : 0.24
            : anchor.kind === "moon-shrine"
              ? 1.08
              : anchor.kind === "blue-crystal"
                ? 0.92
                : anchor.kind === "watch-stone"
                  ? 0.74
                  : anchor.kind === "frost-lamp"
                    ? 0.68
                    : 0.24;

    return kindWeight + anchor.weight * 0.35 - anchor.centerDistance * (archetype.featured ? 0.03 : 0.018);
  }

  function findHumanoidNpcSpawnTile(tiles, centerX, centerY, occupied, allowIce = false) {
    let best = null;

    for (let radius = 1; radius <= 7; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTileFrom(tiles, centerX + offsetX, centerY + offsetY);
          if (!tile || !isWalkableTile(tile, true, allowIce)) {
            continue;
          }

          const worldX = tile.x + 0.5;
          const worldY = tile.y + 0.5;
          if (occupied.some((entity) => Math.hypot(entity.x - worldX, entity.y - worldY) < 1.8)) {
            continue;
          }

          const desirability =
            Math.abs(radius - 2.6) +
            (tile.type === "snow" ? -0.25 : allowIce ? 0.12 : 0.6) +
            hash2(tile.x, tile.y, 947) * 0.22;

          if (!best || desirability < best.desirability) {
            best = { tile, desirability };
          }
        }
      }
    }

    return best?.tile || null;
  }

  function createHumanoidNpc(archetype, spawnTile, anchor, worldSeed, index) {
    const seed = worldSeed * 0.01 + 900 + index * 31 + spawnTile.x * 0.8 + spawnTile.y * 0.35;
    return {
      id: `humanoid-npc-${index + 1}`,
      kind: "humanoid-npc",
      npcId: archetype.id,
      label: archetype.label,
      title: archetype.title,
      role: archetype.role,
      active: true,
      featured: archetype.featured,
      x: spawnTile.x + 0.5,
      y: spawnTile.y + 0.5,
      z: spawnTile.height,
      driftX: 0,
      driftY: 0,
      facing: hash2(seed, seed * 0.37, 953) * Math.PI * 2,
      stride: 0,
      pauseTimer: 0.45 + hash2(seed, seed * 0.42, 959) * 0.55,
      retargetTimer: 0.25,
      stuckTimer: 0,
      target: null,
      intent: archetype.startIntent,
      seed,
      trackDistance: 0.22 + hash2(seed, seed * 0.53, 967) * 0.08,
      footSide: index % 2 === 0 ? -1 : 1,
      homeX: anchor.x + 0.5,
      homeY: anchor.y + 0.5,
      homeRadius: archetype.homeRadius + hash2(seed, seed * 0.61, 971) * 0.9,
      anchorKind: anchor.kind,
      anchorLabel: anchor.label,
      cloak: archetype.cloak,
      trim: archetype.trim,
      face: archetype.face,
      glow: archetype.glow,
      lantern: archetype.lanternBias,
      lanternBias: archetype.lanternBias,
      speed: archetype.baseSpeed + hash2(seed, seed * 0.73, 977) * 0.12,
      allowIce: archetype.allowIce,
      decisionCount: 0,
      mode: "idle",
    };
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

  function createIcyRivers(worldSeed) {
    const rivers = [];
    const riverCount = 2 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 561) * 2);

    for (let index = 0; index < riverCount; index += 1) {
      const startSide = Math.floor(hash2(index, worldSeed * 0.01, 569) * 4);
      const endSide = (startSide + 2 + Math.floor(hash2(index, worldSeed * 0.02, 571) * 2)) % 4;
      const start = sampleRiverEdgePoint(startSide, index, worldSeed, 577);
      const end = sampleRiverEdgePoint(endSide, index + 19, worldSeed, 583);
      const controlCount = 5;
      const points = [];
      const spanX = end.x - start.x;
      const spanY = end.y - start.y;
      const spanLength = Math.hypot(spanX, spanY) || 1;
      const perpX = -spanY / spanLength;
      const perpY = spanX / spanLength;

      for (let step = 0; step < controlCount; step += 1) {
        const t = step / (controlCount - 1);
        const arc = Math.sin(t * Math.PI);
        const sway = (-10 + hash2(index, step + worldSeed * 0.01, 587) * 20) * (0.28 + arc * 0.72);
        const curl = Math.sin(t * Math.PI * 2 + hash2(index, step, 593) * Math.PI * 2) * (2.5 + arc * 4.5);
        const x = clamp(Math.round(lerp(start.x, end.x, t) + perpX * sway + perpX * curl), 2, WORLD_SIZE - 3);
        const y = clamp(Math.round(lerp(start.y, end.y, t) + perpY * sway + perpY * curl), 2, WORLD_SIZE - 3);
        points.push({ x, y });
      }

      rivers.push({
        points,
        width: 1.7 + hash2(index, worldSeed * 0.03, 599) * 1.1,
        carve: 2.3 + hash2(index, worldSeed * 0.04, 601) * 1.4,
        strength: 0.92 + hash2(index, worldSeed * 0.05, 607) * 0.2,
      });
    }

    return rivers;
  }

  function sampleRiverEdgePoint(side, index, worldSeed, seed) {
    const t = 0.12 + hash2(index, worldSeed * 0.01, seed) * 0.76;
    const inset = 2 + Math.floor(hash2(index, worldSeed * 0.02, seed + 7) * 4);

    switch (side) {
      case 0:
        return { x: Math.round(lerp(4, WORLD_SIZE - 5, t)), y: inset };
      case 1:
        return { x: WORLD_SIZE - 1 - inset, y: Math.round(lerp(4, WORLD_SIZE - 5, t)) };
      case 2:
        return { x: Math.round(lerp(4, WORLD_SIZE - 5, t)), y: WORLD_SIZE - 1 - inset };
      default:
        return { x: inset, y: Math.round(lerp(4, WORLD_SIZE - 5, t)) };
    }
  }

  function sampleIcyRiverInfo(x, y, rivers) {
    let bestInfluence = 0;
    let bestCarve = 0;

    for (const river of rivers) {
      for (let index = 0; index < river.points.length - 1; index += 1) {
        const start = river.points[index];
        const end = river.points[index + 1];
        const distance = distanceToSegment(x + 0.5, y + 0.5, start.x + 0.5, start.y + 0.5, end.x + 0.5, end.y + 0.5);
        const influence = clamp(1 - distance / (river.width * 1.9), 0, 1) * river.strength;

        if (influence > bestInfluence) {
          bestInfluence = influence;
          bestCarve = river.carve;
        }
      }
    }

    return {
      influence: bestInfluence,
      carve: bestCarve,
    };
  }

  function createIceFields(worldSeed) {
    const fields = [];
    const fieldCount = 5 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 613) * 4);

    for (let index = 0; index < fieldCount; index += 1) {
      fields.push({
        x: 6 + Math.floor(hash2(index, worldSeed * 0.03, 617) * (WORLD_SIZE - 12)),
        y: 6 + Math.floor(hash2(index, worldSeed * 0.04, 619) * (WORLD_SIZE - 12)),
        radius: 3.8 + hash2(index, worldSeed * 0.05, 631) * 4.6,
        strength: 0.54 + hash2(index, worldSeed * 0.06, 641) * 0.3,
      });
    }

    return fields;
  }

  function sampleIceFieldInfluence(x, y, fields) {
    let influence = 0;

    for (const field of fields) {
      const distance = Math.hypot(x - field.x, y - field.y);
      if (distance > field.radius) {
        continue;
      }

      const falloff = 1 - distance / field.radius;
      influence = Math.max(influence, field.strength * falloff * falloff);
    }

    return influence;
  }

  function createSmallFrozenLakes(worldSeed) {
    const lakes = [];
    const lakeCount = 8 + Math.floor(hash2(worldSeed * 0.01, worldSeed * 0.02, 647) * 5);
    const center = WORLD_SIZE * 0.5;

    for (let index = 0; index < lakeCount; index += 1) {
      const angle = hash2(index, worldSeed * 0.03, 653) * Math.PI * 2;
      const radius = 6 + hash2(index, worldSeed * 0.04, 659) * 22;
      const x = clamp(Math.round(center + Math.cos(angle) * radius + (-4 + hash2(index, worldSeed * 0.05, 661) * 8)), 5, WORLD_SIZE - 6);
      const y = clamp(Math.round(center + Math.sin(angle) * radius + (-4 + hash2(index, worldSeed * 0.06, 673) * 8)), 5, WORLD_SIZE - 6);
      lakes.push({
        x,
        y,
        radiusX: 2.2 + hash2(index, worldSeed * 0.07, 677) * 2.1,
        radiusY: 1.8 + hash2(index, worldSeed * 0.08, 683) * 2,
        strength: 0.62 + hash2(index, worldSeed * 0.09, 691) * 0.26,
      });
    }

    lakes.push({
      x: clamp(Math.round(center + 5 + hash2(worldSeed * 0.1, worldSeed * 0.11, 701) * 5), 7, WORLD_SIZE - 8),
      y: clamp(Math.round(center - 2 + hash2(worldSeed * 0.12, worldSeed * 0.13, 709) * 5), 7, WORLD_SIZE - 8),
      radiusX: 2.6,
      radiusY: 2.1,
      strength: 0.86,
    });

    return lakes;
  }

  function sampleSmallFrozenLakeInfluence(x, y, lakes) {
    let influence = 0;

    for (const lake of lakes) {
      const normalizedX = (x - lake.x) / lake.radiusX;
      const normalizedY = (y - lake.y) / lake.radiusY;
      const distance = Math.hypot(normalizedX, normalizedY);
      if (distance > 1) {
        continue;
      }

      const falloff = 1 - distance;
      influence = Math.max(influence, lake.strength * falloff * (0.78 + falloff * 0.48));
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

  function createLandmarkProp(x, y, worldSeed, kind, overrides = {}) {
    const baseGlow = overrides.baseGlow ?? 0.18 + hash2(x, y, 141 + worldSeed * 0.01) * 0.22;
    return {
      kind,
      x,
      y,
      baseGlow,
      glow: overrides.glow ?? baseGlow,
      phase: overrides.phase ?? hash2(x + worldSeed * 0.01, y, 147) * Math.PI * 2,
      pulse: overrides.pulse ?? 0.26 + hash2(x, y, 151 + worldSeed * 0.01) * 0.16,
      omen: overrides.omen ?? (kind === "moon-shrine" ? 0.24 : 0.08 + hash2(x, y, 157 + worldSeed * 0.01) * 0.08),
      ring: overrides.ring ?? hash2(x, y, 163 + worldSeed * 0.01),
      attention: overrides.attention ?? 0,
    };
  }

  function createCrystalProp(x, y, worldSeed, overrides = {}) {
    const baseGlow = overrides.baseGlow ?? 0.18 + hash2(x, y, 214 + worldSeed * 0.01) * 0.12;
    const crystal = {
      kind: "blue-crystal",
      x,
      y,
      baseGlow,
      glow: overrides.glow ?? baseGlow,
      resonance: overrides.resonance ?? 0,
      phase: overrides.phase ?? hash2(x, y, 219 + worldSeed * 0.01) * Math.PI * 2,
      size: overrides.size ?? 0.92 + hash2(x, y, 225 + worldSeed * 0.01) * 0.95,
      spread: overrides.spread ?? 2.4 + hash2(x, y, 229 + worldSeed * 0.01) * 1.4,
      shards: overrides.shards ?? 2 + Math.floor(hash2(x, y, 233 + worldSeed * 0.01) * 2),
      focusShard: overrides.focusShard ?? Math.floor(hash2(x, y, 237 + worldSeed * 0.01) * 2.99),
      lean: overrides.lean ?? (-0.26 + hash2(x, y, 239 + worldSeed * 0.01) * 0.52),
      plinthWidth: overrides.plinthWidth ?? 4.3 + hash2(x, y, 243 + worldSeed * 0.01) * 1.8,
      plinthHeight: overrides.plinthHeight ?? 1.8 + hash2(x, y, 247 + worldSeed * 0.01) * 0.7,
      gardenWidth: overrides.gardenWidth ?? 8 + hash2(x, y, 251 + worldSeed * 0.01) * 4,
      gardenHeight: overrides.gardenHeight ?? 2.6 + hash2(x, y, 257 + worldSeed * 0.01) * 1.2,
      attention: overrides.attention ?? 0,
      bloom: overrides.bloom ?? 0,
      motePhase: overrides.motePhase ?? hash2(x, y, 261 + worldSeed * 0.01) * Math.PI * 2,
    };
    crystal.focusShard = Math.min(crystal.focusShard, crystal.shards - 1);
    return crystal;
  }

  function createLampProp(x, y, height, worldSeed) {
    const baseGlow = 0.3 + hash2(x, y, 345 + worldSeed * 0.01) * 0.14;
    return {
      kind: "frost-lamp",
      x,
      y,
      baseGlow,
      glow: baseGlow,
      phase: hash2(x + worldSeed * 0.01, y, 351) * Math.PI * 2,
      poleHeight: 12 + Math.floor(hash2(x, y + worldSeed * 0.01, 357) * 4),
      sway: -0.35 + hash2(x, y, 363 + worldSeed * 0.01) * 0.7,
      flicker: 0.52,
      flare: 0,
      attention: 0,
      windLean: 0,
      emberPhase: hash2(x, y, 369 + worldSeed * 0.01) * Math.PI * 2,
    };
  }

  function ensureLandmarkNearCenter(tiles, landmarks, heights, worldSeed) {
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
          tile.landmark = createLandmarkProp(x, y, worldSeed, "moon-shrine", {
            baseGlow: 0.45,
            glow: 0.45,
            pulse: 0.52,
            omen: 0.34,
          });
          landmarks.push(tile.landmark);
          return;
        }
      }
    }
  }

  function ensureCrystalNearCenter(tiles, crystals, heights, worldSeed) {
    const center = Math.floor(WORLD_SIZE / 2);

    for (let radius = 3; radius < 16; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const x = center + offsetX;
          const y = center + offsetY;
          const tile = getTileFrom(tiles, x, y);
          if (!tile || tile.type === "ice" || tile.tree || tile.landmark || tile.crystal || tile.rock || tile.lamp || heights[y][x] < 2) {
            continue;
          }

          tile.crystal = createCrystalProp(x, y, worldSeed, {
            baseGlow: 0.28,
            glow: 0.28,
            resonance: 0.2,
            size: 1.22,
            spread: 2.9,
            shards: 3,
            focusShard: 1,
            lean: -0.08 + hash2(x, y, 245) * 0.16,
            plinthWidth: 5.2,
            plinthHeight: 2.2,
            gardenWidth: 10.5,
            gardenHeight: 3.2,
            bloom: 0.18,
          });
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

  function createFrostWisps(world) {
    const wisps = [];
    const center = WORLD_SIZE / 2;
    const anchors = [];

    const sortedCrystals = [...world.crystals].sort(
      (left, right) => Math.hypot(left.x - center, left.y - center) - Math.hypot(right.x - center, right.y - center)
    );
    sortedCrystals.slice(0, 7).forEach((crystal) => {
      anchors.push({
        anchorKind: "crystal",
        anchorX: crystal.x + 0.5,
        anchorY: crystal.y + 0.5,
        anchorZ: getHeight(crystal.x, crystal.y) + 0.32,
      });
    });

    const sortedLandmarks = [...world.landmarks].sort(
      (left, right) => Math.hypot(left.x - center, left.y - center) - Math.hypot(right.x - center, right.y - center)
    );
    sortedLandmarks.slice(0, 5).forEach((landmark) => {
      anchors.push({
        anchorKind: landmark.kind === "watch-stone" ? "watch-stone" : "shrine",
        anchorX: landmark.x + 0.5,
        anchorY: landmark.y + 0.5,
        anchorZ: getHeight(landmark.x, landmark.y) + (landmark.kind === "watch-stone" ? 0.42 : 0.62),
      });
    });

    const iceCandidates = [];
    for (const row of world.tiles) {
      for (const tile of row) {
        if (tile.type !== "ice") {
          continue;
        }

        const centerBias = 1 - Math.min(1, Math.hypot(tile.x - center, tile.y - center) / (WORLD_SIZE * 0.6));
        const crystalBias = samplePointPresenceFrom(world.crystals, tile.x + 0.5, tile.y + 0.5, 8);
        const landmarkBias = samplePointPresenceFrom(world.landmarks, tile.x + 0.5, tile.y + 0.5, 7);
        const featureBias = tile.iceFeature === "frozenRiver" ? 0.28 : tile.iceFeature === "frozenLake" ? 0.22 : 0.12;
        iceCandidates.push({
          tile,
          score: centerBias * 0.45 + crystalBias * 0.32 + landmarkBias * 0.14 + featureBias + hash2(tile.x, tile.y, world.icyTiles + 17) * 0.09,
        });
      }
    }

    iceCandidates
      .sort((left, right) => right.score - left.score)
      .slice(0, 8)
      .forEach(({ tile }) => {
        anchors.push({
          anchorKind: "ice-lane",
          anchorX: tile.x + 0.5,
          anchorY: tile.y + 0.5,
          anchorZ: tile.height + 0.2,
        });
      });

    anchors.forEach((anchor, index) => {
      const wispCount = anchor.anchorKind === "crystal" || anchor.anchorKind === "shrine" ? 2 : 1;
      for (let wispIndex = 0; wispIndex < wispCount; wispIndex += 1) {
        const seed = index * 5 + wispIndex + 1;
        wisps.push({
          anchorKind: anchor.anchorKind,
          anchorX: anchor.anchorX,
          anchorY: anchor.anchorY,
          anchorZ: anchor.anchorZ,
          phase: hash2(seed, 11, 877) * Math.PI * 2,
          speed: 0.8 + hash2(seed, 13, 881) * 0.95,
          loopRatio: 0.68 + hash2(seed, 17, 883) * 0.58,
          radiusX: 0.08 + hash2(seed, 19, 887) * (anchor.anchorKind === "ice-lane" ? 0.4 : 0.24),
          radiusY: 0.06 + hash2(seed, 23, 907) * (anchor.anchorKind === "ice-lane" ? 0.26 : 0.18),
          slideRadius: anchor.anchorKind === "ice-lane" ? 0.32 + hash2(seed, 29, 911) * 0.68 : 0,
          slideAngle: hash2(seed, 31, 919) * Math.PI * 2,
          rise:
            anchor.anchorKind === "shrine"
              ? 0.62 + hash2(seed, 37, 929) * 0.18
              : anchor.anchorKind === "watch-stone"
                ? 0.44 + hash2(seed, 41, 937) * 0.14
                : 0.3 + hash2(seed, 43, 941) * 0.2,
          pixelSize: anchor.anchorKind === "ice-lane" && hash2(seed, 47, 947) > 0.55 ? 1 : 2,
          tailLength: anchor.anchorKind === "ice-lane" ? 2 : 1,
        });
      }
    });

    return wisps;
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
          if (!isWalkableTile(tile, true, true)) {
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

  function findNearbyWalkableTile(centerX, centerY, minRadius, maxRadius, seed, options = {}) {
    const allowIce = Boolean(options.allowIce);
    const surfaceType = options.surfaceType || null;
    const preferIce = Boolean(options.preferIce);
    let best = null;
    const playerAnchor = state.player.active ? state.player : null;

    for (let radius = minRadius; radius <= maxRadius; radius += 1) {
      for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
          const tile = getTile(centerX + offsetX, centerY + offsetY);
          if (!isWalkableTile(tile, true, allowIce)) {
            continue;
          }
          if (surfaceType && tile.type !== surfaceType) {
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
            (preferIce && tile.type === "ice" ? -0.65 : 0) +
            (tile.type === "ice" && tile.iceFeature === "frozenLake" ? -0.18 : 0) +
            hash2(tile.x + seed, tile.y, 371) * 2;

          if (!best || desirability < best.desirability) {
            best = { x: tile.x, y: tile.y, desirability };
          }
        }
      }
    }

    return best;
  }

  function isWalkableTile(tile, avoidProps, allowIce = false) {
    if (!tile) {
      return false;
    }

    if (tile.type === "ice" && !allowIce) {
      return false;
    }

    if (!avoidProps) {
      return true;
    }

    return !tile.tree && !tile.landmark && !tile.crystal && !tile.rock && !tile.lamp;
  }

  function describeLeadGoalForStatus(actor) {
    switch (actor.goal) {
      case "evade":
        return actor.goalReason === "partner-warning" ? "responding to a warning" : "evading apex pressure";
      case "warmth":
        return actor.goalReason === "cold" ? "warming up" : "seeking cover";
      case "investigate":
        return actor.interest ? `checking ${actor.interest.kind.replace(/-/g, " ")}` : "investigating";
      case "investigate-partner-find":
        return "following a partner lead";
      case "regroup":
        return "regrouping";
      case "support-partner":
        return "protecting a partner";
      case "split-up":
        return "scouting ahead";
      case "trail":
        return actor.goalReason === "following-iceglass-lane"
          ? "following an iceglass lane"
          : actor.goalReason === "trail-reading"
            ? "reading fresh trails"
            : "looking around";
      case "glide":
        return "playing on the ice";
      case "rest":
        return "resting";
      case "rerouting":
        return "rerouting";
      default:
        return actor.intent.replace(/-/g, " ");
    }
  }

  function describeLeadNeedForStatus(actor) {
    const pressures = [
      { key: "warmth", score: 1 - actor.needs.warmth, label: "feeling the cold" },
      { key: "safety", score: 1 - actor.needs.safety, label: "staying cautious" },
      { key: "rest", score: 1 - actor.needs.rest, label: "needing a pause" },
      { key: "curiosity", score: actor.needs.curiosity, label: "curiosity rising" },
    ].sort((left, right) => right.score - left.score);

    return pressures[0].label;
  }

  function updateStatusLine() {
    if (state.slimepedia.open) {
      const selected = getSlimepediaEntries().find((entry) => entry.id === state.slimepedia.selectedId);
      statusLine.textContent = selected
        ? `slimepedia open · reading ${selected.name.toLowerCase()} · field notes updated`
        : "slimepedia open · field notes updated";
      return;
    }

    if (state.mode === "menu") {
      if (state.menu.notice) {
        statusLine.textContent = state.menu.notice;
        return;
      }

      if (state.menu.view === "settings") {
        statusLine.textContent = `settings open · audio ${state.audio.enabled ? "on" : "off"} · snowfall ${getSnowfallProfile().label} · fullscreen ${document.fullscreenElement ? "on" : "off"}`;
        return;
      }

      statusLine.textContent =
        state.menu.context === "pause"
          ? "pause menu open · resume the basin watch, open settings, or exit to title"
          : "title screen open · start, settings, or exit";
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
        : `camera following ${getFollowTarget() === state.wanderer ? "red slime" : "blue slime"}`;
    const leadActor = state.camera.mode === "free" ? getCameraTargetById(getAvailableFollowTargets()[0]) : getFollowTarget();
    const behavior = leadActor ? describeLeadGoalForStatus(leadActor) : "observing the storm";
    const need = leadActor ? describeLeadNeedForStatus(leadActor) : "snowfall steady";

    if (nearestSlime) {
      statusLine.textContent = `${prefix} · ${behavior} · ${nearestSlime.slime.title} nearby`;
      return;
    }

    if (nearest) {
      statusLine.textContent = `${prefix} · ${behavior} · ${nearest.kind.replace(/-/g, " ")} nearby`;
      return;
    }

    statusLine.textContent = `${prefix} · ${behavior} · ${need}`;
  }

  function topColor(tile) {
    if (tile.type === "ice") {
      if (tile.iceFeature === "frozenRiver") {
        return shade(palette.iceTop, 0.12);
      }
      if (tile.iceFeature === "iceField") {
        return shade(palette.iceTop, 0.05);
      }
      return palette.iceTop;
    }
    if (tile.type === "stone") {
      return palette.stoneTop;
    }
    if (tile.biome === "forest") {
      return shade(palette.snowTop, -0.08);
    }
    if (tile.biome === "snowPlains") {
      return palette.snowPlainsTop;
    }
    return palette.snowTop;
  }

  function sideColor(tile, side, tint) {
    if (tile.type === "ice") {
      return side === "left" ? shade("#39698f", tint) : shade(palette.iceSide, tint);
    }
    if (tile.type === "stone") {
      return side === "left" ? shade("#344a5d", tint) : shade(palette.stoneSide, tint);
    }
    if (tile.biome === "forest") {
      return side === "left" ? shade(palette.snowSide, tint - 0.08) : shade(palette.snowShadow, tint - 0.06);
    }
    if (tile.biome === "snowPlains") {
      return side === "left"
        ? shade(palette.snowPlainsSide, tint + 0.04)
        : shade(palette.snowPlainsShadow, tint + 0.03);
    }
    return side === "left" ? shade(palette.snowSide, tint) : shade(palette.snowShadow, tint);
  }

  function edgeColor(tile) {
    if (tile.type === "ice") {
      if (tile.iceFeature === "frozenRiver") {
        return "rgba(226, 248, 255, 0.62)";
      }
      return "rgba(214, 244, 255, 0.5)";
    }
    if (tile.type === "stone") {
      return "rgba(184, 207, 230, 0.35)";
    }
    if (tile.biome === "forest") {
      return "rgba(204, 228, 246, 0.28)";
    }
    if (tile.biome === "snowPlains") {
      return palette.snowPlainsEdge;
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

  function pointInDiamond(x, y, centerX, centerY, halfWidth, halfHeight) {
    return Math.abs(x - centerX) / halfWidth + Math.abs(y - centerY) / halfHeight <= 1;
  }

  function isPointInBox(x, y, centerX, centerY, halfWidth, halfHeight) {
    return Math.abs(x - centerX) <= halfWidth && Math.abs(y - centerY) <= halfHeight;
  }

  function distanceToSegment(px, py, ax, ay, bx, by) {
    const abX = bx - ax;
    const abY = by - ay;
    const lengthSquared = abX * abX + abY * abY;

    if (!lengthSquared) {
      return Math.hypot(px - ax, py - ay);
    }

    const t = clamp(((px - ax) * abX + (py - ay) * abY) / lengthSquared, 0, 1);
    const closestX = ax + abX * t;
    const closestY = ay + abY * t;
    return Math.hypot(px - closestX, py - closestY);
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

  function hashString(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return ((hash >>> 0) % 10000) / 10000;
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
