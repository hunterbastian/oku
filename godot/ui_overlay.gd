extends Control

signal start_pressed
signal camera_toggle_pressed
signal despawn_pressed
signal respawn_pressed

var game_mode = "menu"
var camera_mode = "follow"
var player_active = true
var wanderer_active = true
var status_text = ""

var _menu_visible = true

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func _draw() -> void:
	if _menu_visible:
		_draw_menu()
	else:
		_draw_hud()

func _draw_menu() -> void:
	# Dark overlay
	draw_rect(Rect2(0, 0, 960, 540), Color(0.027, 0.067, 0.106, 0.85))

	# Title
	var title_font = ThemeDB.fallback_font
	var title_size = 24
	draw_string(title_font, Vector2(480 - 30, 200), "oku", HORIZONTAL_ALIGNMENT_CENTER, -1, title_size, Color(0.749, 0.894, 1.0))

	# Subtitle
	var sub_size = 12
	draw_string(title_font, Vector2(480 - 120, 240), "autonomous wanderer · press enter to begin", HORIZONTAL_ALIGNMENT_CENTER, -1, sub_size, Color(0.596, 0.729, 0.824, 0.7))

func _draw_hud() -> void:
	var font = ThemeDB.fallback_font
	var font_size = 10

	# Status line at top
	draw_string(font, Vector2(12, 20), status_text, HORIZONTAL_ALIGNMENT_LEFT, 900, font_size, Color(0.596, 0.729, 0.824, 0.6))

	# Bottom bar
	var bar_y = 520.0
	var btn_color = Color(0.176, 0.278, 0.369, 0.7)
	var btn_text_color = Color(0.749, 0.894, 1.0, 0.85)

	# Camera toggle button
	var cam_label = "Follow Player" if camera_mode == "free" else "Free Camera"
	draw_rect(Rect2(700, bar_y, 110, 18), btn_color)
	draw_string(font, Vector2(712, bar_y + 13), cam_label, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, btn_text_color)

	# Despawn button
	draw_rect(Rect2(820, bar_y, 60, 18), btn_color)
	draw_string(font, Vector2(826, bar_y + 13), "Despawn", HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, btn_text_color)

	# Respawn button
	draw_rect(Rect2(890, bar_y, 60, 18), btn_color)
	draw_string(font, Vector2(894, bar_y + 13), "Respawn", HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, btn_text_color)

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var pos: Vector2 = event.position
		if _menu_visible:
			start_pressed.emit()
			return
		# Check button clicks
		if Rect2(700, 520, 110, 18).has_point(pos):
			camera_toggle_pressed.emit()
		elif Rect2(820, 520, 60, 18).has_point(pos):
			despawn_pressed.emit()
		elif Rect2(890, 520, 60, 18).has_point(pos):
			respawn_pressed.emit()

func show_menu() -> void:
	_menu_visible = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	queue_redraw()

func hide_menu() -> void:
	_menu_visible = false
	mouse_filter = Control.MOUSE_FILTER_STOP
	queue_redraw()

func update_status(text: String) -> void:
	status_text = text
	queue_redraw()

func update_state(p_game_mode: String, p_camera_mode: String, p_player_active: bool, p_wanderer_active: bool) -> void:
	game_mode = p_game_mode
	camera_mode = p_camera_mode
	player_active = p_player_active
	wanderer_active = p_wanderer_active
	queue_redraw()
