extends Node2D

const WORLD_SIZE = 128
const FIXED_STEP = 1.0 / 60.0

var game_mode = "menu"  # "menu" or "playing"
var game_time = 0.0
var wind = 0.0

var world: WorldGenerator
var player: Actor
var wanderer: Actor

var player_spawn = {}
var wanderer_spawn = {}

var keys = {}

@onready var sky_renderer: Node2D = $SkyRenderer
@onready var iso_renderer: Node2D = $IsometricRenderer
@onready var atmosphere: Node2D = $Atmosphere
@onready var camera_ctrl: Node = $CameraController
@onready var ui_overlay: Control = $UILayer/UIOverlay

func _ready() -> void:
	_initialize_world()
	ui_overlay.start_pressed.connect(_on_start)
	ui_overlay.camera_toggle_pressed.connect(_on_camera_toggle)
	ui_overlay.despawn_pressed.connect(_on_despawn)
	ui_overlay.respawn_pressed.connect(_on_respawn)

func _initialize_world() -> void:
	world = WorldGenerator.new()
	var seed_val = 100000 + randi() % 900000
	world.build_world(seed_val)

	player = Actor.new()
	wanderer = Actor.new()

	var spawn = world.find_spawn()
	var w_spawn = world.find_wanderer_spawn(spawn)

	player_spawn = {
		"x": spawn["x"] + 0.5,
		"y": spawn["y"] + 0.5,
		"z": float(spawn["height"]),
		"facing": -PI / 2.0,
	}
	wanderer_spawn = {
		"x": w_spawn["x"] + 0.5,
		"y": w_spawn["y"] + 0.5,
		"z": float(w_spawn["height"]),
		"facing": PI * 0.35,
	}

	_respawn_player()
	_respawn_wanderer()

	game_time = 0.0
	wind = 0.0
	camera_ctrl.camera_mode = "follow"
	camera_ctrl.cam_x = player.x
	camera_ctrl.cam_y = player.y
	camera_ctrl.cam_z = player.z

	sky_renderer.initialize()
	atmosphere.initialize()

	# Wire up renderer refs
	iso_renderer.world = world
	iso_renderer.player = player
	iso_renderer.wanderer = wanderer
	iso_renderer.slimes = world.slimes

	_update_status_line()

func _respawn_player() -> void:
	player.reset(player_spawn, 3.0)
	player.lantern = 0.0

func _respawn_wanderer() -> void:
	wanderer.reset(wanderer_spawn, 17.0)
	wanderer.lantern = 0.18

func _input(event: InputEvent) -> void:
	if event is InputEventKey:
		var pressed: bool = event.pressed
		match event.keycode:
			KEY_W: keys["w"] = pressed
			KEY_A: keys["a"] = pressed
			KEY_S: keys["s"] = pressed
			KEY_D: keys["d"] = pressed
			KEY_UP: keys["up"] = pressed
			KEY_DOWN: keys["down"] = pressed
			KEY_LEFT: keys["left"] = pressed
			KEY_RIGHT: keys["right"] = pressed
			KEY_SHIFT: keys["shift"] = pressed

		if event.pressed and not event.echo:
			if event.keycode == KEY_ENTER:
				if game_mode == "menu":
					_on_start()
			elif event.keycode == KEY_ESCAPE:
				_toggle_menu()
			elif event.keycode == KEY_F:
				_toggle_fullscreen()
			elif event.keycode == KEY_1:
				# Follow player
				camera_ctrl.follow_player()
			elif event.keycode == KEY_2:
				# Follow wanderer
				camera_ctrl.set_follow_target(wanderer, "wanderer")
			elif event.keycode == KEY_3:
				# Follow nearest slime
				_follow_nearest_slime()
			elif event.keycode == KEY_TAB:
				# Cycle follow targets
				_cycle_follow_target()

	# Keyboard zoom: + / - or = / -
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_EQUAL or event.keycode == KEY_PLUS or event.keycode == KEY_KP_ADD:
			camera_ctrl.zoom_in()
		elif event.keycode == KEY_MINUS or event.keycode == KEY_KP_SUBTRACT:
			camera_ctrl.zoom_out()

	# Scroll wheel zoom + click
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			camera_ctrl.zoom_in()
			get_viewport().set_input_as_handled()
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			camera_ctrl.zoom_out()
			get_viewport().set_input_as_handled()
		elif event.button_index == MOUSE_BUTTON_LEFT:
			_handle_click(event.position)

