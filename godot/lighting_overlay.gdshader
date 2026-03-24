shader_type canvas_item;

// Lighting overlay for cozy winter night
// Soft radial light around player, moon directional influence,
// crystal/lamp point halos, ambient darkness falloff

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;
uniform float time = 0.0;

// Player/wanderer light (screen-space positions, 0-1 UV range)
uniform vec2 player_screen_pos = vec2(0.5, 0.5);
uniform float player_lantern = 0.0;
uniform bool player_active = true;

uniform vec2 wanderer_screen_pos = vec2(0.5, 0.5);
uniform float wanderer_lantern = 0.0;
uniform bool wanderer_active = false;

// Moon
uniform vec2 moon_direction = vec2(0.3, -0.4); // direction light comes from (screen space)
uniform float moon_strength : hint_range(0.0, 0.2) = 0.06;

// Light source positions (up to 16 crystals/lamps in screen UV space)
uniform vec2 light_positions[16];
uniform float light_intensities[16];
uniform int light_count = 0;

// Ambient
uniform float ambient_darkness : hint_range(0.0, 0.5) = 0.18;
uniform float light_falloff : hint_range(0.5, 4.0) = 2.0;

void fragment() {
	vec4 original = texture(screen_texture, SCREEN_UV);
	vec3 col = original.rgb;

	// Aspect ratio correction for circular lights
	vec2 aspect = vec2(1.0, 540.0 / 960.0);

	// --- Accumulate light contribution ---
	float total_light = 0.0;

	// Player warm-ish glow
	if (player_active) {
		vec2 delta = (SCREEN_UV - player_screen_pos) * aspect;
		float dist = length(delta);
		float radius = 0.12 + player_lantern * 0.14;
		float player_light = smoothstep(radius, 0.0, dist) * (0.5 + player_lantern * 0.5);
		total_light += player_light;
	}

	// Wanderer soft glow
	if (wanderer_active) {
		vec2 delta = (SCREEN_UV - wanderer_screen_pos) * aspect;
		float dist = length(delta);
		float radius = 0.08 + wanderer_lantern * 0.1;
		float wanderer_light = smoothstep(radius, 0.0, dist) * (0.3 + wanderer_lantern * 0.4);
		total_light += wanderer_light;
	}

	// Point lights (crystals, lamps)
	for (int i = 0; i < 16; i++) {
		if (i >= light_count) break;
		vec2 delta = (SCREEN_UV - light_positions[i]) * aspect;
		float dist = length(delta);
		float intensity = light_intensities[i];
		float radius = 0.04 + intensity * 0.08;
		float point_light = smoothstep(radius, 0.0, dist) * intensity;
		total_light += point_light * 0.6;
	}

	// Moon directional influence
	// Brighter on the side the moon shines from
	float moon_dot = dot(normalize(SCREEN_UV - 0.5), normalize(moon_direction));
	float moon_light = max(0.0, moon_dot) * moon_strength;
	// Also add a general moonlit ambient
	moon_light += moon_strength * 0.5;
	total_light += moon_light;

	// --- Apply darkness with light carving ---
	// Areas far from all lights get darkened
	float darkness = ambient_darkness * (1.0 - clamp(total_light, 0.0, 1.0));

	// Multiply blend for darkness
	vec3 dark_color = vec3(0.04, 0.06, 0.12); // deep cool blue-black
	col = mix(col, col * (1.0 - darkness) + dark_color * darkness * 0.3, 1.0);

	// Subtle warm tint near player light
	if (player_active) {
		vec2 delta = (SCREEN_UV - player_screen_pos) * aspect;
		float dist = length(delta);
		float warmth = smoothstep(0.15, 0.0, dist) * player_lantern * 0.08;
		col += vec3(warmth * 0.8, warmth * 0.6, warmth * 0.1); // warm orange tint
	}

	// Subtle cool halo near crystal/lamp lights
	for (int i = 0; i < 16; i++) {
		if (i >= light_count) break;
		vec2 delta = (SCREEN_UV - light_positions[i]) * aspect;
		float dist = length(delta);
		float halo = smoothstep(0.06, 0.0, dist) * light_intensities[i] * 0.04;
		col += vec3(halo * 0.5, halo * 0.7, halo); // cool blue halo
	}

	col = clamp(col, 0.0, 1.0);
	COLOR = vec4(col, original.a);
}
