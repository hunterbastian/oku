class_name WorldGenerator
extends RefCounted

const WORLD_SIZE = 128
const TILE_W = 28
const TILE_H = 14
const BLOCK_H = 12

# World data arrays
var heights: Array = []
var tiles: Array = []
var landmarks: Array = []
var crystals: Array = []
var rocks: Array = []
var lamps: Array = []
var slimes: Array = []
var small_mountains: Array = []
var forest_patches: Array = []
var biome_counts: Dictionary = {}
var tall_trees: int = 0
var world_seed: int = 0
var river_mask: Array = []

func build_world(p_seed: int) -> void:
	world_seed = p_seed
	heights = []
	tiles = []
	landmarks = []
	crystals = []
	rocks = []
	lamps = []
	slimes = []
	biome_counts = {"forest": 0, "snowPlains": 0, "mountain": 0, "frozenLake": 0}
	tall_trees = 0

	small_mountains = _create_small_mountain_peaks(world_seed)
	forest_patches = _create_forest_biome_patches(world_seed)

	var lake_mask: Array = []
	var terrain_seed = world_seed * 0.017
	var ridge_seed = world_seed * 0.021
	var drift_seed = world_seed * 0.027
	var basin_seed = world_seed * 0.031
	var biome_detail_seed = world_seed * 0.049

	# Pass 1: heights
	for y in WORLD_SIZE:
		heights.append([])
		lake_mask.append([])
		for x in WORLD_SIZE:
			var terrain = NoiseUtils.fractal_noise(
				x * 0.08 + terrain_seed,
				y * 0.08 - terrain_seed * 0.72,
				14.0 + world_seed * 0.13
			)
			var ridges_raw = NoiseUtils.fractal_noise(
				x * 0.045 + 21.0 + ridge_seed,
				y * 0.045 - 13.0 - ridge_seed * 0.45,
				3.0 + world_seed * 0.09
			)
			var ridges = 1.0 - absf(ridges_raw * 2.0 - 1.0)
			var drift = NoiseUtils.fractal_noise(
				x * 0.13 - 7.0 - drift_seed,
				y * 0.13 + 4.0 + drift_seed * 0.35,
				39.0 + world_seed * 0.11
			)
			var basin = NoiseUtils.fractal_noise(
				x * 0.06 + 19.0 + basin_seed,
				y * 0.06 - 9.0 - basin_seed * 0.4,
				77.0 + world_seed * 0.07
			)

			var nx = (x - WORLD_SIZE * 0.5) / (WORLD_SIZE * 0.5)
			var ny = (y - WORLD_SIZE * 0.5) / (WORLD_SIZE * 0.5)
			var radial = sqrt(nx * nx + ny * ny)
			var basin_pull = maxf(0.0, 0.38 - radial) * 7.5
			var mountain_lift = maxf(0.0, radial - 0.24) * 6.6
			var small_mountain_lift = _sample_small_mountain_lift(x, y, small_mountains)

			var height = 2 + int(terrain * 3.4 + ridges * 2.8 + drift * 1.3 + mountain_lift + small_mountain_lift - basin_pull)
			var frozen_basin = (
				((basin < 0.22 and terrain < 0.63 and radial < 0.58) or (radial < 0.2 and drift < 0.52))
				and small_mountain_lift < 0.8
			)

			if frozen_basin:
				height = 2 + int(drift * 1.2)

			height = clampi(height, 1, 9)
			heights[y].append(height)
			lake_mask[y].append(frozen_basin)

	# River generation
	river_mask = []
	for y in WORLD_SIZE:
		river_mask.append([])
		for x in WORLD_SIZE:
			river_mask[y].append(false)
	_generate_rivers(heights, lake_mask, river_mask, world_seed)

	# Pass 2: tiles
	for y in WORLD_SIZE:
		tiles.append([])
		for x in WORLD_SIZE:
			var height: int = heights[y][x]
			var slope = _local_slope(heights, x, y)
			var lake: bool = lake_mask[y][x]
			var mountain_influence = _sample_mountain_influence(x, y, small_mountains)
			var biome_detail = NoiseUtils.fractal_noise(
				x * 0.088 - biome_detail_seed,
				y * 0.088 + biome_detail_seed * 0.27,
				433.0 + world_seed * 0.025
			)
			var forest_influence = _sample_forest_biome_influence(x, y, forest_patches)
			var can_support_forest = slope <= 1.35 and height >= 2 and height <= 7
			var forest_signal = (
				forest_influence
				+ (biome_detail - 0.5) * 0.22
				+ (0.07 if height <= 5 else 0.0)
				- mountain_influence * 0.22
				- slope * 0.04
			)

			var biome: String
			if lake:
				biome = "frozenLake"
			elif mountain_influence > 0.34 or (height >= 8 and slope > 1):
				biome = "mountain"
			elif can_support_forest and forest_signal > 0.22:
				biome = "forest"
			else:
				biome = "snowPlains"
			biome_counts[biome] = biome_counts.get(biome, 0) + 1

			var tree_chance = NoiseUtils.hash2(x * 19.0 + world_seed * 0.013, y * 13.0 - world_seed * 0.009, 91.0 + world_seed * 0.05)
			var tree_variant_chance = NoiseUtils.hash2(x * 17.0 - world_seed * 0.01, y * 23.0 + world_seed * 0.015, 95.0 + world_seed * 0.02)
			var ruin_chance = NoiseUtils.hash2(x * 7.0 + world_seed * 0.007, y * 11.0 + world_seed * 0.014, 123.0 + world_seed * 0.04)
			var crystal_chance = NoiseUtils.hash2(x * 23.0 - world_seed * 0.011, y * 17.0 + world_seed * 0.018, 201.0 + world_seed * 0.03)
			var crystal_field = NoiseUtils.fractal_noise(
				x * 0.11 + 5.0 + world_seed * 0.009,
				y * 0.11 - 8.0 - world_seed * 0.012,
				203.0 + world_seed * 0.04
			)
			var slime_chance = NoiseUtils.hash2(x * 31.0 + world_seed * 0.012, y * 29.0 - world_seed * 0.018, 263.0 + world_seed * 0.021)
			var slime_field = NoiseUtils.fractal_noise(
				x * 0.12 - 6.0 + world_seed * 0.014,
				y * 0.12 + 8.0 - world_seed * 0.01,
				269.0 + world_seed * 0.03
			)
			var rock_chance = NoiseUtils.hash2(x * 29.0 + world_seed * 0.02, y * 31.0 - world_seed * 0.016, 271.0 + world_seed * 0.02)
			var rock_field = NoiseUtils.fractal_noise(
				x * 0.16 - 3.0 + world_seed * 0.01,
				y * 0.16 + 7.0 - world_seed * 0.008,
				287.0 + world_seed * 0.03
			)
			var lamp_chance = NoiseUtils.hash2(x * 37.0 - world_seed * 0.021, y * 41.0 + world_seed * 0.017, 303.0 + world_seed * 0.025)

			var is_river: bool = river_mask[y][x]

			var tile_type: String
			if lake:
				tile_type = "ice"
			elif is_river:
				tile_type = "river_ice"
			elif height >= 8 and slope > 1:
				tile_type = "stone"
			else:
				tile_type = "snow"

			var label: String
			if lake:
				label = "frozen lake"
			elif is_river:
				label = "frozen river"
			elif mountain_influence > 0.34:
				label = "small snow mountain"
			elif biome == "forest":
				label = "snow forest"
			elif biome == "snowPlains":
				label = "snow plains"
			elif height >= 8 and slope > 1:
				label = "moonlit ridge"
			else:
				label = "taiga snowfield"

			var tile = {
				"x": x, "y": y, "height": height, "slope": slope,
				"type": tile_type, "biome": biome, "label": label,
				"tree": "", "landmark": {}, "crystal": {}, "rock": {}, "lamp": {},
				"river": is_river
			}

			# Trees
			var tree_threshold = 0.68 if biome == "forest" else 0.972
			if tile_type == "snow" and slope <= 1.1 and height >= 2 and height <= 7 and tree_chance > tree_threshold:
				if biome == "forest" and tree_chance > 0.93 and tree_variant_chance > 0.78:
					tile["tree"] = "tall-ghostpine"
					tall_trees += 1
				elif biome == "forest" and tree_variant_chance > 0.9:
					tile["tree"] = "tall-fir"
					tall_trees += 1
				else:
					tile["tree"] = "ghostpine" if tree_chance > 0.94 else "fir"

			# Landmarks
			if not lake and not is_river and slope <= 1 and ruin_chance > 0.974:
				var lm = {
					"kind": "watch-stone" if ruin_chance > 0.988 else "rune-monolith",
					"x": x, "y": y,
					"glow": 0.18 + NoiseUtils.hash2(x, y, 141) * 0.22
				}
				tile["landmark"] = lm
				landmarks.append(lm)

			# Crystals
			if (not lake and not is_river and tile["tree"] == "" and tile["landmark"].is_empty()
				and slope <= 1 and height >= 2 and height <= 7
				and crystal_field > 0.43
				and crystal_chance > (0.968 if tile_type == "stone" else 0.979)):
				var cr = {
					"kind": "blue-crystal", "x": x, "y": y,
					"glow": 0.18 + NoiseUtils.hash2(x, y, 214) * 0.12,
					"resonance": 0.0,
					"phase": NoiseUtils.hash2(x, y, 219) * TAU,
					"size": 0.92 + NoiseUtils.hash2(x, y, 225) * 0.95,
					"spread": 2.4 + NoiseUtils.hash2(x, y, 229) * 1.4,
					"shards": 2 + int(NoiseUtils.hash2(x, y, 233) * 2),
					"focus_shard": int(NoiseUtils.hash2(x, y, 237) * 2.99),
					"lean": -0.26 + NoiseUtils.hash2(x, y, 239) * 0.52,
					"plinth_width": 4.3 + NoiseUtils.hash2(x, y, 243) * 1.8,
					"plinth_height": 1.8 + NoiseUtils.hash2(x, y, 247) * 0.7,
					"garden_width": 8.0 + NoiseUtils.hash2(x, y, 251) * 4.0,
					"garden_height": 2.6 + NoiseUtils.hash2(x, y, 257) * 1.2,
				}
				cr["focus_shard"] = mini(cr["focus_shard"], cr["shards"] - 1)
				tile["crystal"] = cr
				crystals.append(cr)

			# Rocks
			if (not lake and not is_river and tile["tree"] == "" and tile["landmark"].is_empty()
				and tile["crystal"].is_empty()
				and slope <= 1.35 and height >= 2 and height <= 8
				and rock_field > 0.41
				and rock_chance > (0.94 if tile_type == "stone" else 0.965)):
				var rk = _create_rock_prop(x, y, height, world_seed, tile_type)
				tile["rock"] = rk
				rocks.append(rk)

			# Lamps
			if (not lake and not is_river and tile["tree"] == "" and tile["landmark"].is_empty()
				and tile["crystal"].is_empty() and tile["rock"].is_empty()
				and slope <= 1 and height >= 2 and height <= 6
				and lamp_chance > 0.9976):
				var lp = _create_lamp_prop(x, y, height, world_seed)
				tile["lamp"] = lp
				lamps.append(lp)

			# Slimes
			if (tile_type == "snow" and tile["tree"] == ""
				and tile["landmark"].is_empty() and tile["crystal"].is_empty()
				and tile["rock"].is_empty() and tile["lamp"].is_empty()
				and slope <= 1 and height >= 2 and height <= 6
				and slime_field > 0.46
				and slime_chance > (0.972 if biome == "forest" else 0.986)):
				slimes.append(_create_snow_slime(x, y, height, world_seed, slimes.size()))

			tiles[y].append(tile)

	_ensure_landmark_near_center(tiles, landmarks, heights)
	_ensure_crystal_near_center(tiles, crystals, heights)
	_ensure_lamp_near_center(tiles, lamps, heights, world_seed)
	_ensure_slimes_near_center(tiles, slimes, heights, world_seed)

	# Rebuild final rocks/lamps from tiles
	rocks.clear()
	lamps.clear()
	for row in tiles:
		for tile in row:
			if not tile["rock"].is_empty():
				rocks.append(tile["rock"])
			if not tile["lamp"].is_empty():
				lamps.append(tile["lamp"])