func _unhandled_input(event: InputEvent) -> void:
	# Fallback for scroll wheel if _input didn't catch it
	if event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			camera_ctrl.zoom_in()
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			camera_ctrl.zoom_out()

	# macOS trackpad two-finger scroll / pan gesture
	if event is InputEventPanGesture:
		if event.delta.y < -0.1:
			camera_ctrl.zoom_in()
		elif event.delta.y > 0.1:
			camera_ctrl.zoom_out()

	# macOS trackpad pinch-to-zoom
	if event is InputEventMagnifyGesture:
		if event.factor > 1.0:
			camera_ctrl.zoom_in()
		elif event.factor < 1.0:
			camera_ctrl.zoom_out()

func _follow_nearest_slime() -> void:
	var obs_x = camera_ctrl.cam_x
	var obs_y = camera_ctrl.cam_y
	var best_slime = null
	var best_dist = INF
	for slime in world.slimes:
		var dist = sqrt(pow(slime["x"] - obs_x, 2) + pow(slime["y"] - obs_y, 2))
		if dist < best_dist:
			best_dist = dist
			best_slime = slime
	if best_slime != null:
		camera_ctrl.set_follow_target(best_slime, "slime")

func _cycle_follow_target() -> void:
	if camera_ctrl.camera_mode == "follow":
		camera_ctrl.set_follow_target(wanderer, "wanderer")
	elif camera_ctrl.follow_target_name == "wanderer":
		_follow_nearest_slime()
	elif camera_ctrl.follow_target_name == "slime":
		camera_ctrl.go_free()
	else:
		camera_ctrl.follow_player()

func _handle_click(screen_pos: Vector2) -> void:
	if game_mode != "playing":
		return
	# Adjust click position for zoom
	var adjusted = screen_pos / camera_ctrl.zoom_level
	var world_pos = camera_ctrl.screen_to_world(adjusted)

	# Check if clicked near a slime
	for slime in world.slimes:
		var dist = sqrt(pow(slime["x"] - world_pos.x, 2) + pow(slime["y"] - world_pos.y, 2))
		if dist < 2.0:
			camera_ctrl.set_follow_target(slime, "slime")
			return

	# Check if clicked near wanderer
	if wanderer.active:
		var dist = sqrt(pow(wanderer.x - world_pos.x, 2) + pow(wanderer.y - world_pos.y, 2))
		if dist < 2.0:
			camera_ctrl.set_follow_target(wanderer, "wanderer")
			return

	# Check if clicked near player
	if player.active:
		var dist = sqrt(pow(player.x - world_pos.x, 2) + pow(player.y - world_pos.y, 2))
		if dist < 2.0:
			camera_ctrl.follow_player()
			return

func _process(dt: float) -> void:
	var clamped_dt = minf(dt, 1.0 / 20.0)
	_update(clamped_dt)
	_sync_renderers()
	sky_renderer.queue_redraw()
	iso_renderer.queue_redraw()
	atmosphere.queue_redraw()

func _update(dt: float) -> void:
	game_time += dt
	wind = sin(game_time * 0.22) * 0.85 + cos(game_time * 0.07) * 0.35

	if game_mode == "playing":
		if player.active:
			_update_player(dt)
		if wanderer.active:
			_update_wanderer(dt)
		_update_slimes(dt)
		camera_ctrl.update_camera(dt, player, world, keys)
		_update_map_props(dt)
		_update_status_line()

	atmosphere.update_snowflakes(dt)
	atmosphere.update_fog_banks(dt)
	player.lantern = maxf(0.0, player.lantern - dt * 0.8)

