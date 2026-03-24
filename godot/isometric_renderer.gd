extends Node2D

const WIDTH = 960.0
const HEIGHT = 540.0
const TILE_W = 28.0
const TILE_H = 14.0
const BLOCK_H = 12.0
const WORLD_SIZE = 128

var world: WorldGenerator
var game_time = 0.0
var wind = 0.0
var cam_offset = Vector2.ZERO
var cam_focus = Vector2.ZERO
var cam_z = 0.0

var player: Actor
var wanderer: Actor
var slimes: Array = []

func _draw() -> void:
	if world == null:
		return
	_draw_world()

func project_tile(x: float, y: float, height: float) -> Vector2:
	return Vector2(
		(x - y) * (TILE_W / 2.0) + cam_offset.x,
		(x + y) * (TILE_H / 2.0) + cam_offset.y - height * BLOCK_H
	)

func _draw_world() -> void:
	var center_x = int(cam_focus.x)
	var center_y = int(cam_focus.y)

	# Tight visible range — only draw what's on screen
	var radius = 10
	var visible_tiles: Array = []
	for ty in range(center_y - radius, center_y + radius + 1):
		for tx in range(center_x - radius, center_x + radius + 1):
			var tile = world.get_tile(tx, ty)
			if tile.is_empty():
				continue
			visible_tiles.append(tile)

	# Sort isometric: back to front
	visible_tiles.sort_custom(func(a, b):
		var sa: int = a["x"] + a["y"]
		var sb: int = b["x"] + b["y"]
		if sa != sb:
			return sa < sb
		return a["x"] < b["x"]
	)

	# Draw tiles and props
	for tile in visible_tiles:
		var projected = project_tile(tile["x"], tile["y"], tile["height"])
		if projected.y > HEIGHT + 60 or projected.y < -120 or projected.x < -160 or projected.x > WIDTH + 160:
			continue

		_draw_tile(tile, projected)
		if tile["tree"] != "":
			_draw_tree(tile, projected)
		if not tile["rock"].is_empty():
			_draw_rock(tile, projected)
		if not tile["landmark"].is_empty():
			_draw_landmark(tile, projected)
		if not tile["lamp"].is_empty():
			_draw_lamp(tile, projected)
		if not tile["crystal"].is_empty():
			_draw_crystal(tile, projected)

	_draw_actors()

func _draw_tile(tile: Dictionary, projected: Vector2) -> void:
	var top = Vector2(projected.x, projected.y - TILE_H / 2.0)
	var right = Vector2(projected.x + TILE_W / 2.0, projected.y)
	var bottom = Vector2(projected.x, projected.y + TILE_H / 2.0)
	var left = Vector2(projected.x - TILE_W / 2.0, projected.y)

	var east_height = world.get_height(tile["x"] + 1, tile["y"])
	var south_height = world.get_height(tile["x"], tile["y"] + 1)
	var east_drop = maxf(0.0, tile["height"] - east_height)
	var south_drop = maxf(0.0, tile["height"] - south_height)

	var tint = 0.06 + (tile["height"] / 10.0) * 0.08

	# Left face (south drop)
	if south_drop > 0:
		var left_face = PackedVector2Array([
			left, bottom,
			Vector2(bottom.x, bottom.y + south_drop * BLOCK_H),
			Vector2(left.x, left.y + south_drop * BLOCK_H)
		])
		draw_colored_polygon(left_face, _side_color(tile, "left", tint))

	# Right face (east drop)
	if east_drop > 0:
		var right_face = PackedVector2Array([
			bottom, right,
			Vector2(right.x, right.y + east_drop * BLOCK_H),
			Vector2(bottom.x, bottom.y + east_drop * BLOCK_H)
		])
		draw_colored_polygon(right_face, _side_color(tile, "right", tint))

	# Top face
	var top_face = PackedVector2Array([top, right, bottom, left])
	draw_colored_polygon(top_face, _top_color(tile))

	# Edge stroke
	var edge_c = _edge_color(tile)
	_draw_polyline(top_face, edge_c)

	# Highlight
	if tile["type"] == "snow" or tile["type"] == "stone":
		draw_line(Vector2(top.x, top.y + 2), Vector2(right.x - 1, right.y + 1),
			Color(0.863, 0.937, 1.0, 0.24), 1.0)

	# Ice cracks
	if tile["type"] == "river_ice":
		# Animated cracks on frozen river
		var crack_c = Color(0.65, 0.88, 1.0, 0.35)
		var anim = sin(game_time * 0.4 + tile["x"] * 0.7 + tile["y"] * 0.5) * 2.0
		draw_line(Vector2(left.x + 3 + anim, left.y - 1), Vector2(right.x - 4, right.y + anim * 0.3), crack_c, 1.0)
		# Frost edges where river meets snow
		if tile.get("river", false):
			draw_line(Vector2(top.x, top.y + 1), Vector2(right.x - 2, right.y), Color(0.86, 0.94, 1.0, 0.25), 1.0)
			draw_line(Vector2(top.x, top.y + 1), Vector2(left.x + 2, left.y), Color(0.86, 0.94, 1.0, 0.25), 1.0)
	elif tile["type"] == "ice":
		var crack_c = Color(0.722, 0.937, 1.0, 0.3)
		draw_line(Vector2(left.x + 4, left.y), Vector2(right.x - 3, right.y - 2), crack_c, 1.0)
		draw_line(Vector2(left.x + 2, left.y + 3), Vector2(bottom.x, bottom.y - 2), crack_c, 1.0)