func get_tile(x: int, y: int) -> Dictionary:
	if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
		return {}
	return tiles[y][x]

func get_height(x: int, y: int) -> int:
	if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
		return 0
	return heights[y][x]

func find_spawn() -> Dictionary:
	var center = WORLD_SIZE / 2
	var fallback = {}
	for radius in range(0, 18):
		for offset_y in range(-radius, radius + 1):
			for offset_x in range(-radius, radius + 1):
				var tile = get_tile(center + offset_x, center + offset_y)
				if tile.is_empty():
					continue
				if (tile["type"] == "snow" and tile["slope"] <= 1
					and tile["height"] >= 2 and tile["height"] <= 6
					and tile["tree"] == "" and tile["crystal"].is_empty()
					and tile["rock"].is_empty() and tile["lamp"].is_empty()):
					if _has_nearby_slime(slimes, tile["x"] + 0.5, tile["y"] + 0.5, 2.2):
						continue
					if tile["biome"] == "snowPlains":
						return tile
					if fallback.is_empty():
						fallback = tile
	if not fallback.is_empty():
		return fallback
	return tiles[center][center]

func find_wanderer_spawn(base_tile: Dictionary) -> Dictionary:
	for radius in range(2, 10):
		for offset_y in range(-radius, radius + 1):
			for offset_x in range(-radius, radius + 1):
				var tile = get_tile(base_tile["x"] + offset_x, base_tile["y"] + offset_y)
				if not _is_walkable_tile(tile, true):
					continue
				if _has_nearby_slime(slimes, tile["x"] + 0.5, tile["y"] + 0.5, 1.8):
					continue
				var dist = sqrt(offset_x * offset_x + offset_y * offset_y)
				if dist < 1.5:
					continue
				return tile
	return base_tile

