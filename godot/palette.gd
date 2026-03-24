class_name Palette
extends RefCounted

# Sky — deep indigo-purple to soft periwinkle (not pure black)
static var sky_top = Color("0d1028")
static var sky_mid = Color("1a2848")
static var sky_bottom = Color("2a4068")

# Fog — warmer, lavender tint
static var fog = Color(0.78, 0.82, 0.92, 0.08)
static var fog_blue = Color(0.62, 0.70, 0.88, 0.1)
static var fog_glow = Color(0.85, 0.88, 0.96, 0.18)

# Moon — warm cream instead of pure white-blue
static var moon = Color("e8dcc8")

# Crystal — warmer cyan, more magical
static var crystal_core = Color("f0f8fc")
static var crystal_edge = Color("fafeff")
static var crystal_mid = Color("a8c8d8")
static var crystal_deep = Color("5a7888")
static var crystal_glow = Color(0.72, 0.88, 0.96, 0.22)
static var crystal_stone = Color("788a94")
static var crystal_garden = Color(0.88, 0.93, 0.96, 0.26)
static var crystal_ink = Color(0.30, 0.38, 0.44, 0.25)

# Rock — warmer grays with slight warmth
static var rock_top = Color("96a4b2")
static var rock_mid = Color("687c90")
static var rock_shadow = Color("3a4e60")
static var rock_snow = Color("e0eaf4")

# Lamp — warm golden amber (Ghibli lantern feel)
static var lamp_pole = Color("4a5462")
static var lamp_metal = Color("8a9aaa")
static var lamp_glass = Color("ffe8c8")
static var lamp_glow = Color(1.0, 0.88, 0.62, 0.28)
static var lamp_aura = Color(0.95, 0.82, 0.55, 0.18)

# Snow tile — warmer: lavender-tinted snow catching sky color
static var snow_top = Color("a8c4de")
static var snow_edge = Color("e0ecf6")
static var snow_side = Color("4a6880")
static var snow_shadow = Color("2a3e52")

# Ice tile — softer blue
static var ice_top = Color("80bce0")
static var ice_edge = Color("d8f0ff")
static var ice_side = Color("345878")

# Stone tile
static var stone_top = Color("5c7088")
static var stone_edge = Color("b0c4d8")
static var stone_side = Color("2e4050")

# Trees — warmer dark green, not pure navy
static var bark = Color("2a3038")
static var branch_snow = Color("d4e8f4")
static var pine_dark = Color("162838")
static var pine_mid = Color("223e52")
static var pine_glow = Color("88ccf0")

# Ruins/landmarks — softer, more ancient
static var ruin = Color("556878")
static var rune = Color("a0d8f8")

# Player — deep cloak with warm trim
static var cloak = Color("181e2e")
static var cloak_trim = Color("88b8e0")

# Wanderer — cream/warm white cloak (Ghibli character feel)
static var wanderer_cloak = Color("e4ddd4")
static var wanderer_trim = Color("9aa0a8")
static var wanderer_face = Color("f8f4f0")
static var wanderer_glow = Color(0.94, 0.92, 0.88, 0.18)

# Eye — warm sparkle
static var eye = Color("e0f4ff")

# Slime — softer, rounder feel
static var slime_top = Color("f4faff")
static var slime_mid = Color("dceef8")
static var slime_deep = Color("88b0c8")
static var slime_shadow = Color(0.18, 0.26, 0.32, 0.38)
static var slime_glow = Color(0.78, 0.90, 1.0, 0.24)

# General
static var shadow = Color(0.02, 0.03, 0.06, 0.35)

# Helper: shade a color by amount (-1 to 1)
static func shade(c: Color, amount: float) -> Color:
	var r = clampf(c.r + c.r * amount, 0.0, 1.0)
	var g = clampf(c.g + c.g * amount, 0.0, 1.0)
	var b = clampf(c.b + c.b * amount, 0.0, 1.0)
	return Color(r, g, b, c.a)
