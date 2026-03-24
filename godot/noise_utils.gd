class_name NoiseUtils
extends RefCounted

static func hash2(x: float, y: float, seed: float) -> float:
	var value = sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
	return value - floor(value)

static func smoothstep_val(value: float) -> float:
	return value * value * (3.0 - 2.0 * value)

static func lerp_val(a: float, b: float, t: float) -> float:
	return a + (b - a) * t

static func value_noise(x: float, y: float, seed: float) -> float:
	var x0 = floorf(x)
	var y0 = floorf(y)
	var x1 = x0 + 1.0
	var y1 = y0 + 1.0
	var sx = smoothstep_val(x - x0)
	var sy = smoothstep_val(y - y0)
	var n00 = hash2(x0, y0, seed)
	var n10 = hash2(x1, y0, seed)
	var n01 = hash2(x0, y1, seed)
	var n11 = hash2(x1, y1, seed)
	var ix0 = lerp_val(n00, n10, sx)
	var ix1 = lerp_val(n01, n11, sx)
	return lerp_val(ix0, ix1, sy)

static func fractal_noise(x: float, y: float, seed: float) -> float:
	var total = 0.0
	var amplitude = 0.5
	var frequency = 1.0
	var amplitude_sum = 0.0
	for octave in 4:
		total += value_noise(x * frequency, y * frequency, seed + octave * 19.0) * amplitude
		amplitude_sum += amplitude
		amplitude *= 0.5
		frequency *= 2.0
	return total / amplitude_sum