func is_walkable_tile(tile: Dictionary, avoid_props: bool) -> bool:
	return _is_walkable_tile(tile, avoid_props)

func find_nearby_walkable_tile(center_x: int, center_y: int, min_radius: int, max_radius: int, seed: float, player_anchor: Dictionary) -> Dictionary:
	var best = {}
	var best_desirability = 999999.0
	for radius in range(min_radius, max_radius + 1):
		for offset_y in range(-radius, radius + 1):
			for offset_x in range(-radius, radius + 1):
				var tile = get_tile(center_x + offset_x, center_y + offset_y)
				if not _is_walkable_tile(tile, true):
					continue
				if not player_anchor.is_empty():
					var dist_to_player = sqrt(
						pow(tile["x"] + 0.5 - player_anchor.get("x", 0.0), 2) +
						pow(tile["y"] + 0.5 - player_anchor.get("y", 0.0), 2)
					)
					if dist_to_player < 1.3:
						continue
				var desirability = (
					absf(radius - (min_radius + max_radius) * 0.5)
					+ NoiseUtils.hash2(tile["x"] + seed, tile["y"], 371) * 2.0
				)
				if best.is_empty() or desirability < best_desirability:
					best = {"x": tile["x"], "y": tile["y"]}
					best_desirability = desirability
	return best