func _update_player(dt: float) -> void:
	if not player.active:
		return

	if player.pause_timer > 0:
		player.pause_timer = maxf(0.0, player.pause_timer - dt)
		player.stride *= 0.9
	else:
		player.retarget_timer = maxf(0.0, player.retarget_timer - dt)
		if player.target.is_empty() or player.retarget_timer <= 0:
			_choose_player_target()

		if not player.target.is_empty():
			var target_x: float = player.target["x"] + 0.5
			var target_y: float = player.target["y"] + 0.5
			var dx = target_x - player.x
			var dy = target_y - player.y
			var distance = sqrt(dx * dx + dy * dy)

			if distance < 0.18:
				player.pause_timer = 0.9 + NoiseUtils.hash2(player.seed_val, player.decision_count, 509) * 1.2
				var kind: String = player.target.get("kind", "idle-step")
				player.intent = "listening" if kind == "idle-step" else "observing-" + kind
				player.mode = "resting"
				player.target = {}
				player.retarget_timer = 0.45
			else:
				var dir_x = dx / distance
				var dir_y = dy / distance
				var kind: String = player.target.get("kind", "idle-step")
				var speed = 1.32 if kind == "blue-crystal" else (1.48 if kind == "moon-shrine" else 1.72)

				var avoid_x = wanderer.x if wanderer.active else 0.0
				var avoid_y = wanderer.y if wanderer.active else 0.0
				var result = Actor.move_actor(
					player.x, player.y,
					dir_x * speed * dt, dir_y * speed * dt,
					world, true, avoid_x, avoid_y, wanderer.active
				)

				player.facing = atan2(dir_y, dir_x)

				if result["moved"]:
					player.x = result["x"]
					player.y = result["y"]
					player.stride += dt * speed * 4.5
					player.stuck_timer = 0.0
					player.mode = "wandering"
					player.intent = "strolling" if kind == "idle-step" else "seeking-" + kind
				else:
					player.stuck_timer += dt
					player.stride *= 0.82
					if player.stuck_timer > 0.35:
						player.target = {}
						player.retarget_timer = 0.0
						player.mode = "rerouting"
						player.intent = "rerouting"
						player.stuck_timer = 0.0

	# Lantern
	var nearby_crystal = world.find_closest_point(world.crystals, player.x, player.y, 6.5)
	var lantern_target: float
	if not nearby_crystal.is_empty():
		lantern_target = 0.18 + (1.0 - nearby_crystal["distance"] / 6.5) * 0.34
	else:
		lantern_target = 0.08 + sin(game_time * 0.8 + player.seed_val) * 0.04
	player.lantern += (lantern_target - player.lantern) * minf(1.0, dt * 4.0)

	# Height tracking
	var current_tile = world.get_tile(int(player.x), int(player.y))
	var target_height: float = current_tile["height"] if not current_tile.is_empty() else 0.0
	player.z += (target_height - player.z) * minf(1.0, dt * 8.0)

