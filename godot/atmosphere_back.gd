extends Node2D
## Draws back fog banks and back snowflakes (before the isometric world)

const WIDTH = 960.0
const HEIGHT = 540.0

var game_time = 0.0
var wind = 0.0
var fog_banks: Array = []
var snowflakes: Array = []

func _draw() -> void:
	_draw_fog_banks("back")
	_draw_snowflakes(0.75)

func _draw_fog_banks(layer: String) -> void:
	for bank in fog_banks:
		if bank["layer"] != layer:
			continue
		var bob = sin(bank["phase"] + game_time * bank["bob_speed"]) * bank["bob_amount"]
		var drift_x: float = bank["x"] + sin(bank["phase"] * 0.7) * bank["sway"]
		var drift_y: float = bank["y"] + bob
		var alpha: float = bank["alpha"] + sin(bank["phase"]) * 0.03
		_draw_fog_ellipse(Vector2(drift_x, drift_y), bank["width"], bank["height"], alpha)
		var wisp_count = 4 if bank["layer"] == "front" else 3
		for i in wisp_count:
			var offset = float(i) - (wisp_count - 1) / 2.0
			var wisp_x = drift_x + offset * bank["width"] * 0.28 + sin(bank["phase"] * 1.3 + i) * 8.0
			var wisp_y = drift_y + offset * 4.0 + cos(bank["phase"] * 1.1 + i) * 3.0
			_draw_fog_ellipse(Vector2(wisp_x, wisp_y), bank["width"] * 0.48, bank["height"] * 0.42, alpha * 0.34)

func _draw_snowflakes(depth_threshold: float) -> void:
	var snowfall_pulse = 0.96 + sin(game_time * 0.66) * 0.05
	for flake in snowflakes:
		var depth: float = flake["depth"]
		if (depth_threshold < 1.0 and depth >= 1.0) or (depth_threshold >= 1.0 and depth < 1.0):
			continue
		var alpha = 0.34 + depth * 0.52 + sin(flake["twinkle"]) * 0.12
		var px = roundf(flake["x"])
		var py = roundf(flake["y"])
		var layer: int
		if depth > 1.24:
			layer = 2
		elif depth > 0.82:
			layer = 1
		else:
			layer = 0
		var pixel_size = 2.0 if layer == 2 else 1.0
		var body_alpha: float
		if layer == 0:
			body_alpha = alpha * snowfall_pulse * 0.5
		elif layer == 1:
			body_alpha = alpha * snowfall_pulse * 0.66
		else:
			body_alpha = alpha * snowfall_pulse * 0.8
		var fill: Color
		if layer == 0:
			fill = Color(0.812, 0.894, 0.949, body_alpha)
		elif layer == 1:
			fill = Color(0.886, 0.953, 1.0, body_alpha)
		else:
			fill = Color(0.937, 0.973, 1.0, body_alpha)
		draw_rect(Rect2(px, py, pixel_size, pixel_size), fill)

func _draw_fog_ellipse(center: Vector2, rx: float, ry: float, alpha: float) -> void:
	if rx <= 0 or ry <= 0 or alpha <= 0:
		return
	var points = PackedVector2Array()
	var segments = 16
	for i in segments:
		var angle = TAU * i / segments
		points.append(Vector2(center.x + cos(angle) * rx, center.y + sin(angle) * ry))
	if points.size() >= 3:
		draw_colored_polygon(points, Color(0.839, 0.937, 1.0, alpha * 0.5))