func find_approach_tile(target_x: int, target_y: int, origin_x: float, origin_y: float, player_anchor: Dictionary) -> Dictionary:
	var best = {}
	var best_score = 999999.0
	for radius in range(1, 3):
		for offset_y in range(-radius, radius + 1):
			for offset_x in range(-radius, radius + 1):
				var tile = get_tile(target_x + offset_x, target_y + offset_y)
				if not _is_walkable_tile(tile, true):
					continue
				var dist_from_origin = sqrt(
					pow(tile["x"] + 0.5 - origin_x, 2) +
					pow(tile["y"] + 0.5 - origin_y, 2)
				)
				var dist_from_player = INF
				if not player_anchor.is_empty():
					dist_from_player = sqrt(
						pow(tile["x"] + 0.5 - player_anchor.get("x", 0.0), 2) +
						pow(tile["y"] + 0.5 - player_anchor.get("y", 0.0), 2)
					)
				var score = dist_from_origin
				if not player_anchor.is_empty():
					score += maxf(0.0, 1.2 - dist_from_player) * 6.0
				if best.is_empty() or score < best_score:
					best = {"x": tile["x"], "y": tile["y"]}
					best_score = score
	return best

func find_closest_point(points: Array, actor_x: float, actor_y: float, radius: float) -> Dictionary:
	var closest = {}
	var closest_dist = INF
	for point in points:
		var dist = sqrt(pow(point["x"] + 0.5 - actor_x, 2) + pow(point["y"] + 0.5 - actor_y, 2))
		if dist > radius:
			continue
		if dist < closest_dist:
			closest = {"point": point, "distance": dist}
			closest_dist = dist
	return closest