func _draw_tree(tile: Dictionary, projected: Vector2) -> void:
	var tall: bool = tile["tree"] == "tall-fir" or tile["tree"] == "tall-ghostpine"
	var ghostpine: bool = tile["tree"] == "ghostpine" or tile["tree"] == "tall-ghostpine"
	var sway = sin(game_time * 0.9 + tile["x"] * 0.8 + tile["y"] * 0.35) * 1.5
	var base_x = projected.x + sway
	var base_y = projected.y - 3.0
	var shadow_w = 12.0 if tall else 9.0
	var trunk_w = 5.0 if tall else 4.0
	var trunk_h = 24.0 if tall else 16.0
	var lower_w = 28.0 if tall else 22.0
	var middle_w = 22.0 if tall else 18.0
	var upper_w = 16.0 if tall else 12.0
	var top_w = 10.0 if tall else 0.0

	# Shadow
	_draw_ellipse(Vector2(base_x, base_y + 5), shadow_w, 4.4, Color(0, 0, 0, 0.18))

	# Trunk
	draw_rect(Rect2(roundf(base_x - trunk_w / 2.0), roundf(base_y - 6 - trunk_h), trunk_w, trunk_h), Palette.bark)

	# Layers
	_draw_tree_layer(base_x, base_y - 6 - trunk_h, lower_w, 14.0 if tall else 12.0, Palette.pine_dark, Palette.branch_snow)
	_draw_tree_layer(base_x, base_y - 14 - trunk_h, middle_w, 12.0 if tall else 10.0, Palette.pine_mid, Color(0.847, 0.937, 1.0, 0.7))
	_draw_tree_layer(base_x, base_y - 22 - trunk_h, upper_w, 10.0 if tall else 8.0, Color("234862"), Color(0.847, 0.937, 1.0, 0.8))
	if tall:
		_draw_tree_layer(base_x, base_y - 30 - trunk_h, top_w, 7.0, Color("2a536f"), Color(0.886, 0.957, 1.0, 0.82))

	# Ghostpine glow
	if ghostpine:
		var glow_r = 19.0 if tall else 16.0
		var glow_y = base_y - trunk_h - (18.0 if tall else 8.0)
		_draw_ellipse(Vector2(base_x, glow_y), glow_r, glow_r, Color(0.498, 0.78, 1.0, 0.12))

func _draw_tree_layer(x: float, y: float, w: float, h: float, fill: Color, frost: Color) -> void:
	var points = PackedVector2Array([
		Vector2(x, y - h),
		Vector2(x + w / 2.0, y),
		Vector2(x, y + h * 0.15),
		Vector2(x - w / 2.0, y)
	])
	draw_colored_polygon(points, fill)
	# Frost line
	draw_line(Vector2(x, y - h + 2), Vector2(x + w / 2.0 - 2, y - 1), frost, 1.0)

