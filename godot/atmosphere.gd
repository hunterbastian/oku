extends Node2D

const WIDTH = 960.0
const HEIGHT = 540.0

var game_time = 0.0
var wind = 0.0

var snowflakes: Array = []
var fog_banks: Array = []

func initialize() -> void:
	snowflakes = _create_snowflakes(80)
	fog_banks = _create_fog_banks()

func update_snowflakes(dt: float) -> void:
	var fall_boost = 0.96 + sin(game_time * 0.7) * 0.06 + cos(game_time * 0.34) * 0.04
	for flake in snowflakes:
		flake["phase"] += dt * flake["sway_speed"]
		flake["y"] += flake["fall_speed"] * fall_boost * dt
		flake["x"] += (wind * flake["wind_bias"] + sin(flake["phase"]) * flake["sway_amount"] + cos(flake["phase"] * 0.55) * flake["micro_drift"]) * dt
		flake["twinkle"] += dt * flake["twinkle_speed"]

		if flake["y"] > HEIGHT + 22:
			flake["y"] = -10.0 - NoiseUtils.hash2(flake["seed"], game_time * 18.0 + 4.0, 13) * 34.0
			flake["x"] = NoiseUtils.hash2(flake["seed"], game_time * 12.0 + 9.0, 17) * WIDTH
			flake["phase"] = NoiseUtils.hash2(flake["seed"], game_time * 20.0 + 41.0, 9) * TAU

		if flake["x"] < -18:
			flake["x"] = WIDTH + NoiseUtils.hash2(flake["seed"], game_time * 10.0 + 23.0, 5) * 10.0
		if flake["x"] > WIDTH + 18:
			flake["x"] = -NoiseUtils.hash2(flake["seed"], game_time * 10.0 + 31.0, 7) * 10.0

func update_fog_banks(dt: float) -> void:
	for bank in fog_banks:
		bank["x"] += (bank["speed"] + wind * bank["wind_influence"]) * dt
		bank["phase"] += dt * bank["phase_speed"]
		if bank["x"] - bank["width"] * 0.65 > WIDTH + 80:
			bank["x"] = -bank["width"] * 0.7 - NoiseUtils.hash2(bank["seed"], 71, 18) * 140.0

func _draw() -> void:
	# Front layers only (back layers drawn by AtmosphereBack node before iso renderer)
	_draw_fog_banks("front")
	_draw_snowflakes(1.15)
	_draw_snow_veil()
	_draw_atmosphere_overlay()

func _draw_snowflakes(depth_threshold: float) -> void:
	var snowfall_pulse = 0.96 + sin(game_time * 0.66) * 0.05
	for flake in snowflakes:
		var depth: float = flake["depth"]
		if (depth_threshold < 1.0 and depth >= 1.0) or (depth_threshold >= 1.0 and depth < 1.0):
			continue

		var alpha = 0.3 + depth * 0.45 + sin(flake["twinkle"]) * 0.1
		var px = roundf(flake["x"])
		var py = roundf(flake["y"])

		# Size and alpha by depth layer
		var size: float
		var body_alpha: float
		if depth > 1.24:
			size = 2.0
			body_alpha = alpha * snowfall_pulse * 0.7
		elif depth > 0.82:
			size = 1.5
			body_alpha = alpha * snowfall_pulse * 0.55
		else:
			size = 1.0
			body_alpha = alpha * snowfall_pulse * 0.35

		var col = Color(0.92, 0.96, 1.0, body_alpha)
		draw_rect(Rect2(px, py, size, size), col)

		# One extra pixel for larger flakes — cheap cross shape
		if size >= 1.5:
			draw_rect(Rect2(px - 1, py, 1, 1), Color(0.88, 0.94, 1.0, body_alpha * 0.5))
			draw_rect(Rect2(px, py - 1, 1, 1), Color(0.88, 0.94, 1.0, body_alpha * 0.4))