# --- Private ---

func _is_walkable_tile(tile: Dictionary, avoid_props: bool) -> bool:
	if tile.is_empty():
		return false
	if tile["type"] == "ice" or tile["type"] == "river_ice":
		return false
	if not avoid_props:
		return true
	return tile["tree"] == "" and tile["landmark"].is_empty() and tile["crystal"].is_empty() and tile["rock"].is_empty() and tile["lamp"].is_empty()

func _has_nearby_slime(p_slimes: Array, x: float, y: float, radius: float) -> bool:
	for slime in p_slimes:
		if sqrt(pow(slime["x"] - x, 2) + pow(slime["y"] - y, 2)) < radius:
			return true
	return false

func _local_slope(p_heights: Array, x: int, y: int) -> float:
	var current: int = p_heights[y][x]
	var max_slope = 0.0
	for oy in range(-1, 2):
		for ox in range(-1, 2):
			var nx = x + ox
			var ny = y + oy
			if nx < 0 or ny < 0 or nx >= WORLD_SIZE or ny >= WORLD_SIZE:
				continue
			max_slope = maxf(max_slope, absf(current - p_heights[ny][nx]))
	return max_slope

func _create_small_mountain_peaks(ws: int) -> Array:
	var peaks: Array = []
	var center = WORLD_SIZE * 0.5
	var peak_count = 8 + int(NoiseUtils.hash2(ws * 0.01, ws * 0.02, 371) * 5)
	for i in peak_count:
		var angle = (TAU * i) / peak_count + NoiseUtils.hash2(i, ws * 0.01, 377) * 0.95
		var radius = 20.0 + NoiseUtils.hash2(i, ws * 0.02, 383) * 24.0
		var jx = -5.0 + NoiseUtils.hash2(i, ws * 0.03, 389) * 10.0
		var jy = -5.0 + NoiseUtils.hash2(i, ws * 0.04, 397) * 10.0
		var px = clampf(roundf(center + cos(angle) * radius + jx), 5, WORLD_SIZE - 6)
		var py = clampf(roundf(center + sin(angle) * radius + jy), 5, WORLD_SIZE - 6)
		peaks.append({
			"x": px, "y": py,
			"radius": 5.0 + NoiseUtils.hash2(i, ws * 0.05, 401) * 5.0,
			"height": 1.7 + NoiseUtils.hash2(i, ws * 0.06, 409) * 2.9,
			"shoulder": 0.45 + NoiseUtils.hash2(i, ws * 0.07, 419) * 0.35,
		})
	return peaks

func _sample_small_mountain_lift(x: int, y: int, peaks: Array) -> float:
	var total = 0.0
	for peak in peaks:
		var dist = sqrt(pow(x - peak["x"], 2) + pow(y - peak["y"], 2))
		if dist > peak["radius"]:
			continue
		var falloff = 1.0 - dist / peak["radius"]
		total += peak["height"] * falloff * falloff * (1.0 + peak["shoulder"] * falloff)
	return total

func _sample_mountain_influence(x: int, y: int, peaks: Array) -> float:
	var influence = 0.0
	for peak in peaks:
		var dist = sqrt(pow(x - peak["x"], 2) + pow(y - peak["y"], 2))
		if dist > peak["radius"] * 1.15:
			continue
		influence = maxf(influence, 1.0 - dist / (peak["radius"] * 1.15))
	return influence

