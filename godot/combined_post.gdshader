shader_type canvas_item;

// Combined post-process: bloom + shimmer + lighting + color grade
// Single SCREEN_TEXTURE read, one pass

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;
uniform float time = 0.0;

// --- Bloom ---
uniform float bloom_threshold : hint_range(0.0, 1.0) = 0.65;
uniform float bloom_intensity : hint_range(0.0, 1.0) = 0.35;
uniform float bloom_radius : hint_range(1.0, 8.0) = 3.0;

// --- Lighting ---
uniform vec2 player_screen_pos = vec2(0.5, 0.5);
uniform float player_lantern = 0.0;
uniform bool player_active = true;
uniform vec2 wanderer_screen_pos = vec2(0.5, 0.5);
uniform float wanderer_lantern = 0.0;
uniform bool wanderer_active = false;
uniform float moon_strength : hint_range(0.0, 0.2) = 0.06;
uniform vec2 light_positions[16];
uniform float light_intensities[16];
uniform int light_count = 0;

// --- Color grade ---
uniform float vignette_intensity : hint_range(0.0, 1.0) = 0.15;
uniform float vignette_softness : hint_range(0.1, 2.0) = 0.65;

// Hash functions
float hash_f(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

void fragment() {
	vec4 original = texture(screen_texture, SCREEN_UV);
	vec3 col = original.rgb;
	vec2 pixel_size = SCREEN_PIXEL_SIZE;
	vec2 aspect = vec2(1.0, 540.0 / 960.0);
	float lum = dot(col, vec3(0.299, 0.587, 0.114));

	// ===== BLOOM (simplified 5-tap cross) =====
	vec3 bloom_sum = vec3(0.0);
	float bloom_weight = 0.0;
	for (int i = 0; i < 5; i++) {
		vec2 offsets[5] = vec2[5](
			vec2(0.0, 0.0),
			vec2(1.0, 0.0), vec2(-1.0, 0.0),
			vec2(0.0, 1.0), vec2(0.0, -1.0)
		);
		vec2 offset = offsets[i] * pixel_size * bloom_radius;
		vec3 s = texture(screen_texture, SCREEN_UV + offset).rgb;
		float s_lum = dot(s, vec3(0.299, 0.587, 0.114));
		float contrib = max(0.0, s_lum - bloom_threshold);
		float w = (i == 0) ? 1.0 : 0.5;
		bloom_sum += s * contrib * w;
		bloom_weight += w;
	}
	bloom_sum /= max(bloom_weight, 0.001);
	// Bloom tint: warm-cool mix (warm near center, cool at edges — Ghibli light)
	float v_dist_raw = length((SCREEN_UV - 0.5) * vec2(1.0, 0.5625));
	vec3 bloom_tint = mix(vec3(0.95, 0.88, 0.78), vec3(0.75, 0.85, 1.0), clamp(v_dist_raw * 2.0, 0.0, 1.0));
	col += bloom_sum * bloom_tint * bloom_intensity;

	// ===== SNOW SHIMMER (single scale, cheap) =====
	float snow_mask = smoothstep(0.38, 0.53, lum);
	vec2 uv_s = SCREEN_UV * 80.0;
	float sparkle_hash = hash_f(floor(uv_s));
	float phase = sparkle_hash * 6.28 + time * (1.2 + sparkle_hash * 0.8);
	float twinkle = pow(max(0.0, sin(phase)), 14.0) * step(0.83, sparkle_hash);
	vec2 cell_pos = fract(uv_s) - 0.5;
	float center_fade = 1.0 - smoothstep(0.0, 0.22, length(cell_pos));
	col += vec3(0.9, 0.95, 1.0) * twinkle * center_fade * snow_mask * 0.035;

	// ===== LIGHTING =====
	float total_light = 0.0;

	// Player warm glow
	if (player_active) {
		vec2 delta = (SCREEN_UV - player_screen_pos) * aspect;
		float dist = length(delta);
		float radius = 0.12 + player_lantern * 0.14;
		total_light += smoothstep(radius, 0.0, dist) * (0.5 + player_lantern * 0.5);
	}

	// Wanderer glow
	if (wanderer_active) {
		vec2 delta = (SCREEN_UV - wanderer_screen_pos) * aspect;
		float dist = length(delta);
		float radius = 0.08 + wanderer_lantern * 0.1;
		total_light += smoothstep(radius, 0.0, dist) * (0.3 + wanderer_lantern * 0.4);
	}

	// Point lights (max 16)
	for (int i = 0; i < 16; i++) {
		if (i >= light_count) break;
		vec2 delta = (SCREEN_UV - light_positions[i]) * aspect;
		float dist = length(delta);
		float intensity = light_intensities[i];
		total_light += smoothstep(0.04 + intensity * 0.08, 0.0, dist) * intensity * 0.6;
	}

	// Moon ambient
	float moon_dot = dot(normalize(SCREEN_UV - 0.5), normalize(vec2(0.3, -0.4)));
	total_light += (max(0.0, moon_dot) + 0.5) * moon_strength;

	// Apply darkness
	float darkness = 0.18 * (1.0 - clamp(total_light, 0.0, 1.0));
	col = col * (1.0 - darkness) + vec3(0.04, 0.06, 0.12) * darkness * 0.3;

	// Warm tint near player
	if (player_active) {
		vec2 delta = (SCREEN_UV - player_screen_pos) * aspect;
		float warmth = smoothstep(0.15, 0.0, length(delta)) * player_lantern * 0.08;
		col += vec3(warmth * 0.8, warmth * 0.6, warmth * 0.1);
	}

	// ===== COLOR GRADE — Ghibli cozy + dreamy =====
	// Soft contrast (not harsh)
	col = (col - 0.5) * 1.06 + 0.5;
	col = clamp(col, 0.0, 1.0);

	// Slightly reduced saturation for dreamy watercolor feel
	float final_lum = dot(col, vec3(0.299, 0.587, 0.114));
	col = mix(vec3(final_lum), col, 0.85);

	// Warm-cool split: warm highlights, cool shadows (Ghibli signature)
	// Highlights get subtle warm push
	float highlight_amount = smoothstep(0.45, 0.85, final_lum);
	col += vec3(0.015, 0.008, -0.005) * highlight_amount;
	// Shadows get soft purple-blue tint (not pure blue)
	float shadow_amount = 1.0 - smoothstep(0.0, 0.4, final_lum);
	col = mix(col, col * vec3(0.75, 0.72, 0.88), shadow_amount * 0.3);
	col = clamp(col, 0.0, 1.0);

	// Dreamy soft glow — brighten midtones slightly
	float midtone = 1.0 - abs(final_lum - 0.45) * 2.0;
	midtone = max(0.0, midtone);
	col += vec3(0.02, 0.018, 0.025) * midtone;

	// Gentle breathing — whole image subtly pulses warmer/cooler
	float breath = sin(time * 0.12) * 0.008;
	col.r += breath;
	col.b -= breath * 0.6;

	// Soft vignette (warm dark edges, not pure black — like looking through a window)
	vec2 uv_centered = SCREEN_UV - 0.5;
	float v_dist = length(uv_centered * vec2(1.0, 0.5625));
	float vignette = 1.0 - smoothstep(0.28, 0.28 + vignette_softness, v_dist) * vignette_intensity;
	float edge_fade = 1.0 - smoothstep(0.42, 0.78, v_dist);
	// Warm vignette color instead of pure black
	vec3 vignette_color = mix(col, col * vec3(0.6, 0.5, 0.55), 1.0 - edge_fade);
	col = mix(vignette_color, col, edge_fade) * vignette;

	// Very subtle film grain (like old film stock — adds to dreamy feel)
	float grain = hash_f(SCREEN_UV * 400.0 + vec2(time * 5.1, time * 2.8)) - 0.5;
	col += grain * 0.015;
	col = clamp(col, 0.0, 1.0);

	COLOR = vec4(col, original.a);
}