func _draw_snow_veil() -> void:
	var veil_alpha = 0.018 + absf(wind) * 0.006
	# Soft gradient veil — breathing with time
	var breath = sin(game_time * 0.14) * 0.004
	var steps = 12
	for i in steps:
		var t = float(i) / float(steps)
		var y_start = t * HEIGHT
		var band_h = HEIGHT / float(steps) + 1.0
		# Ease-in curve for bottom-heavy fog
		var curve = t * t
		var a = (veil_alpha + breath) * curve * 0.7
		draw_rect(Rect2(0, y_start, WIDTH, band_h), Color(0.82, 0.92, 1.0, a))

	# Gentle diagonal falling streaks — like wind-blown snow
	var streak_alpha = 0.012 + veil_alpha * 0.4
	var wind_offset = wind * 18.0
	var x = -60.0
	while x < WIDTH + 60:
		var fall = fmod(game_time * 88 + x * 0.28, HEIGHT + 100)
		var start_x = x + sin(game_time * 0.6 + x * 0.03) * 4.0 + wind_offset
		var start_y = fall - 60

		# Draw a soft diagonal streak
		for seg in 5:
			var seg_x = start_x + seg * 0.8
			var seg_y = start_y + seg * 8.0
			var seg_alpha = streak_alpha * (1.0 - float(seg) / 5.0) * 0.7
			draw_rect(Rect2(seg_x, seg_y, 1.2, 6.0), Color(0.88, 0.95, 1.0, seg_alpha))
		x += 72.0

func _draw_fog_banks(layer: String) -> void:
	for bank in fog_banks:
		if bank["layer"] != layer:
			continue

		var bob = sin(bank["phase"] + game_time * bank["bob_speed"]) * bank["bob_amount"]
		var drift_x: float = bank["x"] + sin(bank["phase"] * 0.7) * bank["sway"]
		var drift_y: float = bank["y"] + bob
		var alpha: float = bank["alpha"] + sin(bank["phase"]) * 0.03

		# Main fog body
		_draw_fog_ellipse(Vector2(drift_x, drift_y), bank["width"], bank["height"], alpha)

		# Wisps
		var wisp_count = 4 if bank["layer"] == "front" else 3
		for i in wisp_count:
			var offset = float(i) - (wisp_count - 1) / 2.0
			var wisp_x = drift_x + offset * bank["width"] * 0.28 + sin(bank["phase"] * 1.3 + i) * 8.0
			var wisp_y = drift_y + offset * 4.0 + cos(bank["phase"] * 1.1 + i) * 3.0
			_draw_fog_ellipse(Vector2(wisp_x, wisp_y), bank["width"] * 0.48, bank["height"] * 0.42, alpha * 0.34)

func _draw_atmosphere_overlay() -> void:
	# Vignette: darker edges
	# Approximate with overlapping rects at edges
	var edge_alpha = 0.4
	var steps = 8
	for i in steps:
		var t = float(i) / float(steps)
		var a = edge_alpha * t * t
		# Top
		draw_rect(Rect2(0, 0, WIDTH, 20.0 * (steps - i)), Color(0, 0, 0, a * 0.3))
		# Bottom
		draw_rect(Rect2(0, HEIGHT - 20.0 * (steps - i), WIDTH, 20.0 * (steps - i)), Color(0, 0, 0, a * 0.5))
		# Left
		draw_rect(Rect2(0, 0, 30.0 * (steps - i), HEIGHT), Color(0, 0, 0, a * 0.4))
		# Right
		draw_rect(Rect2(WIDTH - 30.0 * (steps - i), 0, 30.0 * (steps - i), HEIGHT), Color(0, 0, 0, a * 0.4))

	# Mist at bottom
	for i in 6:
		var t = float(i) / 6.0
		var y_start = HEIGHT * (0.42 + t * 0.58)
		var h = HEIGHT - y_start
		var a = 0.12 * t
		draw_rect(Rect2(0, y_start, WIDTH, h), Color(0.588, 0.776, 0.91, a))

	# Low fog glow spots
	for i in 3:
		var x = WIDTH * (0.18 + i * 0.31) + sin(game_time * (0.1 + i * 0.03)) * 24.0
		var y = HEIGHT * (0.75 + i * 0.03)
		var radius = 90.0 + i * 26.0
		var a = 0.05 + i * 0.018
		_draw_fog_ellipse(Vector2(x, y), radius, radius, a)