func _draw_rock(tile: Dictionary, projected: Vector2) -> void:
	var rock: Dictionary = tile["rock"]
	var base_x = projected.x
	var base_y = projected.y + 1.0

	# Shadow
	_draw_ellipse(Vector2(base_x, base_y + 4), 7.0 + rock["size"] * 2.0, 3.5, Color(0, 0, 0, 0.16))

	for i in rock["pieces"]:
		var offset = float(i) - (rock["pieces"] - 1) / 2.0
		var piece_x = base_x + offset * rock["spread"]
		var piece_y = base_y - rock["lift"] + absf(offset) * 1.6
		var w = 3.4 + rock["size"] * 2.2 - absf(offset) * 0.8
		var h = 4.2 + rock["size"] * 1.7 - absf(offset) * 0.7

		# Shadow body
		var shadow_pts = PackedVector2Array([
			Vector2(piece_x - w, piece_y + 1.5),
			Vector2(piece_x - w * 0.42, piece_y - h * 0.6),
			Vector2(piece_x + w * 0.46, piece_y - h * 0.44),
			Vector2(piece_x + w, piece_y + 0.8),
			Vector2(piece_x + w * 0.25, piece_y + h * 0.68),
			Vector2(piece_x - w * 0.7, piece_y + h * 0.5)
		])
		draw_colored_polygon(shadow_pts, Palette.rock_shadow)

		# Mid body
		var mid_pts = PackedVector2Array([
			Vector2(piece_x - w * 0.72, piece_y + 1),
			Vector2(piece_x - w * 0.3, piece_y - h * 0.5),
			Vector2(piece_x + w * 0.5, piece_y - h * 0.2),
			Vector2(piece_x + w * 0.16, piece_y + h * 0.52),
			Vector2(piece_x - w * 0.48, piece_y + h * 0.44)
		])
		draw_colored_polygon(mid_pts, Palette.rock_mid)

		# Top face
		var top_pts = PackedVector2Array([
			Vector2(piece_x - w * 0.28, piece_y - h * 0.45),
			Vector2(piece_x + w * 0.3, piece_y - h * 0.22),
			Vector2(piece_x + w * 0.05, piece_y + h * 0.08),
			Vector2(piece_x - w * 0.36, piece_y - h * 0.02)
		])
		draw_colored_polygon(top_pts, Palette.rock_top)

		# Snow cap
		if rock["snow_cap"] and i == 0:
			draw_rect(Rect2(
				roundf(piece_x - w * 0.28), roundf(piece_y - h * 0.5),
				roundf(w * 0.55), 2.0
			), Color(0.859, 0.933, 0.988, 0.86))

func _draw_landmark(tile: Dictionary, projected: Vector2) -> void:
	var glow_strength: float = tile["landmark"]["glow"]
	var base_x = projected.x
	var base_y = projected.y - 2.0

	# Shadow
	_draw_ellipse(Vector2(base_x, base_y + 5), 8.0, 3.0, Color(0, 0, 0, 0.2))

	# Stone pillars
	draw_rect(Rect2(roundf(base_x - 3), roundf(base_y - 20), 6, 18), Palette.ruin)
	draw_rect(Rect2(roundf(base_x - 10), roundf(base_y - 14), 4, 12), Palette.ruin)
	draw_rect(Rect2(roundf(base_x + 6), roundf(base_y - 16), 4, 14), Palette.ruin)

	# Rune lines
	var rune_alpha = 0.18 + glow_strength * 0.45
	draw_rect(Rect2(roundf(base_x - 1), roundf(base_y - 16), 2, 10), Color(0.58, 0.843, 1.0, rune_alpha))
	draw_rect(Rect2(roundf(base_x - 8), roundf(base_y - 10), 1, 5), Color(0.58, 0.843, 1.0, rune_alpha))
	draw_rect(Rect2(roundf(base_x + 7), roundf(base_y - 12), 1, 5), Color(0.58, 0.843, 1.0, rune_alpha))

	# Glow aura
	var aura_alpha = 0.06 + glow_strength * 0.16
	var aura_r = 18.0 + glow_strength * 12.0
	_draw_ellipse(Vector2(base_x, base_y - 12), aura_r, aura_r, Color(0.498, 0.78, 1.0, aura_alpha))