func _create_forest_biome_patches(ws: int) -> Array:
	var patches: Array = []
	var center = WORLD_SIZE * 0.5
	var patch_count = 14 + int(NoiseUtils.hash2(ws * 0.01, ws * 0.02, 441) * 6)
	for i in patch_count:
		var angle = (TAU * i) / patch_count + NoiseUtils.hash2(i, ws * 0.01, 447) * 0.9
		var radius = 24.0 + NoiseUtils.hash2(i, ws * 0.02, 453) * 32.0
		var jx = -8.0 + NoiseUtils.hash2(i, ws * 0.03, 459) * 16.0
		var jy = -8.0 + NoiseUtils.hash2(i, ws * 0.04, 463) * 16.0
		var px = clampf(roundf(center + cos(angle) * radius + jx), 6, WORLD_SIZE - 7)
		var py = clampf(roundf(center + sin(angle) * radius + jy), 6, WORLD_SIZE - 7)
		patches.append({
			"x": px, "y": py,
			"radius": 14.0 + NoiseUtils.hash2(i, ws * 0.05, 467) * 10.0,
			"strength": 0.52 + NoiseUtils.hash2(i, ws * 0.06, 479) * 0.24,
			"softness": 0.62 + NoiseUtils.hash2(i, ws * 0.07, 487) * 0.32,
		})
	return patches

func _sample_forest_biome_influence(x: int, y: int, patches: Array) -> float:
	var influence = 0.0
	for patch in patches:
		var dist = sqrt(pow(x - patch["x"], 2) + pow(y - patch["y"], 2))
		if dist > patch["radius"]:
			continue
		var falloff = 1.0 - dist / patch["radius"]
		influence += patch["strength"] * falloff * (0.65 + patch["softness"] * 0.55)
	return minf(1.2, influence)

func _create_rock_prop(x: int, y: int, height: int, ws: int, tile_type: String) -> Dictionary:
	return {
		"kind": "ridge-rock" if tile_type == "stone" else "snow-rock",
		"x": x, "y": y,
		"pieces": 2 + int(NoiseUtils.hash2(x + ws * 0.01, y, 321) * 2),
		"size": 0.9 + NoiseUtils.hash2(x, y + ws * 0.01, 327) * 0.8,
		"spread": 3.0 + NoiseUtils.hash2(x, y, 333.0 + ws * 0.01) * 2.2,
		"lift": 1.6 + NoiseUtils.hash2(x, y, 339.0 + ws * 0.01) * 1.4,
		"snow_cap": tile_type == "snow",
	}

func _create_lamp_prop(x: int, y: int, _height: int, ws: int) -> Dictionary:
	return {
		"kind": "frost-lamp",
		"x": x, "y": y,
		"glow": 0.3 + NoiseUtils.hash2(x, y, 345.0 + ws * 0.01) * 0.14,
		"phase": NoiseUtils.hash2(x + ws * 0.01, y, 351) * TAU,
		"pole_height": 12.0 + floor(NoiseUtils.hash2(x, y + ws * 0.01, 357) * 4.0),
		"sway": -0.35 + NoiseUtils.hash2(x, y, 363.0 + ws * 0.01) * 0.7,
	}

func _create_snow_slime(x: int, y: int, height: int, ws: int, index: int) -> Dictionary:
	var seed_val = ws * 0.01 + index * 17.0 + x * 0.7 + y * 0.4
	return {
		"kind": "snow-slime",
		"active": true,
		"x": x + 0.5,
		"y": y + 0.5,
		"z": float(height),
		"facing": NoiseUtils.hash2(x, y, 521.0 + ws * 0.01) * TAU,
		"hop": NoiseUtils.hash2(x, y, 523.0 + ws * 0.01) * TAU,
		"pause_timer": NoiseUtils.hash2(x, y, 527.0 + ws * 0.01) * 0.35,
		"retarget_timer": 0.0,
		"target": {},
		"intent": "lurking",
		"squish": 0.0,
		"speed": 0.9 + NoiseUtils.hash2(x, y, 529.0 + ws * 0.01) * 0.42,
		"sight_range": 7.8 + NoiseUtils.hash2(x, y, 533.0 + ws * 0.01) * 2.8,
		"decision_count": 0,
		"seed": seed_val,
		"stride": 0.0,
	}

func _ensure_landmark_near_center(p_tiles: Array, p_landmarks: Array, p_heights: Array) -> void:
	var center = WORLD_SIZE / 2
	for radius in range(3, 14):
		for oy in range(-radius, radius + 1):
			for ox in range(-radius, radius + 1):
				var x = center + ox
				var y = center + oy
				if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
					continue
				var tile: Dictionary = p_tiles[y][x]
				if tile["type"] == "ice" or not tile["landmark"].is_empty() or not tile["rock"].is_empty() or not tile["lamp"].is_empty() or p_heights[y][x] < 3:
					continue
				tile["rock"] = {}
				tile["lamp"] = {}
				var lm = {"kind": "moon-shrine", "x": x, "y": y, "glow": 0.45}
				tile["landmark"] = lm
				p_landmarks.append(lm)
				return

