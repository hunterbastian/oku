shader_type canvas_item;

// Subtle twinkling sparkles on snow surfaces
// Like tiny stars catching moonlight on the snow

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;
uniform float time = 0.0;
uniform float shimmer_intensity : hint_range(0.0, 0.1) = 0.035;
uniform float sparkle_density : hint_range(10.0, 200.0) = 80.0;
uniform float brightness_threshold : hint_range(0.2, 0.8) = 0.38;

// Hash function for pseudo-random sparkle positions
float hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

// Smooth noise for organic variation
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	float a = hash(i);
	float b = hash(i + vec2(1.0, 0.0));
	float c = hash(i + vec2(0.0, 1.0));
	float d = hash(i + vec2(1.0, 1.0));
	return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void fragment() {
	vec4 original = texture(screen_texture, SCREEN_UV);
	float lum = dot(original.rgb, vec3(0.299, 0.587, 0.114));

	// Only shimmer on brighter (snow-colored) areas
	float snow_mask = smoothstep(brightness_threshold, brightness_threshold + 0.15, lum);

	// Also check for cool/blue-ish tones (snow palette)
	float blue_bias = original.b - (original.r + original.g) * 0.4;
	float cool_mask = smoothstep(-0.05, 0.08, blue_bias);
	snow_mask *= mix(0.5, 1.0, cool_mask);

	// Create sparkle grid at multiple scales for organic feel
	vec2 uv_scaled_1 = SCREEN_UV * sparkle_density;
	vec2 uv_scaled_2 = SCREEN_UV * sparkle_density * 1.73 + vec2(17.3, 31.7);
	vec2 uv_scaled_3 = SCREEN_UV * sparkle_density * 0.61 + vec2(43.1, 7.9);

	// Each sparkle point has its own phase and lifetime
	float sparkle_1 = hash(floor(uv_scaled_1));
	float sparkle_2 = hash(floor(uv_scaled_2));
	float sparkle_3 = hash(floor(uv_scaled_3));

	// Animate: each sparkle fades in and out at different rates
	float phase_1 = sparkle_1 * 6.28 + time * (1.2 + sparkle_1 * 0.8);
	float phase_2 = sparkle_2 * 6.28 + time * (0.9 + sparkle_2 * 1.1);
	float phase_3 = sparkle_3 * 6.28 + time * (1.5 + sparkle_3 * 0.6);

	// Sharp on/off with smooth envelope
	float twinkle_1 = pow(max(0.0, sin(phase_1)), 12.0) * step(0.82, sparkle_1);
	float twinkle_2 = pow(max(0.0, sin(phase_2)), 16.0) * step(0.85, sparkle_2);
	float twinkle_3 = pow(max(0.0, sin(phase_3)), 10.0) * step(0.80, sparkle_3);

	// Center fade: sparkle is brightest at cell center
	vec2 cell_pos_1 = fract(uv_scaled_1) - 0.5;
	vec2 cell_pos_2 = fract(uv_scaled_2) - 0.5;
	vec2 cell_pos_3 = fract(uv_scaled_3) - 0.5;
	float center_1 = 1.0 - smoothstep(0.0, 0.25, length(cell_pos_1));
	float center_2 = 1.0 - smoothstep(0.0, 0.2, length(cell_pos_2));
	float center_3 = 1.0 - smoothstep(0.0, 0.3, length(cell_pos_3));

	float sparkle = twinkle_1 * center_1 + twinkle_2 * center_2 * 0.7 + twinkle_3 * center_3 * 0.5;
	sparkle *= snow_mask * shimmer_intensity;

	// Cool white sparkle color
	vec3 sparkle_color = vec3(0.9, 0.95, 1.0);
	vec3 result = original.rgb + sparkle_color * sparkle;

	COLOR = vec4(result, original.a);
}
