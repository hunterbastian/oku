# snow-mountains

`snow-mountains` is a static browser game built as a single-canvas, dark-fantasy snowfield. The current build is an observer experience: the main character and the secondary wanderer are both AI-controlled slime avatars, the camera follows them by default, and the player can switch into a free camera to inspect the world.

The art direction is intentionally narrow:

- voxel-inspired isometric terrain
- moonlit taiga palette with light blues, deep blues, muted ice tones, and restrained ember warmth in select accents
- persistent snowfall, fog, and low-contrast atmospheric lighting
- JetBrains Mono across the entire experience
- text-led menu UI rather than a traditional game HUD-heavy title screen

## Current Experience

The game starts on a text-only title card. Press `Enter` or click the start line to begin. Once in the scene:

- the player character is autonomous
- the wanderer NPC is autonomous
- snow slimes roam and chase nearby characters
- the camera follows the player by default
- the bottom observer HUD can switch to free camera, despawn characters, and respawn them

The game is not structured around levels, combat loops, inventory, or quests. It is a procedural mood-space built around traversal, atmosphere, and observation.

## Controls

### Title Screen

- `Enter` or click: begin watching
- `Esc`: toggle menu

### In Game

- `Free Camera` button: detach from player-follow mode
- `Follow Player` button: reattach camera to player
- `Despawn All`: remove both autonomous characters
- `Respawn All`: respawn them at seeded spawn points
- `W`, `A`, `S`, `D` or arrow keys: pan while in free camera
- hold `Shift`: faster free-camera pan
- click and drag on the canvas: pan while in free camera
- `F`: toggle fullscreen
- `Esc`: open or close the menu

## Feature Inventory

### Atmosphere and Rendering

- single HTML canvas render path
- isometric tile projection
- pixel-art snow, ice, stone, and side-face textures
- drifting multi-layer fog banks
- low-ground haze and atmosphere pass
- constant snowfall with layered depth
- aurora, moon glow, stars, and parallax mountain bands
- distinct slime-avatar rendering for the player and wanderer
- warm ember-accented observer UI, friendly slime highlights, and occasional lamp glow to soften the snow-plains mood
- reactive landmarks: moon shrines pulse and cast omen rings, frost lamps flicker in gusts, and blue crystals wake subtly when characters draw near
- fading snow tracks for avatar slimes and wild snow slimes

### World Generation

Each launch creates a fresh seeded world. The current world generator includes:

- snow plains
- snow forest patches
- small mountain clusters
- moonlit stone ridges
- frozen rivers
- frozen lakes
- ice fields
- small frozen lakes intended for sliding
- scattered rocks
- occasional frost lamps
- rune monoliths, watch-stones, and moon shrines
- blue crystal clusters

The generator also records counts in `window.render_game_to_text`, including biome totals and feature counts such as:

- `smallMountains`
- `frozenLakes`
- `icyRivers`
- `icyTiles`
- `tallTrees`
- `rocks`
- `lamps`
- `slimes`

### Characters and AI

There are two autonomous slime actors:

- `player`: the primary character the follow camera tracks
- `wanderer`: the secondary NPC

Both actors can:

- wander toward points of interest
- reroute when blocked
- pause and observe crystals or landmarks
- path onto ice
- glide across frozen lakes and icy surfaces

The current state payload exposes:

- `x`, `y`, `z`
- `facing`
- `mode`
- `intent`
- `surface`
- `sliding`

It also exposes ambient landmark summary counts through `ambient`, which is useful for deterministic validation of shrine, lamp, and crystal behavior.

### Enemies

Snow slimes are sparse, eye-only hostile creatures that:

- spawn procedurally at low density
- idle-hop when not engaged
- chase the nearest autonomous character
- switch intent between lurking, chasing, skittering, and menacing states

### Observer UI

The experience now has three main UI surfaces:

- title card
- bottom observer HUD
- bottom status line

The HUD supports observer controls. The status line reports the current camera context and nearby point of interest in lowercase mono text. The title card is deliberately text-only.

### Hover Inspection

Hovering the mouse over the world shows a small tooltip and updates the state payload. Hover resolution prioritizes:

1. player
2. npc
3. snow slime
4. props like trees, lamps, rocks, landmarks, and crystals
5. the tile below the cursor

Example hover labels:

- `player`
- `npc`
- `snow slime`
- `tree`
- `rock`
- `blue crystal`
- `ice · frozen river`
- `ice · frozen lake`
- `land · snow plains`

## Technical Overview

This project is intentionally simple at the file level.

- `index.html`: page shell, canvas, title card, HUD, and status line
- `styles.css`: all styling, layout, typography, HUD, menu, and tooltip presentation
- `game.js`: full game state, render loop, world generation, AI, UI sync, hover logic, and deterministic hooks
- `capture-fog.mjs`: local Playwright capture helper for deterministic validation
- `progress.md`: local working development log used during implementation

### Rendering Model

The game uses:

- a single fixed-size canvas (`640x360`)
- manual draw order
- tile projection from world coordinates to isometric screen coordinates
- layered passes for sky, mountains, fog, snow, world tiles, actors, and atmosphere

### State and Testing Hooks

Two browser hooks are exposed for deterministic testing:

- `window.render_game_to_text()`
- `window.advanceTime(ms)`

`render_game_to_text()` returns compact JSON that mirrors the visible state. This is the primary automation/debug surface for the project.

## Running Locally

There is no build step. Serve the directory with any static file server.

Examples:

```bash
python3 -m http.server 49499
```

or

```bash
npx serve .
```

Then open the local URL in a browser.

## Verification Workflow

The project uses two browser validation paths.

### 1. Standard Playwright Game Client

The bundled client from the local Codex skill library is used for consistency across iterations. In this repo it often records a `menu` state even when it still produces useful screenshots, so it is not the only verification path.

### 2. Deterministic Local Capture Helper

`capture-fog.mjs` is the reliable check path. It supports the following modes:

- `wander`
- `hud`
- `drag`
- `hover`
- `slide`
- `ambient`
- `tracks`

Example:

```bash
node capture-fog.mjs http://127.0.0.1:49499 output/frozen-lake-slide-check slide 320
```

This script:

- starts the game
- optionally performs a deterministic interaction burst
- captures screenshots
- writes JSON state snapshots
- records console/page errors if any occur

### Environment Note

`capture-fog.mjs` currently imports Playwright from a machine-specific global path:

`/Users/hunterbastian/.npm-global/lib/node_modules/playwright/index.js`

If this project is moved to another machine, that import path will need to be updated or replaced with a local dependency.

## Deployment

The project is a static site and is suitable for static hosting. It has previously been connected to GitHub and deployed through Vercel.

## Known Constraints

- the game is tuned for observation and atmosphere, not for mechanical depth
- the standard bundled Playwright client can still capture `mode: "menu"` while producing valid screenshots
- there is no audio layer yet
- there is no quest or objective system yet
- there is no persistence or save system

## Recommended Next Steps

- add ambient audio and wind/crunch loops
- add clearer objective framing if the experience should become more game-like
- add more environmental landmarks or rare events
- move Playwright to a project-local dependency if this repo will be shared