func _ensure_crystal_near_center(p_tiles: Array, p_crystals: Array, p_heights: Array) -> void:
	var center = WORLD_SIZE / 2
	for radius in range(5, 16):
		for oy in range(-radius, radius + 1):
			for ox in range(-radius, radius + 1):
				var x = center + ox
				var y = center + oy
				if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
					continue
				var tile: Dictionary = p_tiles[y][x]
				if (tile["type"] == "ice" or tile["tree"] != ""
					or not tile["landmark"].is_empty() or not tile["crystal"].is_empty()
					or not tile["rock"].is_empty() or not tile["lamp"].is_empty()
					or p_heights[y][x] < 2):
					continue
				var cr = {
					"kind": "blue-crystal", "x": x, "y": y,
					"glow": 0.28, "resonance": 0.2,
					"phase": NoiseUtils.hash2(x, y, 241) * TAU,
					"size": 1.22, "spread": 2.9, "shards": 3,
					"focus_shard": 1,
					"lean": -0.08 + NoiseUtils.hash2(x, y, 245) * 0.16,
					"plinth_width": 5.2, "plinth_height": 2.2,
					"garden_width": 10.5, "garden_height": 3.2,
				}
				tile["crystal"] = cr
				p_crystals.append(cr)
				return

func _ensure_lamp_near_center(p_tiles: Array, p_lamps: Array, p_heights: Array, ws: int) -> void:
	var center = WORLD_SIZE / 2
	for radius in range(6, 18):
		for oy in range(-radius, radius + 1):
			for ox in range(-radius, radius + 1):
				var x = center + ox
				var y = center + oy
				if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
					continue
				var tile: Dictionary = p_tiles[y][x]
				if (tile["type"] == "ice" or tile["tree"] != ""
					or not tile["landmark"].is_empty() or not tile["crystal"].is_empty()
					or not tile["lamp"].is_empty() or p_heights[y][x] < 2):
					continue
				if sqrt(ox * ox + oy * oy) < 4.0:
					continue
				tile["rock"] = {}
				var lp = _create_lamp_prop(x, y, p_heights[y][x], ws)
				tile["lamp"] = lp
				p_lamps.append(lp)
				return

func _ensure_slimes_near_center(p_tiles: Array, p_slimes: Array, p_heights: Array, ws: int) -> void:
	var center = WORLD_SIZE / 2
	var nearby_count = 0
	for slime in p_slimes:
		if sqrt(pow(slime["x"] - (center + 0.5), 2) + pow(slime["y"] - (center + 0.5), 2)) < 12.0:
			nearby_count += 1
	var needed = maxi(0, 2 - nearby_count)
	for created in needed:
		var placed = false
		for radius in range(6, 16):
			if placed:
				break
			for oy in range(-radius, radius + 1):
				if placed:
					break
				for ox in range(-radius, radius + 1):
					var x = center + ox
					var y = center + oy
					if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
						continue
					var tile: Dictionary = p_tiles[y][x]
					if (tile["type"] != "snow" or tile["tree"] != ""
						or not tile["landmark"].is_empty() or not tile["crystal"].is_empty()
						or not tile["rock"].is_empty() or not tile["lamp"].is_empty()):
						continue
					if p_heights[y][x] < 2 or p_heights[y][x] > 6 or sqrt(ox * ox + oy * oy) < 5.0:
						continue
					if _has_nearby_slime(p_slimes, x + 0.5, y + 0.5, 1.8):
						continue
					p_slimes.append(_create_snow_slime(x, y, p_heights[y][x], ws, p_slimes.size() + created))
					placed = true
					break

	var total_needed = maxi(0, 5 - p_slimes.size())
	for created in total_needed:
		var placed = false
		for radius in range(10, 36):
			if placed:
				break
			for oy in range(-radius, radius + 1):
				if placed:
					break
				for ox in range(-radius, radius + 1):
					var x = center + ox
					var y = center + oy
					if x < 0 or y < 0 or x >= WORLD_SIZE or y >= WORLD_SIZE:
						continue
					var tile: Dictionary = p_tiles[y][x]
					if (tile["type"] != "snow" or tile["tree"] != ""
						or not tile["landmark"].is_empty() or not tile["crystal"].is_empty()
						or not tile["rock"].is_empty() or not tile["lamp"].is_empty()):
						continue
					if p_heights[y][x] < 2 or p_heights[y][x] > 6 or sqrt(ox * ox + oy * oy) < 8.0:
						continue
					if _has_nearby_slime(p_slimes, x + 0.5, y + 0.5, 2.2):
						continue
					p_slimes.append(_create_snow_slime(x, y, p_heights[y][x], ws, p_slimes.size() + created))
					placed = true
					break