func _draw_lamp(tile: Dictionary, projected: Vector2) -> void:
	var lamp: Dictionary = tile["lamp"]
	var flicker = 0.88 + sin(game_time * 3.4 + lamp["phase"]) * 0.08
	var glow_strength: float = lamp["glow"] * flicker
	var base_x = projected.x
	var base_y = projected.y - 1.0
	var pole_h: float = lamp["pole_height"]
	var sway_val: float = lamp["sway"]

	# Shadow
	_draw_ellipse(Vector2(base_x, base_y + 5), 8.0, 3.2, Color(0, 0, 0, 0.16))

	# Ground glow
	var ground_glow_alpha = 0.04 + glow_strength * 0.16
	_draw_ellipse(Vector2(base_x, base_y + 4), 20.0, 10.0 + glow_strength * 16.0, Color(0.518, 0.737, 0.91, ground_glow_alpha))

	# Pole
	draw_line(Vector2(base_x, base_y + 2), Vector2(base_x + sway_val, base_y - pole_h), Palette.lamp_pole, 2.0)

	# Arm
	draw_line(
		Vector2(base_x + sway_val, base_y - pole_h + 1),
		Vector2(base_x + 5 + sway_val, base_y - pole_h + 1),
		Palette.lamp_metal, 2.0
	)

	# Bracket
	draw_rect(Rect2(roundf(base_x + 3 + sway_val), roundf(base_y - pole_h + 1), 2, 2), Palette.lamp_metal)

	# Light glow
	var light_alpha = 0.08 + glow_strength * 0.24
	var light_r = 12.0 + glow_strength * 10.0
	_draw_ellipse(Vector2(base_x + 4 + sway_val, base_y - pole_h + 4), light_r, light_r, Color(0.745, 0.894, 1.0, light_alpha))

	# Glass
	draw_rect(Rect2(roundf(base_x + 2 + sway_val), roundf(base_y - pole_h + 2), 4, 5), Palette.lamp_glass)
	var inner_alpha = 0.3 + glow_strength * 0.45
	draw_rect(Rect2(roundf(base_x + 3 + sway_val), roundf(base_y - pole_h + 3), 2, 3), Color(0.518, 0.737, 0.91, inner_alpha))

func _draw_crystal(tile: Dictionary, projected: Vector2) -> void:
	var crystal: Dictionary = tile["crystal"]
	var shimmer = 0.52 + sin(game_time * 1.55 + crystal["phase"]) * 0.22
	var glow_strength: float = crystal["glow"] + crystal["resonance"] * 0.24 + shimmer * 0.08
	var base_x = projected.x
	var base_y = projected.y - 1.0

	# Garden rings
	var ring_alpha = 0.12 + crystal["resonance"] * 0.06
	for ring in 3:
		_draw_ellipse_outline(
			Vector2(base_x, base_y + 4 + ring * 0.5),
			crystal["garden_width"] - ring * 3.0,
			crystal["garden_height"] - ring,
			Color(0.875, 0.933, 0.969, ring_alpha)
		)

	# Shadow
	_draw_ellipse(Vector2(base_x, base_y + 5), crystal["garden_width"] * 0.52, 3.2, Color(0, 0, 0, 0.14))

	# Plinth
	_draw_ellipse(Vector2(base_x, base_y + 2.5), crystal["plinth_width"], crystal["plinth_height"], Palette.crystal_stone)
	_draw_ellipse(Vector2(base_x, base_y + 1.5), crystal["plinth_width"] - 2.0, maxf(1.2, crystal["plinth_height"] - 1.2), Color(0.925, 0.965, 0.988, 0.18))

	# Glow aura
	var aura_alpha = 0.04 + glow_strength * 0.14
	_draw_ellipse(
		Vector2(base_x, base_y - crystal["size"] * 5),
		crystal["garden_width"] * 0.92,
		10.0 + crystal["size"] * 6.0 + glow_strength * 10.0,
		Color(0.737, 0.878, 0.941, aura_alpha)
	)

	# Shards
	for i in crystal["shards"]:
		var offset = float(i) - (crystal["shards"] - 1) / 2.0
		var sway_val = sin(game_time * 0.9 + crystal["phase"] + i * 0.7) * 0.22
		var shard_x = base_x + offset * crystal["spread"] + sway_val
		var shard_h: float = crystal["size"] * (9.0 + (4.5 if i == crystal["focus_shard"] else 0.0) + i * 0.6)
		var shard_w: float = 2.3 if i == crystal["focus_shard"] else 1.8
		var lean: float = crystal["lean"] + offset * 0.45

		var fill = Palette.crystal_core if i == crystal["focus_shard"] else Palette.crystal_mid
		var shard_pts = PackedVector2Array([
			Vector2(shard_x, base_y - shard_h),
			Vector2(shard_x + shard_w + lean, base_y - shard_h * 0.3),
			Vector2(shard_x + shard_w * 0.55, base_y + 1),
			Vector2(shard_x - shard_w * 0.9, base_y + 0.5)
		])
		draw_colored_polygon(shard_pts, fill)

		# Edge highlight
		draw_line(
			Vector2(shard_x, base_y - shard_h),
			Vector2(shard_x - shard_w * 0.78, base_y + 0.5),
			Color(0.976, 0.992, 1.0, 0.46 + shimmer * 0.18), 1.0
		)

		# Inner edge
		draw_line(
			Vector2(shard_x + shard_w * 0.48, base_y - shard_h * 0.24),
			Vector2(shard_x + shard_w * 0.24, base_y + 0.5),
			Color(0.298, 0.4, 0.463, 0.24 + glow_strength * 0.1), 1.0
		)

		# Highlight pixel
		var highlight_y = base_y - shard_h * (0.36 + ((sin(game_time * 1.6 + crystal["phase"]) + 1) * 0.16))
		draw_rect(Rect2(roundf(shard_x), roundf(highlight_y), 1, 1), Color(0.976, 0.992, 1.0, 0.16 + shimmer * 0.18))

	# Base shadow line
	draw_rect(Rect2(roundf(base_x - 2), roundf(base_y + 1), 4, 1), Color(0.298, 0.4, 0.463, 0.26 + glow_strength * 0.12))