func _update_wanderer(dt: float) -> void:
	if not wanderer.active:
		return

	if wanderer.pause_timer > 0:
		wanderer.pause_timer = maxf(0.0, wanderer.pause_timer - dt)
		wanderer.stride *= 0.9
	else:
		wanderer.retarget_timer = maxf(0.0, wanderer.retarget_timer - dt)
		if wanderer.target.is_empty() or wanderer.retarget_timer <= 0:
			_choose_wanderer_target()

		if not wanderer.target.is_empty():
			var target_x: float = wanderer.target["x"] + 0.5
			var target_y: float = wanderer.target["y"] + 0.5
			var dx = target_x - wanderer.x
			var dy = target_y - wanderer.y
			var distance = sqrt(dx * dx + dy * dy)

			if distance < 0.22:
				wanderer.pause_timer = 0.7 + NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 365) * 1.1
				var kind: String = wanderer.target.get("kind", "idle-step")
				wanderer.intent = "listening" if kind == "idle-step" else "observing-" + kind
				wanderer.mode = "resting"
				wanderer.target = {}
				wanderer.retarget_timer = 0.4
			else:
				var dir_x = dx / distance
				var dir_y = dy / distance
				var kind: String = wanderer.target.get("kind", "idle-step")
				var speed = 1.25 if kind == "blue-crystal" else 1.55

				var avoid_x = player.x if player.active else 0.0
				var avoid_y = player.y if player.active else 0.0
				var result = Actor.move_actor(
					wanderer.x, wanderer.y,
					dir_x * speed * dt, dir_y * speed * dt,
					world, true, avoid_x, avoid_y, player.active
				)

				wanderer.facing = atan2(dir_y, dir_x)

				if result["moved"]:
					wanderer.x = result["x"]
					wanderer.y = result["y"]
					wanderer.stride += dt * speed * 4.2
					wanderer.stuck_timer = 0.0
					wanderer.mode = "wandering"
					wanderer.intent = kind
				else:
					wanderer.stuck_timer += dt
					wanderer.stride *= 0.82
					if wanderer.stuck_timer > 0.35:
						wanderer.target = {}
						wanderer.retarget_timer = 0.0
						wanderer.mode = "rerouting"
						wanderer.intent = "rerouting"
						wanderer.stuck_timer = 0.0

	# Lantern
	var nearby_crystal = world.find_closest_point(world.crystals, wanderer.x, wanderer.y, 5.5)
	var lantern_target: float
	if not nearby_crystal.is_empty():
		lantern_target = 0.18 + (1.0 - nearby_crystal["distance"] / 5.5) * 0.26
	else:
		lantern_target = 0.1 + sin(game_time * 0.9 + wanderer.seed_val) * 0.03
	wanderer.lantern += (lantern_target - wanderer.lantern) * minf(1.0, dt * 4.0)

	# Height
	var current_tile = world.get_tile(int(wanderer.x), int(wanderer.y))
	var target_height: float = current_tile["height"] if not current_tile.is_empty() else 0.0
	wanderer.z += (target_height - wanderer.z) * minf(1.0, dt * 8.0)

func _update_slimes(dt: float) -> void:
	for slime in world.slimes:
		slime["hop"] += dt * (4.4 + slime["speed"] * 1.8)
		var chase_target_squish = 1.0 if slime["intent"].begins_with("chasing") else 0.0
		slime["squish"] += (chase_target_squish - slime["squish"]) * minf(1.0, dt * 5.0)
		slime["retarget_timer"] = maxf(0.0, slime["retarget_timer"] - dt)

		var chase_target = _find_nearest_slime_target(slime)

		if not chase_target.is_empty():
			slime["target"] = {}
			slime["intent"] = "chasing-" + chase_target["name"]
			var dx: float = chase_target["actor_x"] - slime["x"]
			var dy: float = chase_target["actor_y"] - slime["y"]
			var distance = sqrt(dx * dx + dy * dy)

			if distance > 0.76:
				var dir_x = dx / distance
				var dir_y = dy / distance
				slime["facing"] = atan2(dir_y, dir_x)
				var result = Actor.move_actor(
					slime["x"], slime["y"],
					dir_x * slime["speed"] * dt, dir_y * slime["speed"] * dt,
					world, true,
					chase_target.get("blocker_x", 0.0),
					chase_target.get("blocker_y", 0.0),
					chase_target.get("has_blocker", false)
				)
				if result["moved"]:
					slime["x"] = result["x"]
					slime["y"] = result["y"]
				elif slime["retarget_timer"] <= 0:
					_choose_slime_wander_target(slime, 1, 3)
					slime["retarget_timer"] = 0.35
					slime["intent"] = "skittering"
			else:
				slime["pause_timer"] = 0.12 + NoiseUtils.hash2(slime["seed"], game_time, 611) * 0.12
				slime["intent"] = "menacing-" + chase_target["name"]
		elif slime["pause_timer"] > 0:
			slime["pause_timer"] = maxf(0.0, slime["pause_timer"] - dt)
		else:
			if slime["target"].is_empty() or slime["retarget_timer"] <= 0:
				_choose_slime_wander_target(slime, 1, 4)

			if not slime["target"].is_empty():
				var target_x: float = slime["target"]["x"] + 0.5
				var target_y: float = slime["target"]["y"] + 0.5
				var dx = target_x - slime["x"]
				var dy = target_y - slime["y"]
				var distance = sqrt(dx * dx + dy * dy)

				if distance < 0.18:
					slime["target"] = {}
					slime["pause_timer"] = 0.25 + NoiseUtils.hash2(slime["seed"], game_time, 613) * 0.28
					slime["intent"] = "lurking"
				else:
					var dir_x = dx / distance
					var dir_y = dy / distance
					slime["facing"] = atan2(dir_y, dir_x)
					var result = Actor.move_actor(
						slime["x"], slime["y"],
						dir_x * slime["speed"] * 0.62 * dt, dir_y * slime["speed"] * 0.62 * dt,
						world, true, 0.0, 0.0, false
					)
					if result["moved"]:
						slime["x"] = result["x"]
						slime["y"] = result["y"]
						slime["intent"] = "skittering"
					else:
						slime["intent"] = "lurking"
						slime["target"] = {}
						slime["retarget_timer"] = 0.2

		# Height
		var current_tile = world.get_tile(int(slime["x"]), int(slime["y"]))
		var target_h: float = current_tile["height"] if not current_tile.is_empty() else slime["z"]
		slime["z"] += (target_h - slime["z"]) * minf(1.0, dt * 8.0)