func _generate_rivers(p_heights: Array, p_lake_mask: Array, p_river_mask: Array, p_seed: int) -> void:
	var num_rivers = 3 + int(NoiseUtils.hash2(p_seed, 77, 13) * 2)
	for r in num_rivers:
		var river_seed = p_seed * 7 + r * 131
		var start_x: int
		var start_y: int
		var edge = int(NoiseUtils.hash2(river_seed, 1, 3) * 4)
		match edge:
			0:
				start_x = 10 + int(NoiseUtils.hash2(river_seed, 2, 5) * (WORLD_SIZE - 20))
				start_y = 2
			1:
				start_x = WORLD_SIZE - 3
				start_y = 10 + int(NoiseUtils.hash2(river_seed, 3, 7) * (WORLD_SIZE - 20))
			2:
				start_x = 10 + int(NoiseUtils.hash2(river_seed, 4, 11) * (WORLD_SIZE - 20))
				start_y = WORLD_SIZE - 3
			_:
				start_x = 2
				start_y = 10 + int(NoiseUtils.hash2(river_seed, 5, 13) * (WORLD_SIZE - 20))
		var cx = start_x
		var cy = start_y
		var river_width_base = 1.0 + NoiseUtils.hash2(river_seed, 10, 17) * 1.5
		for step in WORLD_SIZE * 2:
			var width = int(river_width_base + sin(step * 0.15) * 0.7)
			for dy in range(-width, width + 1):
				for dx in range(-width, width + 1):
					var rx = cx + dx
					var ry = cy + dy
					if rx >= 1 and rx < WORLD_SIZE - 1 and ry >= 1 and ry < WORLD_SIZE - 1:
						if dx * dx + dy * dy <= width * width + 1:
							p_river_mask[ry][rx] = true
							p_heights[ry][rx] = maxi(1, p_heights[ry][rx] - 1)
			if cx >= 0 and cx < WORLD_SIZE and cy >= 0 and cy < WORLD_SIZE:
				if p_lake_mask[cy][cx]:
					break
			var best_x = cx
			var best_y = cy
			var best_h = 999.0
			var wander = NoiseUtils.hash2(river_seed + step, cx, cy)
			for ny in range(-1, 2):
				for nx in range(-1, 2):
					if nx == 0 and ny == 0:
						continue
					var tx = cx + nx
					var ty = cy + ny
					if tx < 1 or tx >= WORLD_SIZE - 1 or ty < 1 or ty >= WORLD_SIZE - 1:
						continue
					var h = float(p_heights[ty][tx]) + NoiseUtils.hash2(river_seed + step * 3, tx * 7, ty * 11) * 2.0
					if h < best_h:
						best_h = h
						best_x = tx
						best_y = ty
			if wander > 0.7:
				var perp_x = cx + (1 if wander > 0.85 else -1)
				var perp_y = cy + (1 if wander > 0.92 else -1)
				if perp_x >= 1 and perp_x < WORLD_SIZE - 1 and perp_y >= 1 and perp_y < WORLD_SIZE - 1:
					best_x = perp_x
					best_y = perp_y
			if best_x == cx and best_y == cy:
				break
			if best_x <= 1 or best_x >= WORLD_SIZE - 2 or best_y <= 1 or best_y >= WORLD_SIZE - 2:
				p_river_mask[best_y][best_x] = true
				break
			cx = best_x
			cy = best_y