func _draw_actors() -> void:
	var actor_list: Array = []
	if player != null and player.active:
		actor_list.append({"kind": "player", "actor": player})
	if wanderer != null and wanderer.active:
		actor_list.append({"kind": "wanderer", "actor": wanderer})
	for slime in slimes:
		if slime.get("active", false):
			actor_list.append({"kind": "slime", "actor": slime})

	actor_list.sort_custom(func(a, b):
		var ay: float
		var by: float
		if a["kind"] == "slime":
			ay = project_tile(a["actor"]["x"], a["actor"]["y"], a["actor"]["z"]).y
		else:
			ay = project_tile(a["actor"].x, a["actor"].y, a["actor"].z).y
		if b["kind"] == "slime":
			by = project_tile(b["actor"]["x"], b["actor"]["y"], b["actor"]["z"]).y
		else:
			by = project_tile(b["actor"].x, b["actor"].y, b["actor"].z).y
		return ay < by
	)

	for entry in actor_list:
		if entry["kind"] == "player":
			_draw_player_actor(entry["actor"])
		elif entry["kind"] == "wanderer":
			_draw_wanderer_actor(entry["actor"])
		else:
			_draw_snow_slime(entry["actor"])

func _draw_player_actor(actor: Actor) -> void:
	var bob = sin(actor.stride) * 1.4
	var projected = project_tile(actor.x, actor.y, actor.z)
	var x = roundf(projected.x)
	var y = roundf(projected.y + bob - 10)

	var sway = _get_cloak_sway(actor, 1.0)

	# Shadow
	_draw_ellipse(Vector2(projected.x, projected.y + 4), 7.0, 3.0, Palette.shadow)

	# Lantern glow
	if actor.lantern > 0:
		var glow_alpha = 0.08 + actor.lantern * 0.12
		var glow_r = 28.0 + actor.lantern * 18.0
		_draw_ellipse(Vector2(projected.x, projected.y - 8), glow_r, glow_r, Color(0.498, 0.78, 1.0, glow_alpha))

	# Cloak body
	var cloak_pts = PackedVector2Array([
		Vector2(x, y - 12),
		Vector2(x + 5 + sway["shoulder_shift"], y - 2),
		Vector2(x + 4 + sway["hem_shift"], y + 9 - sway["hem_lift"] * 0.1),
		Vector2(x + sway["center_pull"], y + 12 + sway["hem_lift"]),
		Vector2(x - 4 + sway["hem_shift"] * 0.65, y + 9 + sway["hem_lift"] * 0.18),
		Vector2(x - 5 + sway["shoulder_shift"], y - 2)
	])
	draw_colored_polygon(cloak_pts, Palette.cloak)

	# Trim line
	draw_line(
		Vector2(x + 1, y - 10),
		Vector2(x + sway["center_pull"] * 0.45, y + 7 + sway["hem_lift"] * 0.2),
		Palette.cloak_trim, 1.0
	)

	# Head
	_draw_circle_filled(Vector2(x, y - 14), 4.0, Color("d7e7f5"))

	# Eyes
	draw_rect(Rect2(x - 2, y - 15, 1, 1), Palette.eye)
	draw_rect(Rect2(x + 1, y - 15, 1, 1), Palette.eye)

