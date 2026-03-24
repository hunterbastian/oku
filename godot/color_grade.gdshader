shader_type canvas_item;

// Color grading post-process for cozy winter night
// Vignette, cool shadows, desaturation, contrast, film grain

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_linear;
uniform float time = 0.0;

// Vignette
uniform float vignette_intensity : hint_range(0.0, 1.0) = 0.15;
uniform float vignette_softness : hint_range(0.1, 2.0) = 0.65;

// Color adjustments
uniform float saturation : hint_range(0.0, 2.0) = 0.9;
uniform float contrast : hint_range(0.5, 2.0) = 1.1;
uniform float temperature : hint_range(-0.1, 0.1) = -0.025; // negative = cooler
uniform vec3 shadow_tint = vec3(0.7, 0.82, 1.0); // cool blue push in shadows

// Film grain
uniform float grain_intensity : hint_range(0.0, 0.1) = 0.02;

// Hash for grain
float hash_grain(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

void fragment() {
	vec4 original = texture(screen_texture, SCREEN_UV);
	vec3 col = original.rgb;

	// --- Contrast ---
	col = (col - 0.5) * contrast + 0.5;
	col = clamp(col, 0.0, 1.0);

	// --- Saturation ---
	float lum = dot(col, vec3(0.299, 0.587, 0.114));
	col = mix(vec3(lum), col, saturation);

	// --- Cool temperature shift ---
	col.r += temperature * -1.0; // slightly less red
	col.b += temperature * -0.8; // slightly more blue
	col = clamp(col, 0.0, 1.0);

	// --- Shadow tint (push shadows toward cool blue) ---
	float shadow_amount = 1.0 - smoothstep(0.0, 0.45, lum);
	col = mix(col, col * shadow_tint, shadow_amount * 0.35);

	// --- Vignette (strong edge darkening) ---
	vec2 uv_centered = SCREEN_UV - 0.5;
	float dist = length(uv_centered * vec2(1.0, 0.5625)); // aspect ratio correction (960/540)
	// Inner vignette: subtle darkening
	float vignette = 1.0 - smoothstep(0.25, 0.25 + vignette_softness, dist) * vignette_intensity;
	// Outer edge: strong black fade
	float edge_fade = 1.0 - smoothstep(0.38, 0.72, dist);
	col *= vignette * edge_fade;

	// --- Film grain ---
	float grain = hash_grain(SCREEN_UV * 512.0 + vec2(time * 7.3, time * 3.7)) - 0.5;
	col += grain * grain_intensity;
	col = clamp(col, 0.0, 1.0);

	COLOR = vec4(col, original.a);
}