func _draw_fog_ellipse(center: Vector2, rx: float, ry: float, alpha: float) -> void:
	if rx <= 0 or ry <= 0 or alpha <= 0:
		return
	var points = PackedVector2Array()
	var segments = 8
	for i in segments:
		var angle = TAU * i / segments
		points.append(Vector2(center.x + cos(angle) * rx, center.y + sin(angle) * ry))
	if points.size() >= 3:
		draw_colored_polygon(points, Color(0.839, 0.937, 1.0, alpha * 0.5))

func _create_snowflakes(count: int) -> Array:
	var flakes: Array = []
	for i in count:
		var seed_val = float(i + 1)
		var depth = 0.42 + NoiseUtils.hash2(seed_val, 2, 3) * 1.28
		flakes.append({
			"seed": seed_val,
			"x": NoiseUtils.hash2(seed_val, 8, 17) * WIDTH,
			"y": NoiseUtils.hash2(seed_val, 9, 23) * HEIGHT,
			"depth": depth,
			"speed": 16.0 + depth * 20.0,
			"fall_speed": 18.0 + depth * 24.0,
			"drift": -2.0 + NoiseUtils.hash2(seed_val, 14, 4) * 4.0,
			"size": 1.0 + floor(depth * 1.8),
			"variant": int(NoiseUtils.hash2(seed_val, 31, 11) * 6),
			"phase": NoiseUtils.hash2(seed_val, 37, 15) * TAU,
			"sway_speed": 0.7 + NoiseUtils.hash2(seed_val, 38, 19) * 1.5,
			"sway_amount": 0.4 + depth * 0.9 + NoiseUtils.hash2(seed_val, 39, 21) * 0.7,
			"micro_drift": 0.18 + NoiseUtils.hash2(seed_val, 41, 7) * 0.45,
			"wind_bias": 0.7 + depth * 1.1,
			"twinkle": NoiseUtils.hash2(seed_val, 19, 12) * TAU,
			"twinkle_speed": 1.4 + NoiseUtils.hash2(seed_val, 27, 18) * 2.6,
		})
	return flakes

func _create_fog_banks() -> Array:
	var banks: Array = []
	for i in 6:
		var layer = "back" if i < 2 else "front"
		var base_width = 130.0 if layer == "back" else 156.0
		var base_height = 34.0 if layer == "back" else 42.0
		var y_val: float
		if layer == "back":
			y_val = 112.0 + NoiseUtils.hash2(i, 29, 12) * 58.0
		else:
			y_val = 206.0 + NoiseUtils.hash2(i, 41, 19) * 88.0
		banks.append({
			"seed": i + 1,
			"layer": layer,
			"x": NoiseUtils.hash2(i, 31, 18) * (WIDTH + 180.0) - 90.0,
			"y": y_val,
			"width": base_width + NoiseUtils.hash2(i, 33, 17) * 72.0,
			"height": base_height + NoiseUtils.hash2(i, 37, 14) * 20.0,
			"inner_radius": 10.0 + NoiseUtils.hash2(i, 47, 21) * 18.0,
			"alpha": (0.08 + NoiseUtils.hash2(i, 53, 28) * 0.035) if layer == "back" else (0.09 + NoiseUtils.hash2(i, 59, 22) * 0.05),
			"speed": (3.0 + NoiseUtils.hash2(i, 61, 32) * 3.0) if layer == "back" else (7.0 + NoiseUtils.hash2(i, 67, 13) * 5.0),
			"wind_influence": 4.0 if layer == "back" else 7.0,
			"phase": NoiseUtils.hash2(i, 43, 16) * TAU,
			"phase_speed": 0.18 + NoiseUtils.hash2(i, 71, 9) * 0.18,
			"bob_speed": 0.2 + NoiseUtils.hash2(i, 73, 11) * 0.2,
			"bob_amount": (4.0 + NoiseUtils.hash2(i, 79, 6) * 3.0) if layer == "back" else (7.0 + NoiseUtils.hash2(i, 83, 4) * 4.0),
			"sway": 8.0 if layer == "back" else 14.0,
			"rotation": (-0.06 + NoiseUtils.hash2(i, 89, 27) * 0.12) * (1.0 if layer == "back" else 1.6),
			"blend": "screen" if layer == "back" else "lighter",
		})
	return banks