func _draw_wanderer_actor(actor: Actor) -> void:
	var bob = sin(actor.stride) * 1.1
	var projected = project_tile(actor.x, actor.y, actor.z)
	var x = roundf(projected.x)
	var y = roundf(projected.y + bob - 8)

	var sway = _get_cloak_sway(actor, 0.72)

	# Shadow
	_draw_ellipse(Vector2(projected.x, projected.y + 4), 6.0, 2.5, Color(0, 0, 0, 0.14))

	# Lantern glow
	if actor.lantern > 0:
		var glow_alpha = 0.05 + actor.lantern * 0.12
		var glow_r = 16.0 + actor.lantern * 16.0
		_draw_ellipse(Vector2(projected.x, projected.y - 6), glow_r, glow_r, Color(0.882, 0.937, 0.965, glow_alpha))

	# Cloak
	var cloak_pts = PackedVector2Array([
		Vector2(x, y - 10),
		Vector2(x + 4 + sway["shoulder_shift"], y - 2),
		Vector2(x + 3 + sway["hem_shift"], y + 7 - sway["hem_lift"] * 0.08),
		Vector2(x + sway["center_pull"] * 0.75, y + 8.5 + sway["hem_lift"] * 0.7),
		Vector2(x - 3 + sway["hem_shift"] * 0.58, y + 7 + sway["hem_lift"] * 0.14),
		Vector2(x - 4 + sway["shoulder_shift"], y - 2)
	])
	draw_colored_polygon(cloak_pts, Palette.wanderer_cloak)

	# Trim
	draw_line(
		Vector2(x + 0.5, y - 8),
		Vector2(x + sway["center_pull"] * 0.35, y + 5.5 + sway["hem_lift"] * 0.14),
		Palette.wanderer_trim, 1.0
	)

	# Face
	_draw_circle_filled(Vector2(x, y - 11), 3.0, Palette.wanderer_face)

	# Eye
	draw_rect(Rect2(x - 1, y - 12, 1, 1), Color(0.427, 0.529, 0.584, 0.8))

func _draw_snow_slime(slime: Dictionary) -> void:
	var projected = project_tile(slime["x"], slime["y"], slime["z"])
	var bounce = sin(slime["hop"])
	var bob = maxf(0.0, bounce) * 2.4
	var squash = 1.0 - maxf(0.0, bounce) * 0.18 + slime["squish"] * 0.06
	var x = roundf(projected.x)
	var y = roundf(projected.y - 3 - bob)
	var w = 7.0 * squash
	var h = 5.0 + maxf(0.0, bounce) * 1.2

	# Shadow
	_draw_ellipse(Vector2(projected.x, projected.y + 4), 6.0 + slime["squish"], 2.4, Color(0, 0, 0, 0.14))

	# Glow
	var glow_alpha = 0.05 + maxf(0.0, bounce) * 0.06
	_draw_ellipse(Vector2(projected.x, projected.y), 10.0 + slime["squish"] * 4.0, 10.0 + slime["squish"] * 4.0, Color(0.749, 0.902, 1.0, glow_alpha))

	# Body layers
	_draw_ellipse(Vector2(x, y), w, h, Palette.slime_deep)
	_draw_ellipse(Vector2(x, y - 1), w * 0.78, h * 0.72, Palette.slime_mid)
	_draw_ellipse(Vector2(x - 1, y - 2), w * 0.44, h * 0.34, Palette.slime_top)

	# Eyes
	draw_rect(Rect2(x - 2, y - 1, 1, 1), Color(0.149, 0.251, 0.322, 0.88))
	draw_rect(Rect2(x + 1, y - 1, 1, 1), Color(0.149, 0.251, 0.322, 0.88))

	# Mouth (when chasing/menacing)
	var intent: String = slime.get("intent", "")
	if intent.begins_with("chasing") or intent.begins_with("menacing"):
		draw_rect(Rect2(x - 1, y + 1, 3, 1), Color(0.149, 0.251, 0.322, 0.88))