func _choose_player_target() -> void:
	var nearby_points = _get_nearby_poi(player.x, player.y, 20.0)
	player.decision_count += 1

	var prefers_poi = nearby_points.size() > 0 and NoiseUtils.hash2(player.seed_val, player.decision_count, 503) > 0.12

	if prefers_poi:
		var focus_count = mini(nearby_points.size(), 3)
		var point_index = int(NoiseUtils.hash2(player.seed_val, player.decision_count, 507) * focus_count)
		var chosen = nearby_points[point_index]
		var player_anchor = {"x": player.x, "y": player.y}
		var approach = world.find_approach_tile(chosen["x"], chosen["y"], player.x, player.y, player_anchor)
		if not approach.is_empty():
			player.target = {"x": approach["x"], "y": approach["y"], "kind": chosen["kind"]}
			player.retarget_timer = 3.0 + NoiseUtils.hash2(player.seed_val, player.decision_count, 511) * 2.2
			player.mode = "wandering"
			player.intent = "seeking-" + chosen["kind"]
			return

	var player_anchor = {"x": player.x, "y": player.y}
	var fallback = world.find_nearby_walkable_tile(
		int(player.x), int(player.y),
		2 + int(NoiseUtils.hash2(player.seed_val, player.decision_count, 513) * 2),
		7 + int(NoiseUtils.hash2(player.seed_val, player.decision_count, 517) * 4),
		player.seed_val + player.decision_count * 19.0,
		player_anchor
	)
	if not fallback.is_empty():
		player.target = {"x": fallback["x"], "y": fallback["y"], "kind": "idle-step"}
		player.retarget_timer = 2.1 + NoiseUtils.hash2(player.seed_val, player.decision_count, 519) * 1.7
		player.mode = "wandering"
		player.intent = "strolling"
		return

	player.pause_timer = 0.75
	player.mode = "resting"
	player.intent = "still"

