# Changelog

All notable changes to `snow-mountains` are documented here.

## Unreleased

### Added

- reactive ambient landmark behavior across moon shrines, rune monoliths, frost lamps, and blue crystals
- shrine pulse halos, omen rings, drifting motes, lamp embers, and crystal wake-up motes
- deterministic `ambient` capture mode in `capture-fog.mjs`
- fading snow footprints for humanoids and snow slimes
- deterministic `tracks` capture mode in `capture-fog.mjs`

### Changed

- made landmark props stateful instead of mostly static, so nearby characters and wind now influence their visual output
- extended the debug payload with ambient summary counts for awake shrines, flaring lamps, and active crystals
- changed the player and wanderer from humanoid figures into slime avatars, so every being in the world now renders as a slime
- changed movement traces from humanoid footprints into slime tracks for the player and wanderer
- warmed the observer UI with restrained ember accents while keeping the overall project in a blue-first palette
- warmed friendly slime avatars, frost lamps, and snow-plains lighting so the taiga feels slightly more lived-in without losing its cold-night atmosphere

## 0.1.0 - 2026-03-05

Initial playable release of the current observer-driven snow-taiga build.

### Added

- single-canvas isometric world renderer with snow, stone, and ice materials
- dark-fantasy taiga-night visual direction
- constant snowfall, fog banks, low-ground haze, aurora, moon glow, and atmospheric overlays
- autonomous player and autonomous wanderer NPC
- seeded procedural world generation
- biome distribution for snow plains, forest, mountain, and frozen lake terrain
- small mountain generation
- taller tree variants
- rocks and occasional frost lamps
- rune monoliths, watch-stones, moon shrines, and blue crystals
- sparse snow slime enemies that chase the nearest autonomous character
- observer HUD with free camera, despawn, and respawn controls
- free-camera keyboard panning
- free-camera click-and-drag panning
- hover tooltip inspection for actors, enemies, props, and terrain
- additional frozen rivers, ice fields, and small frozen lakes
- ice sliding for the player and wanderer
- deterministic browser hooks via `window.render_game_to_text()` and `window.advanceTime(ms)`
- Playwright-based local verification helper in `capture-fog.mjs`

### Changed

- shifted the experience away from direct control into an observer format where the main character is AI-driven
- removed the earlier pulse/space ability
- refined the snowfall several times toward a steadier, more readable pixel treatment
- restyled crystals into a calmer japandi-inspired form
- simplified the title screen into a text-only menu card
- reduced title-card typography to compact mono sizing with `13px` copy and a `14px` title line
- standardized the entire project on `JetBrains Mono`

### Fixed

- prevented forests from collapsing into a single early-map band by switching to real biome patch generation
- corrected free-camera limitations by adding drag-based panning
- made hover state deterministic and visible through both UI and JSON output
- allowed icy surfaces to become traversable for the main actors instead of acting like hard blockers

### Tooling and Verification

- added deterministic capture modes for HUD, free-camera drag, hover inspection, and frozen-lake sliding
- kept a detailed iterative development log in `progress.md`
- verified major features with screenshot and JSON artifact pairs throughout development