func _get_cloak_sway(actor: Actor, scale: float) -> Dictionary:
	var seed_v: float = actor.seed_val
	var wind_push = clampf(wind * 1.95 * scale, -3.6 * scale, 3.6 * scale)
	var cloth_ripple = sin(game_time * 2.2 + seed_v * 0.17) * 0.42 * scale
	var stride_ripple = sin(actor.stride * 0.72 + game_time * 1.7 + seed_v * 0.09) * 0.92 * scale
	var body_lean = (cos(actor.facing) * 0.35 + sin(actor.facing) * 0.12) * scale
	var hem_shift = wind_push + stride_ripple * 0.52 + body_lean
	var shoulder_shift = wind_push * 0.24 + cloth_ripple * 0.45
	var hem_lift = absf(wind_push) * 0.32 + absf(stride_ripple) * 0.4
	var center_pull = hem_shift * 0.26 + cloth_ripple * 0.5
	var trim_shift = hem_shift * 0.5 + cloth_ripple * 0.3
	return {
		"hem_shift": hem_shift,
		"shoulder_shift": shoulder_shift,
		"hem_lift": hem_lift,
		"center_pull": center_pull,
		"trim_shift": trim_shift,
	}

# --- Helpers ---

func _draw_ellipse(center: Vector2, rx: float, ry: float, color: Color) -> void:
	if rx <= 0 or ry <= 0:
		return
	var points = PackedVector2Array()
	var segments = 16
	for i in segments:
		var angle = TAU * i / segments
		points.append(Vector2(center.x + cos(angle) * rx, center.y + sin(angle) * ry))
	if points.size() >= 3:
		draw_colored_polygon(points, color)

func _draw_ellipse_outline(center: Vector2, rx: float, ry: float, color: Color) -> void:
	if rx <= 0 or ry <= 0:
		return
	var points = PackedVector2Array()
	var segments = 16
	for i in segments + 1:
		var angle = TAU * i / segments
		points.append(Vector2(center.x + cos(angle) * rx, center.y + sin(angle) * ry))
	draw_polyline(points, color, 1.0)

func _draw_circle_filled(center: Vector2, radius: float, color: Color) -> void:
	draw_circle(center, radius, color)

func _draw_polyline(points: PackedVector2Array, color: Color) -> void:
	if points.size() < 2:
		return
	var closed = PackedVector2Array(points)
	closed.append(points[0])
	draw_polyline(closed, color, 1.0)

func _top_color(tile: Dictionary) -> Color:
	if tile["type"] == "river_ice":
		# Frozen river — slightly bluer/lighter than lake ice
		var shimmer = sin(game_time * 1.2 + tile["x"] * 0.5 + tile["y"] * 0.3) * 0.03
		return Color(0.52 + shimmer, 0.76 + shimmer, 0.94 + shimmer)
	if tile["type"] == "ice":
		return Palette.ice_top
	if tile["type"] == "stone":
		return Palette.stone_top
	if tile["biome"] == "forest":
		return Palette.shade(Palette.snow_top, -0.08)
	if tile["biome"] == "snowPlains":
		return Palette.shade(Palette.snow_top, 0.04)
	return Palette.snow_top

func _side_color(tile: Dictionary, side: String, tint: float) -> Color:
	if tile["type"] == "river_ice":
		return Palette.shade(Color("3a6d92"), tint) if side == "left" else Palette.shade(Color("284d6f"), tint)
	if tile["type"] == "ice":
		return Palette.shade(Color("39698f"), tint) if side == "left" else Palette.shade(Palette.ice_side, tint)
	if tile["type"] == "stone":
		return Palette.shade(Color("344a5d"), tint) if side == "left" else Palette.shade(Palette.stone_side, tint)
	if tile["biome"] == "forest":
		return Palette.shade(Palette.snow_side, tint - 0.08) if side == "left" else Palette.shade(Palette.snow_shadow, tint - 0.06)
	if tile["biome"] == "snowPlains":
		return Palette.shade(Palette.snow_side, tint + 0.05) if side == "left" else Palette.shade(Palette.snow_shadow, tint + 0.03)
	return Palette.shade(Palette.snow_side, tint) if side == "left" else Palette.shade(Palette.snow_shadow, tint)

func _edge_color(tile: Dictionary) -> Color:
	if tile["type"] == "river_ice":
		return Color(0.72, 0.88, 1.0, 0.55)
	if tile["type"] == "ice":
		return Color(0.839, 0.957, 1.0, 0.5)
	if tile["type"] == "stone":
		return Color(0.722, 0.812, 0.902, 0.35)
	if tile["biome"] == "forest":
		return Color(0.8, 0.894, 0.965, 0.28)
	if tile["biome"] == "snowPlains":
		return Color(0.925, 0.969, 1.0, 0.42)
	return Color(0.886, 0.949, 1.0, 0.38)