func _choose_wanderer_target() -> void:
	var nearby_points = _get_nearby_poi(wanderer.x, wanderer.y, 18.0)
	wanderer.decision_count += 1

	var prefers_poi = nearby_points.size() > 0 and NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 341) > 0.28

	if prefers_poi:
		var point_index = int(NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 347) * nearby_points.size())
		var chosen = nearby_points[point_index]
		var player_anchor = {"x": player.x, "y": player.y} if player.active else {}
		var approach = world.find_approach_tile(chosen["x"], chosen["y"], wanderer.x, wanderer.y, player_anchor)
		if not approach.is_empty():
			wanderer.target = {"x": approach["x"], "y": approach["y"], "kind": chosen["kind"]}
			wanderer.retarget_timer = 2.8 + NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 349) * 2.0
			wanderer.mode = "wandering"
			wanderer.intent = "seeking-" + chosen["kind"]
			return

	var player_anchor = {"x": player.x, "y": player.y} if player.active else {}
	var fallback = world.find_nearby_walkable_tile(
		int(wanderer.x), int(wanderer.y),
		2 + int(NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 353) * 2),
		6 + int(NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 359) * 4),
		wanderer.seed_val + wanderer.decision_count * 17.0,
		player_anchor
	)
	if not fallback.is_empty():
		wanderer.target = {"x": fallback["x"], "y": fallback["y"], "kind": "idle-step"}
		wanderer.retarget_timer = 2.0 + NoiseUtils.hash2(wanderer.seed_val, wanderer.decision_count, 361) * 1.8
		wanderer.mode = "wandering"
		wanderer.intent = "strolling"
		return

	wanderer.pause_timer = 0.6
	wanderer.mode = "resting"
	wanderer.intent = "still"

func _choose_slime_wander_target(slime: Dictionary, min_radius: int, max_radius: int) -> void:
	slime["decision_count"] += 1
	var fallback = world.find_nearby_walkable_tile(
		int(slime["x"]), int(slime["y"]),
		min_radius, max_radius,
		slime["seed"] + slime["decision_count"] * 23.0,
		{}
	)
	if not fallback.is_empty():
		slime["target"] = {"x": fallback["x"], "y": fallback["y"]}
		slime["retarget_timer"] = 0.8 + NoiseUtils.hash2(slime["seed"], slime["decision_count"], 617) * 0.7
		return
	slime["target"] = {}
	slime["pause_timer"] = 0.25

func _find_nearest_slime_target(slime: Dictionary) -> Dictionary:
	var candidates: Array = []
	if player.active:
		var dist = sqrt(pow(player.x - slime["x"], 2) + pow(player.y - slime["y"], 2))
		if dist <= slime["sight_range"]:
			candidates.append({"name": "player", "actor_x": player.x, "actor_y": player.y, "distance": dist})
	if wanderer.active:
		var dist = sqrt(pow(wanderer.x - slime["x"], 2) + pow(wanderer.y - slime["y"], 2))
		if dist <= slime["sight_range"]:
			candidates.append({"name": "wanderer", "actor_x": wanderer.x, "actor_y": wanderer.y, "distance": dist})

	if candidates.is_empty():
		return {}

	candidates.sort_custom(func(a, b): return a["distance"] < b["distance"])
	var target = candidates[0]
	var result = {"name": target["name"], "actor_x": target["actor_x"], "actor_y": target["actor_y"], "distance": target["distance"], "has_blocker": false, "blocker_x": 0.0, "blocker_y": 0.0}

	if candidates.size() > 1:
		var blocker = candidates[1]
		result["has_blocker"] = true
		result["blocker_x"] = blocker["actor_x"]
		result["blocker_y"] = blocker["actor_y"]

	return result

func _get_nearby_poi(origin_x: float, origin_y: float, radius: float) -> Array:
	var all_poi: Array = []
	for c in world.crystals:
		all_poi.append(c)
	for l in world.landmarks:
		all_poi.append(l)
	for la in world.lamps:
		all_poi.append(la)

	var result: Array = []
	for point in all_poi:
		var dist = sqrt(pow(point["x"] + 0.5 - origin_x, 2) + pow(point["y"] + 0.5 - origin_y, 2))
		if dist < radius:
			result.append({"x": point["x"], "y": point["y"], "kind": point["kind"], "distance": dist})

	result.sort_custom(func(a, b): return a["distance"] < b["distance"])
	return result

func _update_map_props(dt: float) -> void:
	for landmark in world.landmarks:
		landmark["glow"] = maxf(0.08, landmark["glow"] - dt * 0.12)
	for crystal in world.crystals:
		crystal["resonance"] = maxf(0.0, crystal["resonance"] - dt * 0.2)
	for lamp in world.lamps:
		lamp["glow"] = 0.28 + sin(game_time * 1.4 + lamp["phase"]) * 0.03 + cos(game_time * 0.7 + lamp["phase"]) * 0.02

