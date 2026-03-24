extends Node
class_name CameraController

var camera_mode = "follow"  # "follow", "free", "tracking"
var cam_x = 0.0
var cam_y = 0.0
var cam_z = 0.0

# Zoom
var zoom_level = 0.7  # 1.0 = default, lower = zoomed out
var target_zoom = 0.7
const ZOOM_MIN = 0.35
const ZOOM_MAX = 1.6
const ZOOM_STEP = 0.12
const ZOOM_SMOOTH = 6.0

# Follow target (can be player, wanderer, or a slime)
var follow_target_ref = null  # Dictionary or Actor
var follow_target_name = "player"

# Camera shake
var shake_amount = 0.0
var shake_offset = Vector2.ZERO

# Smooth follow
var follow_smoothing = 4.5  # lower = more cinematic lag

const TILE_W = 28.0
const TILE_H = 14.0
const BLOCK_H = 12.0

func update_camera(dt: float, player: Actor, world: WorldGenerator, keys: Dictionary) -> void:
	# Zoom interpolation
	zoom_level += (target_zoom - zoom_level) * minf(1.0, dt * ZOOM_SMOOTH)

	# Camera shake decay
	if shake_amount > 0.01:
		shake_amount *= 0.88
		shake_offset = Vector2(
			sin(Time.get_ticks_msec() * 0.03) * shake_amount,
			cos(Time.get_ticks_msec() * 0.04) * shake_amount * 0.7
		)
	else:
		shake_amount = 0.0
		shake_offset = Vector2.ZERO

	if camera_mode == "follow" and player.active:
		# Smooth cinematic follow with slight lead
		var lead_x = player.x
		var lead_y = player.y
		cam_x += (lead_x - cam_x) * minf(1.0, dt * follow_smoothing)
		cam_y += (lead_y - cam_y) * minf(1.0, dt * follow_smoothing)

	elif camera_mode == "tracking" and follow_target_ref != null:
		# Follow a specific target (slime, wanderer, etc.)
		var tx: float
		var ty: float
		if follow_target_ref is Actor:
			if not follow_target_ref.active:
				# Target despawned, go back to free
				camera_mode = "free"
				return
			tx = follow_target_ref.x
			ty = follow_target_ref.y
		else:
			# Dictionary target (slime)
			tx = follow_target_ref.get("x", cam_x)
			ty = follow_target_ref.get("y", cam_y)

		cam_x += (tx - cam_x) * minf(1.0, dt * follow_smoothing * 0.8)
		cam_y += (ty - cam_y) * minf(1.0, dt * follow_smoothing * 0.8)

	elif camera_mode == "free":
		var up_val = 1.0 if (keys.get("w", false) or keys.get("up", false)) else 0.0
		var down_val = 1.0 if (keys.get("s", false) or keys.get("down", false)) else 0.0
		var left_val = 1.0 if (keys.get("a", false) or keys.get("left", false)) else 0.0
		var right_val = 1.0 if (keys.get("d", false) or keys.get("right", false)) else 0.0
		var vertical = down_val - up_val
		var horizontal = right_val - left_val
		# Isometric-adjusted movement
		var dx = horizontal + vertical
		var dy = vertical - horizontal
		var magnitude = sqrt(dx * dx + dy * dy)
		if magnitude > 0.0:
			dx /= magnitude
			dy /= magnitude
			var spd = 8.2 if keys.get("shift", false) else 5.1
			cam_x = clampf(cam_x + dx * spd * dt, 1.0, WorldGenerator.WORLD_SIZE - 2.0)
			cam_y = clampf(cam_y + dy * spd * dt, 1.0, WorldGenerator.WORLD_SIZE - 2.0)

	# Height tracking
	var tile = world.get_tile(int(cam_x), int(cam_y))
	var target_height: float = tile["height"] if not tile.is_empty() else 0.0
	cam_z += (target_height - cam_z) * minf(1.0, dt * 6.0)

func zoom_in() -> void:
	target_zoom = clampf(target_zoom + ZOOM_STEP, ZOOM_MIN, ZOOM_MAX)

func zoom_out() -> void:
	target_zoom = clampf(target_zoom - ZOOM_STEP, ZOOM_MIN, ZOOM_MAX)

func set_follow_target(target, target_name: String = "") -> void:
	follow_target_ref = target
	follow_target_name = target_name
	camera_mode = "tracking"

func follow_player() -> void:
	camera_mode = "follow"
	follow_target_ref = null
	follow_target_name = "player"

func go_free() -> void:
	camera_mode = "free"
	follow_target_ref = null

func add_shake(amount: float) -> void:
	shake_amount = maxf(shake_amount, amount)

func get_screen_offset() -> Vector2:
	var sx = 480.0 - (cam_x - cam_y) * (TILE_W / 2.0)
	var sy = 540.0 * 0.58 - (cam_x + cam_y) * (TILE_H / 2.0) + cam_z * BLOCK_H
	return Vector2(sx + shake_offset.x, sy + shake_offset.y)

# Convert screen position to world tile coords (for click-to-follow)
func screen_to_world(screen_pos: Vector2) -> Vector2:
	var offset = get_screen_offset()
	# Invert the isometric projection
	var rel_x = screen_pos.x - offset.x
	var rel_y = screen_pos.y - offset.y + cam_z * BLOCK_H
	# Iso to world: x = (rel_x/TILE_W + rel_y/TILE_H), y = (rel_y/TILE_H - rel_x/TILE_W)
	var wx = rel_x / TILE_W + rel_y / TILE_H
	var wy = rel_y / TILE_H - rel_x / TILE_W
	return Vector2(wx, wy)
