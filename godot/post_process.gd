extends CanvasLayer

## Manages the single combined post-process shader uniforms.

const WIDTH = 960.0
const HEIGHT = 540.0

@onready var main: Node2D = get_parent()
@onready var effect_rect: ColorRect = $CombinedEffect

func _process(_dt: float) -> void:
	if main.world == null or effect_rect == null or effect_rect.material == null:
		return

	var mat = effect_rect.material
	var game_time: float = main.game_time
	var player_ref: Actor = main.player
	var wanderer_ref: Actor = main.wanderer
	var world_ref: WorldGenerator = main.world

	mat.set_shader_parameter("time", game_time)

	# Player
	if player_ref != null and player_ref.active:
		var screen_uv = _world_to_screen_uv(player_ref.x, player_ref.y, player_ref.z)
		mat.set_shader_parameter("player_screen_pos", screen_uv)
		mat.set_shader_parameter("player_lantern", player_ref.lantern)
		mat.set_shader_parameter("player_active", true)
	else:
		mat.set_shader_parameter("player_active", false)

	# Wanderer
	if wanderer_ref != null and wanderer_ref.active:
		var screen_uv = _world_to_screen_uv(wanderer_ref.x, wanderer_ref.y, wanderer_ref.z)
		mat.set_shader_parameter("wanderer_screen_pos", screen_uv)
		mat.set_shader_parameter("wanderer_lantern", wanderer_ref.lantern)
		mat.set_shader_parameter("wanderer_active", true)
	else:
		mat.set_shader_parameter("wanderer_active", false)

	# Collect visible lights (crystals, lamps, landmarks)
	var positions: Array = []
	var intensities: Array = []

	for crystal in world_ref.crystals:
		var screen_uv = _world_to_screen_uv(crystal["x"] + 0.5, crystal["y"] + 0.5, world_ref.get_height(crystal["x"], crystal["y"]))
		if screen_uv.x >= -0.1 and screen_uv.x <= 1.1 and screen_uv.y >= -0.1 and screen_uv.y <= 1.1:
			positions.append(screen_uv)
			var shimmer = 0.52 + sin(game_time * 1.55 + crystal["phase"]) * 0.22
			intensities.append(crystal["glow"] + crystal["resonance"] * 0.24 + shimmer * 0.08)
			if positions.size() >= 16:
				break

	if positions.size() < 16:
		for lamp in world_ref.lamps:
			var screen_uv = _world_to_screen_uv(lamp["x"] + 0.5, lamp["y"] + 0.5, world_ref.get_height(lamp["x"], lamp["y"]))
			if screen_uv.x >= -0.1 and screen_uv.x <= 1.1 and screen_uv.y >= -0.1 and screen_uv.y <= 1.1:
				positions.append(screen_uv)
				intensities.append(lamp["glow"] * (0.88 + sin(game_time * 3.4 + lamp["phase"]) * 0.08))
				if positions.size() >= 16:
					break

	if positions.size() < 16:
		for landmark in world_ref.landmarks:
			var screen_uv = _world_to_screen_uv(landmark["x"] + 0.5, landmark["y"] + 0.5, world_ref.get_height(landmark["x"], landmark["y"]))
			if screen_uv.x >= -0.1 and screen_uv.x <= 1.1 and screen_uv.y >= -0.1 and screen_uv.y <= 1.1:
				positions.append(screen_uv)
				intensities.append(landmark["glow"] * 0.6)
				if positions.size() >= 16:
					break

	mat.set_shader_parameter("light_count", positions.size())

	var pos_array = PackedVector2Array()
	var int_array = PackedFloat32Array()
	for i in 16:
		if i < positions.size():
			pos_array.append(positions[i])
			int_array.append(intensities[i])
		else:
			pos_array.append(Vector2.ZERO)
			int_array.append(0.0)
	mat.set_shader_parameter("light_positions", pos_array)
	mat.set_shader_parameter("light_intensities", int_array)

func _world_to_screen_uv(world_x: float, world_y: float, world_z: float) -> Vector2:
	var cam_offset: Vector2 = main.iso_renderer.cam_offset
	var screen_x = (world_x - world_y) * (WorldGenerator.TILE_W / 2.0) + cam_offset.x
	var screen_y = (world_x + world_y) * (WorldGenerator.TILE_H / 2.0) + cam_offset.y - world_z * WorldGenerator.BLOCK_H
	return Vector2(screen_x / WIDTH, screen_y / HEIGHT)