func _sync_renderers() -> void:
	sky_renderer.game_time = game_time
	sky_renderer.scroll_x = (player.x + player.y) * 0.5

	# Apply zoom
	var z = camera_ctrl.zoom_level
	iso_renderer.scale = Vector2(z, z)
	# Center the zoom on screen middle
	iso_renderer.position = Vector2(960.0 * (1.0 - z) * 0.5, 540.0 * (1.0 - z) * 0.5)

	iso_renderer.game_time = game_time
	iso_renderer.wind = wind
	iso_renderer.cam_offset = camera_ctrl.get_screen_offset()
	iso_renderer.cam_focus = Vector2(camera_ctrl.cam_x, camera_ctrl.cam_y)
	iso_renderer.cam_z = camera_ctrl.cam_z
	iso_renderer.slimes = world.slimes

	atmosphere.game_time = game_time
	atmosphere.wind = wind

	ui_overlay.update_state(game_mode, camera_ctrl.camera_mode, player.active, wanderer.active)

func _update_status_line() -> void:
	if game_mode == "menu":
		ui_overlay.update_status("autonomous wanderer · press enter to begin watching")
		return

	if not player.active and not wanderer.active:
		ui_overlay.update_status("no characters present · free camera active")
		return

	var prefix: String
	if camera_ctrl.camera_mode == "free":
		prefix = "free camera active"
	else:
		prefix = "camera following " + player.intent.replace("-", " ")

	# Check for nearby slime
	var obs_x = player.x if player.active else camera_ctrl.cam_x
	var obs_y = player.y if player.active else camera_ctrl.cam_y
	var nearest_slime_dist = INF
	for slime in world.slimes:
		var dist = sqrt(pow(slime["x"] - obs_x, 2) + pow(slime["y"] - obs_y, 2))
		if dist < nearest_slime_dist:
			nearest_slime_dist = dist

	if nearest_slime_dist <= 5.5:
		ui_overlay.update_status(prefix + " · snow slime nearby · snowfall steady")
		return

	# Check for nearby POI
	var nearby = _get_nearby_poi(obs_x, obs_y, 9.0)
	if nearby.size() > 0:
		var kind_label: String = nearby[0]["kind"].replace("-", " ")
		ui_overlay.update_status(prefix + " · " + kind_label + " nearby · snowfall steady")
		return

	ui_overlay.update_status(prefix + " · snowfall steady")

# --- UI Callbacks ---

func _on_start() -> void:
	game_mode = "playing"
	ui_overlay.hide_menu()
	_update_status_line()

func _on_camera_toggle() -> void:
	if camera_ctrl.camera_mode == "follow":
		if player.active:
			camera_ctrl.cam_x = player.x
			camera_ctrl.cam_y = player.y
			camera_ctrl.cam_z = player.z
		camera_ctrl.camera_mode = "free"
	elif player.active:
		camera_ctrl.camera_mode = "follow"
	_update_status_line()

func _on_despawn() -> void:
	if player.active:
		camera_ctrl.cam_x = player.x
		camera_ctrl.cam_y = player.y
		camera_ctrl.cam_z = player.z
	player.despawn()
	wanderer.despawn()
	camera_ctrl.camera_mode = "free"
	_update_status_line()

func _on_respawn() -> void:
	_respawn_player()
	_respawn_wanderer()
	if camera_ctrl.camera_mode == "follow":
		camera_ctrl.cam_x = player.x
		camera_ctrl.cam_y = player.y
		camera_ctrl.cam_z = player.z
	_update_status_line()

func _toggle_menu() -> void:
	if game_mode == "menu":
		game_mode = "playing"
		ui_overlay.hide_menu()
	else:
		game_mode = "menu"
		ui_overlay.show_menu()
	_update_status_line()

func _toggle_fullscreen() -> void:
	if DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
