shader_type canvas_item;

// Dreamy bloom post-process for cozy winter night
// Reads screen texture, extracts bright pixels, applies gaussian-ish blur

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;
uniform float bloom_threshold : hint_range(0.0, 1.0) = 0.65;
uniform float bloom_intensity : hint_range(0.0, 1.0) = 0.35;
uniform float bloom_radius : hint_range(1.0, 8.0) = 3.0;
uniform vec3 bloom_tint = vec3(0.75, 0.88, 1.0); // cool blue tint

void fragment() {
	vec2 pixel_size = SCREEN_PIXEL_SIZE;
	vec4 original = texture(screen_texture, SCREEN_UV);

	// Multi-sample blur for bloom extraction
	vec3 bloom_sum = vec3(0.0);
	float total_weight = 0.0;

	// 9-tap cross pattern + diagonals for soft blur
	for (int x = -2; x <= 2; x++) {
		for (int y = -2; y <= 2; y++) {
			vec2 offset = vec2(float(x), float(y)) * pixel_size * bloom_radius;
			vec4 sample_col = texture(screen_texture, SCREEN_UV + offset);

			// Luminance of sample
			float lum = dot(sample_col.rgb, vec3(0.299, 0.587, 0.114));

			// Extract only bright parts above threshold with soft knee
			float knee = 0.1;
			float soft = lum - bloom_threshold + knee;
			soft = clamp(soft / (2.0 * knee + 0.0001), 0.0, 1.0);
			soft = soft * soft;
			float contribution = max(soft, max(0.0, lum - bloom_threshold));

			// Gaussian-ish weight based on distance
			float dist = length(vec2(float(x), float(y)));
			float weight = exp(-dist * dist * 0.18);

			bloom_sum += sample_col.rgb * contribution * weight;
			total_weight += weight;
		}
	}

	bloom_sum /= max(total_weight, 0.001);

	// Apply cool blue tint to bloom
	bloom_sum *= bloom_tint;

	// Additive blend with screen
	vec3 result = original.rgb + bloom_sum * bloom_intensity;

	COLOR = vec4(result, original.a);
}
