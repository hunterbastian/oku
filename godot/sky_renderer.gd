extends Node2D

const WIDTH = 960.0
const HEIGHT = 540.0

var game_time = 0.0
var stars: Array = []
var mountain_bands: Array = []
var scroll_x = 0.0

func initialize() -> void:
	stars = _create_stars(64)
	mountain_bands = _create_mountain_bands()

func _draw() -> void:
	_draw_sky_gradient()
	_draw_stars()
	_draw_moon()
	_draw_aurora()
	_draw_mountain_bands()

func _draw_sky_gradient() -> void:
	# Draw sky as several horizontal bands to simulate gradient
	var steps = 12
	for i in steps:
		var t = float(i) / float(steps)
		var y_start = t * HEIGHT
		var band_h = HEIGHT / float(steps) + 1.0
		var c: Color
		if t < 0.62:
			var local_t = t / 0.62
			c = Palette.sky_top.lerp(Palette.sky_mid, local_t)
		else:
			var local_t = (t - 0.62) / 0.38
			c = Palette.sky_mid.lerp(Palette.sky_bottom, local_t)
		draw_rect(Rect2(0, y_start, WIDTH, band_h), c)

func _draw_stars() -> void:
	for star in stars:
		var twinkle = 0.35 + sin(game_time * star["speed"] + star["phase"]) * 0.2
		var alpha = 0.28 + twinkle
		var c = Color(0.816, 0.914, 1.0, alpha)
		draw_rect(Rect2(star["x"], star["y"], star["size"], star["size"]), c)

func _draw_moon() -> void:
	var moon_x = WIDTH * 0.77
	var moon_y = HEIGHT * 0.16

	# Warm moon glow (amber-cream, Ghibli feel)
	_draw_radial_glow(Vector2(moon_x, moon_y), 62.0, Color(0.95, 0.88, 0.75, 0.35), Color(0.90, 0.85, 0.72, 0.0))
	_draw_radial_glow(Vector2(moon_x, moon_y), 36.0, Color(0.98, 0.94, 0.85, 0.5), Color(0.95, 0.90, 0.80, 0.0))

	# Moon body — warm cream
	_draw_circle_filled(Vector2(moon_x, moon_y), 20.0, Palette.moon)

	# Crater shadow — warm gray
	_draw_circle_filled(Vector2(moon_x + 6, moon_y - 3), 17.0, Color(0.52, 0.48, 0.44, 0.2))

func _draw_aurora() -> void:
	var base_y = 86.0 + sin(game_time * 0.18) * 4.0
	for band in 3:
		var points = PackedVector2Array()
		var band_y = base_y + band * 22.0
		# Build top edge
		var x = -20.0
		while x <= WIDTH + 20.0:
			var sway = sin(game_time * 0.3 + x * 0.016 + band) * (10.0 + band * 4.0)
			points.append(Vector2(x, band_y + sway))
			x += 18.0
		# Close polygon upward
		points.append(Vector2(WIDTH + 20.0, -20.0))
		points.append(Vector2(-20.0, -20.0))

		if points.size() >= 3:
			var alpha = 0.04 + band * 0.015
			# Warmer aurora — soft green-teal with hints of pink (Ghibli northern lights)
			var c = Color(0.35 + band * 0.12, 0.72 - band * 0.06, 0.78 + band * 0.08, alpha)
			draw_colored_polygon(points, c)

func _draw_mountain_bands() -> void:
	for band in mountain_bands:
		var points = PackedVector2Array()
		points.append(Vector2(-20, HEIGHT))
		for i in band["points"].size():
			var pt: Dictionary = band["points"][i]
			var px: float = pt["x"] - scroll_x * band["parallax"]
			var py: float = pt["y"] + sin(game_time * 0.08 + i * 0.3) * band["drift"]
			points.append(Vector2(px, py))
		points.append(Vector2(WIDTH + 20, HEIGHT))
		if points.size() >= 3:
			draw_colored_polygon(points, band["color"])

func _draw_radial_glow(center: Vector2, radius: float, inner: Color, outer: Color) -> void:
	# Approximate radial gradient with concentric circles
	var steps = 5
	for i in range(steps, 0, -1):
		var t = float(i) / float(steps)
		var r = radius * t
		var c = outer.lerp(inner, 1.0 - t)
		_draw_circle_filled(center, r, c)

func _draw_circle_filled(center: Vector2, radius: float, color: Color) -> void:
	draw_circle(center, radius, color)

func _create_stars(count: int) -> Array:
	var result: Array = []
	for i in count:
		result.append({
			"x": NoiseUtils.hash2(i, 1, 22) * WIDTH,
			"y": NoiseUtils.hash2(i, 2, 24) * (HEIGHT * 0.48),
			"size": 2.0 if NoiseUtils.hash2(i, 6, 18) > 0.84 else 1.0,
			"speed": 0.5 + NoiseUtils.hash2(i, 7, 27) * 1.3,
			"phase": NoiseUtils.hash2(i, 8, 29) * TAU,
		})
	return result

func _create_mountain_bands() -> Array:
	return [
		# Far mountains — barely move, very dark, subtle
		_make_band(158, 28, 0.06, Color(0.035, 0.060, 0.095, 0.7), 0.5),
		_make_band(172, 36, 0.10, Color(0.045, 0.078, 0.120, 0.8), 0.7),
		# Mid mountains — original layers with stronger parallax spread
		_make_band(190, 46, 0.18, Color(0.055, 0.094, 0.145, 0.88), 1.1),
		_make_band(212, 58, 0.32, Color(0.071, 0.137, 0.196, 0.85), 1.5),
		# Near mountains — move faster, more detail
		_make_band(240, 68, 0.50, Color(0.114, 0.204, 0.282, 0.78), 2.0),
	]

func _make_band(base_y: float, amplitude: float, parallax: float, color: Color, drift: float) -> Dictionary:
	var points: Array = []
	var x = -40.0
	while x <= WIDTH + 40.0:
		var ridge = 1.0 - absf(NoiseUtils.fractal_noise(x * 0.013, base_y * 0.01, base_y) * 2.0 - 1.0)
		var y = base_y - ridge * amplitude - NoiseUtils.hash2(x, base_y, 17) * 10.0
		points.append({"x": x, "y": y})
		x += 18.0
	return {"points": points, "parallax": parallax, "color": color, "drift": drift}
