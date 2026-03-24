class_name Actor
extends RefCounted

var active = true
var x = 0.0
var y = 0.0
var z = 0.0
var facing = 0.0
var stride = 0.0
var lantern = 0.0
var pause_timer = 0.0
var retarget_timer = 0.0
var stuck_timer = 0.0
var mode = "idle"
var target = {}  # {x, y, kind}
var intent = "idle"
var decision_count = 0
var seed_val = 3.0

func reset(spawn: Dictionary, p_seed: float) -> void:
	active = true
	x = spawn.get("x", 0.0)
	y = spawn.get("y", 0.0)
	z = spawn.get("z", 0.0)
	facing = spawn.get("facing", 0.0)
	stride = 0.0
	lantern = 0.0
	pause_timer = 0.85
	retarget_timer = 0.25
	stuck_timer = 0.0
	mode = "wandering"
	target = {}
	intent = "settling"
	decision_count = 0
	seed_val = p_seed

func despawn() -> void:
	active = false
	target = {}
	mode = "absent"
	intent = "despawned"
	stride = 0.0
	lantern = 0.0
	pause_timer = 0.0
	retarget_timer = 0.0
	stuck_timer = 0.0

static func move_actor(actor_x: float, actor_y: float, dx: float, dy: float,
		world: WorldGenerator, avoid_props: bool, avoid_actor_x: float,
		avoid_actor_y: float, has_avoid_actor: bool) -> Dictionary:
	var next_x = clampf(actor_x + dx, 1.0, WorldGenerator.WORLD_SIZE - 2.0)
	var next_y = clampf(actor_y + dy, 1.0, WorldGenerator.WORLD_SIZE - 2.0)
	var current_tile = world.get_tile(int(actor_x), int(actor_y))
	var next_tile = world.get_tile(int(next_x), int(next_y))

	if current_tile.is_empty() or next_tile.is_empty():
		return {"moved": false, "x": actor_x, "y": actor_y}

	if next_tile["type"] == "ice" or next_tile["type"] == "river_ice":
		return {"moved": false, "x": actor_x, "y": actor_y}

	var height_diff = absf(next_tile["height"] - current_tile["height"])
	if height_diff > 1.25:
		return {"moved": false, "x": actor_x, "y": actor_y}

	if avoid_props:
		if (next_tile["tree"] != "" or not next_tile["landmark"].is_empty()
			or not next_tile["crystal"].is_empty() or not next_tile["rock"].is_empty()
			or not next_tile["lamp"].is_empty()):
			return {"moved": false, "x": actor_x, "y": actor_y}

	if has_avoid_actor:
		var dist_to_actor = sqrt(pow(next_x - avoid_actor_x, 2) + pow(next_y - avoid_actor_y, 2))
		if dist_to_actor < 0.8:
			return {"moved": false, "x": actor_x, "y": actor_y}

	return {"moved": true, "x": next_x, "y": next_y}
