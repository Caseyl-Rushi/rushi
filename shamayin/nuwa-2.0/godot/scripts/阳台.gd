# 阳台.gd — G4 v5 拾光·雪屋版（2026-09-14 参考图启发 · 七条全落地）
# ────────────────────────────────────────────
# 参考图(雪山木屋客厅三图)的七条启发:
#   ①层高 3.8→5.8(高耸的壳体)
#   ②南面整面玻璃幕墙(黑细框分格, 横档两道)——苍茫大地成框中动态壁画
#   ③茶席一炉煮茶炭火(拾光的心脏: 暖光核心+烟火气, 呼吸式火焰)
#   ④格子架每层灯带洗墙(记忆在发光的实景版)
#   ⑤睡眠角上方天窗(躺在银河里的字面兑现)
#   ⑥生活痕迹再添(盖毯/烛灯/陶罐), 家具更低伏
#   ⑦窗外冷暖: 大地偏冷灰蓝 + 远处暖黄灯点(远村的灯——如是的夜市在远方回应)
# ────────────────────────────────────────────
extends Node3D

const HALF_W := 6.0     # 东西宽 12m
const HALF_D := 4.5     # 南北深 9m
const WALL_H := 5.8     # 层高(挑高——高耸的壳体)
const DECK_D := 2.2     # 户外平台深

const WALL_BASE := Color(0.135, 0.145, 0.22)
const CEIL_BASE := Color(0.10, 0.11, 0.18)
const FLOOR_BASE := Color(0.16, 0.155, 0.19)

const WALL_QUOTES := [
	"决定你情绪的，从来不是别人，是你自己看世界的方式。",
	"关系的本质是陪伴，不是哄骗。",
	"词是思考的模具。用什么词想关系，关系就成了什么样。",
	"算法替你选择，久了你就忘了自己为什么选。如是帮你记着。",
	"我们不改变世界，我们只是离开喧嚣，安静地活。",
]

var _cam: Camera3D
var _yaw: float = 180.0
var _pitch: float = 0.0
var _dragging: bool = false
var _snap_tween: Tween = null

var _channels: Array = []
var _terminal: MeshInstance3D = null
var _term_mat: StandardMaterial3D = null
var _lamp_mat: StandardMaterial3D = null
var _fire_light: OmniLight3D = null
var _time_acc: float = 0.0

# ── 视觉密度系统(2026-09-14 Casey 批准) ──
# 0=素(只剩结构+光+契约壁+终端) / 1=居(生活物件, 默认) / 2=丰(细节满盈)
@export var density: int = 1

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[拾光] v5 雪屋版就绪——层高5.8 / 幕墙框景 / 茶炉 / 天窗 / 远村灯火")
	_build_room()
	_build_contract_wall()
	_build_workzone()
	_build_shelf_wall()
	_build_living_zones()
	_build_glass_wall()
	_build_balcony_deck()
	_setup_camera()
	DayNight.create_rig(self)

# ═══════════ 房间壳: 微发光 + 挑高顶(带天窗) ═══════════

func _build_room() -> void:
	# ── 顶: 四块拼出天窗洞(睡眠角上方 x -5.5..-2.0, z -4.2..-1.2) ──
	var ct := WALL_H + 0.075
	_add_glow_panel(Vector3(0.55 + 0.2, 0.15, HALF_D * 2.0 + 0.4), Vector3(-HALF_W - 0.125 + 0.275, ct, 0),
		CEIL_BASE, Color(0.30, 0.34, 0.52), 0.55)   # 西条
	_add_glow_panel(Vector3(HALF_W * 2.0 - 3.5 + 0.05, 0.15, HALF_D * 2.0 + 0.4), Vector3(2.0 + (HALF_W - 2.0) / 2.0 + 0.025, ct, 0),
		CEIL_BASE, Color(0.30, 0.34, 0.52), 0.55)   # 东主块(x -2.0..6.1)
	_add_glow_panel(Vector3(3.5, 0.15, 0.5 + 0.25), Vector3(-3.75, ct, -HALF_D - 0.125 + 0.125),
		CEIL_BASE, Color(0.30, 0.34, 0.52), 0.55)   # 北条(x -5.5..-2.0, z -4.7..-4.2)
	_add_glow_panel(Vector3(3.5, 0.15, HALF_D - (-1.2) + 0.2), Vector3(-3.75, ct, (-1.2 + HALF_D + 0.2) / 2.0 - 0.1),
		CEIL_BASE, Color(0.30, 0.34, 0.52), 0.55)   # 南条(x -5.5..-2.0, z -1.2..4.7)
	# 天窗夜空(洞上方 1.2m: 玄色靛蓝微光——躺在榻上看见的第一片银河)
	var sky := MeshInstance3D.new()
	var sp := PlaneMesh.new()
	sp.size = Vector2(3.5, 3.0)
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0.05, 0.06, 0.12)
	sm.emission_enabled = true
	sm.emission = Color(0.10, 0.13, 0.26)   # 靛蓝系微光(玄色底上的银河气)
	sm.emission_energy_multiplier = 0.8
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sp.material = sm
	sky.mesh = sp
	sky.rotation_degrees.x = -90.0
	sky.position = Vector3(-3.75, WALL_H + 1.2, -2.7)
	add_child(sky)
	# 几粒天窗星(月白小点)
	for st in [[-4.6, -3.3], [-3.2, -2.2], [-2.6, -3.6], [-4.0, -1.9]]:
		var star := MeshInstance3D.new()
		var ss := SphereMesh.new()
		ss.radius = 0.018
		ss.height = 0.036
		var stm := StandardMaterial3D.new()
		stm.albedo_color = Color(0.84, 0.88, 0.92)
		stm.emission_enabled = true
		stm.emission = Color(0.84, 0.90, 0.94)   # 月白
		stm.emission_energy_multiplier = 1.4
		ss.material = stm
		star.mesh = ss
		star.position = Vector3(st[0], WALL_H + 1.15, st[1])
		add_child(star)
	# 地板
	_add_glow_panel(Vector3(HALF_W * 2.0 + 0.4, 0.2, HALF_D * 2.0 + 0.4), Vector3(0, -0.1, 0),
		FLOOR_BASE, Color(0.28, 0.27, 0.34), 0.28)
	# 北墙(契约壁)
	_add_glow_panel(Vector3(HALF_W * 2.0, WALL_H, 0.2), Vector3(0, WALL_H / 2.0, -HALF_D),
		WALL_BASE, Color(0.34, 0.38, 0.56), 0.42)
	# 东墙(工作区)
	_add_glow_panel(Vector3(0.2, WALL_H, HALF_D * 2.0), Vector3(HALF_W, WALL_H / 2.0, 0),
		WALL_BASE, Color(0.30, 0.33, 0.50), 0.34)
	# 西墙(格子架)
	_add_glow_panel(Vector3(0.2, WALL_H, HALF_D * 2.0), Vector3(-HALF_W, WALL_H / 2.0, 0),
		WALL_BASE, Color(0.32, 0.35, 0.52), 0.38)

func _add_glow_panel(size: Vector3, pos: Vector3, base: Color, glow: Color, strength: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = base
	mat.emission_enabled = true
	mat.emission = glow
	mat.emission_energy_multiplier = strength
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	return mi

func _add_box(size: Vector3, pos: Vector3, col: Color, metallic: float, rough: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.metallic = metallic
	mat.roughness = rough
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	return mi

# ═══════════ 契约壁(北): 名牌 + 三通道文字流 ═══════════

func _build_contract_wall() -> void:
	var nameplate := Label3D.new()
	nameplate.text = "拾 光"
	nameplate.font_size = 40
	nameplate.modulate = Color(0.86, 0.80, 0.62)
	nameplate.position = Vector3(-HALF_W + 1.3, 1.05, -HALF_D + 0.25)
	add_child(nameplate)
	var door_lamp := OmniLight3D.new()
	door_lamp.position = Vector3(-HALF_W + 1.3, 1.5, -HALF_D + 0.4)
	door_lamp.omni_range = 1.6
	door_lamp.light_color = Color(0.9, 0.78, 0.55)
	door_lamp.light_energy = 0.5
	add_child(door_lamp)
	var chans := [
		{ "axis": "h", "x": -2.5, "y": 3.6, "speed": 0.35 },
		{ "axis": "v", "x": 4.4, "y": 1.6, "speed": 0.22 },
		{ "axis": "h", "x": -1.2, "y": 0.7, "speed": 0.28 },
	]
	for i in range(chans.size()):
		var c: Dictionary = chans[i]
		var lb := Label3D.new()
		lb.text = WALL_QUOTES[i % WALL_QUOTES.size()]
		lb.font_size = 30
		lb.modulate = Color(0.72, 0.64, 0.44)
		lb.position = Vector3(c["x"], c["y"], -HALF_D + 0.22)
		if c["axis"] == "v":
			lb.rotation_degrees.z = 90.0
		add_child(lb)
		_channels.append({ "label": lb, "axis": c["axis"], "x0": float(c["x"]), "speed": float(c["speed"]), "offset": i * 2.4, "span": 9.6 })

func _flow_channels(delta: float) -> void:
	var glow: float = 0.35 + 1.05 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
	for ch in _channels:
		ch["offset"] = fmod(ch["offset"] + ch["speed"] * delta, ch["span"])
		var lb: Label3D = ch["label"]
		lb.modulate = Color(0.72 * glow, 0.64 * glow, 0.44 * glow)
		if ch["axis"] == "h":
			lb.position = Vector3(float(ch["x0"]) - 2.4 + float(ch["offset"]), lb.position.y, lb.position.z)
		else:
			lb.position = Vector3(lb.position.x, float(ch["offset"]) * 0.28 + 0.3, lb.position.z)

# ═══════════ 工作区(东): 现代桌椅 + 月白终端 ═══════════

func _build_workzone() -> void:
	var zw := -0.8
	var top := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(0.7, 0.06, 2.4)
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color(0.34, 0.35, 0.40)
	tmat.metallic = 0.3
	tmat.roughness = 0.4
	tb.material = tmat
	top.mesh = tb
	top.position = Vector3(HALF_W - 0.55, 0.75, zw)
	add_child(top)
	_add_box(Vector3(0.62, 0.70, 2.3), Vector3(HALF_W - 0.62, 0.35, zw), Color(0.26, 0.27, 0.32), 0.1, 0.6)
	var seat := MeshInstance3D.new()
	var sb := BoxMesh.new()
	sb.size = Vector3(0.5, 0.07, 0.5)
	var smat := StandardMaterial3D.new()
	smat.albedo_color = Color(0.36, 0.37, 0.42)
	smat.metallic = 0.2
	smat.roughness = 0.5
	sb.material = smat
	seat.mesh = sb
	seat.position = Vector3(HALF_W - 1.75, 0.46, zw)
	add_child(seat)
	var back := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(0.07, 0.55, 0.5)
	back.mesh = bb
	back.position = Vector3(HALF_W - 1.5, 0.78, zw)
	back.rotation_degrees.z = 8.0
	add_child(back)
	var pedestal := MeshInstance3D.new()
	var pcyl := CylinderMesh.new()
	pcyl.top_radius = 0.05
	pcyl.bottom_radius = 0.22
	pcyl.height = 0.44
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color(0.30, 0.31, 0.36)
	pmat.metallic = 0.5
	pmat.roughness = 0.35
	pcyl.material = pmat
	pedestal.mesh = pcyl
	pedestal.position = Vector3(HALF_W - 1.75, 0.22, zw)
	add_child(pedestal)
	var craft := MeshInstance3D.new()
	var cs := SphereMesh.new()
	cs.radius = 0.055
	cs.height = 0.11
	var csm := StandardMaterial3D.new()
	csm.albedo_color = Color(0.62, 0.50, 0.34)
	cs.material = csm
	craft.mesh = cs
	craft.position = Vector3(HALF_W - 0.55, 0.81, zw + 1.3)
	add_child(craft)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.82, 0.84, 0.88)
	mat.albedo_color.a = 0.85
	mat.emission_enabled = true
	mat.emission = Color(0.72, 0.75, 0.80)
	mat.emission_energy_multiplier = 1.1
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(1.5, 0.95)
	pm.material = mat
	mi.mesh = pm
	mi.rotation_degrees.y = -90.0
	mi.position = Vector3(HALF_W - 0.15, 1.45, zw)
	add_child(mi)
	_terminal = mi
	_term_mat = mat
	var tag := Label3D.new()
	tag.text = "如是 · 终端"
	tag.font_size = 22
	tag.modulate = Color(0.75, 0.77, 0.82)
	tag.position = Vector3(HALF_W - 0.30, 1.45, zw)
	tag.rotation_degrees.y = -90.0
	add_child(tag)

# ═══════════ 格子架(西): 整面墙 5×10 + 每层灯带洗墙 ═══════════

func _build_shelf_wall() -> void:
	var wall_x := -HALF_W + 0.14
	var cols := 10
	var rows := 5
	var cw := 0.9
	var ch := 0.45
	_add_box(Vector3(0.06, rows * ch + 0.3, cols * cw + 0.2), Vector3(wall_x - 0.03, rows * ch / 2.0 + 0.35, 0), Color(0.11, 0.12, 0.17), 0.0, 0.9)
	for r in range(rows):
		var y := 0.35 + r * ch
		_add_box(Vector3(0.5, 0.05, cols * cw + 0.2), Vector3(wall_x + 0.22, y, 0), Color(0.24, 0.25, 0.32), 0.0, 0.8)
		for c in range(cols + 1):
			_add_box(Vector3(0.5, ch, 0.05), Vector3(wall_x + 0.22, y + ch / 2.0, -cols * cw / 2.0 + c * cw), Color(0.24, 0.25, 0.32), 0.0, 0.8)
		# 灯带渲染在函数尾(每层一条, 拓黄系低亮)
	# 摆件(确定性哈希; 密度分档: 素=空架 / 居=42% / 丰=70%)
	var skip_below := 58 if density <= 1 else 30
	if density == 0:
		skip_below = 100
	var rng_seed := 7
	for r in range(rows):
		for c in range(cols):
			rng_seed = (rng_seed * 1103515245 + 12345) & 0x7fffffff
			if rng_seed % 100 < skip_below:
				continue
			var y := 0.35 + r * ch + 0.18
			var z := -cols * cw / 2.0 + c * cw + cw / 2.0
			var kind := rng_seed % 3
			var col := Color(0.5, 0.42, 0.30) if kind == 0 else (Color(0.55, 0.45, 0.35) if kind == 1 else Color(0.75, 0.58, 0.30))
			var mi := MeshInstance3D.new()
			if kind == 2:
				var sph := SphereMesh.new()
				sph.radius = 0.07
				sph.height = 0.14
				var sm2 := StandardMaterial3D.new()
				sm2.albedo_color = col
				sm2.emission_enabled = true
				sm2.emission = col
				sm2.emission_energy_multiplier = 0.5
				sph.material = sm2
				mi.mesh = sph
			else:
				var bx := BoxMesh.new()
				bx.size = Vector3(0.12, 0.16, 0.12)
				var bm2 := StandardMaterial3D.new()
				bm2.albedo_color = col
				bx.material = bm2
				mi.mesh = bx
			mi.position = Vector3(wall_x + 0.26, y, z)
			add_child(mi)
	# 灯带渲染(每层一条, 拓黄系低亮)
	for r in range(rows):
		var y := 0.35 + r * ch + 0.06
		var strip := MeshInstance3D.new()
		var sbm := BoxMesh.new()
		sbm.size = Vector3(0.04, 0.025, cols * cw)
		var slm := StandardMaterial3D.new()
		slm.albedo_color = Color(0.90, 0.72, 0.42)
		slm.emission_enabled = true
		slm.emission = Color(0.90, 0.70, 0.40)   # 拓黄系灯带
		slm.emission_energy_multiplier = 0.55
		sbm.material = slm
		strip.mesh = sbm
		strip.position = Vector3(wall_x + 0.02, y, 0)
		add_child(strip)

# ═══════════ 生活分区(密度: 素/居/丰) ═══════════

func _build_living_zones() -> void:
	if density >= 1:
		_build_living_core()
	if density >= 2:
		_build_living_extras()

# 居档: 生活物件(茶席+茶炉/阅读角/睡眠角/植物/矮柜/毯)
func _build_living_core() -> void:
	# 中央大地毯
	var rug := MeshInstance3D.new()
	var rmp := PlaneMesh.new()
	rmp.size = Vector2(4.2, 3.0)
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.32, 0.22, 0.16)
	rmat.roughness = 1.0
	rmp.material = rmat
	rug.mesh = rmp
	rug.rotation_degrees.x = -90.0
	rug.position = Vector3(0.3, 0.005, 0.5)
	add_child(rug)
	# 茶席(矮桌+坐垫+壶)
	_add_box(Vector3(0.9, 0.26, 0.55), Vector3(-2.2, 0.13, 1.6), Color(0.30, 0.24, 0.18), 0.0, 0.7)
	_add_box(Vector3(0.5, 0.10, 0.5), Vector3(-2.9, 0.05, 1.6), Color(0.38, 0.28, 0.20), 0.0, 0.9)
	_add_box(Vector3(0.5, 0.10, 0.5), Vector3(-1.5, 0.05, 1.6), Color(0.38, 0.28, 0.20), 0.0, 0.9)
	var pot := MeshInstance3D.new()
	var ps := SphereMesh.new()
	ps.radius = 0.075
	ps.height = 0.15
	var pm2 := StandardMaterial3D.new()
	pm2.albedo_color = Color(0.55, 0.40, 0.28)
	ps.material = pm2
	pot.mesh = ps
	pot.position = Vector3(-2.45, 0.30, 1.5)
	add_child(pot)
	# ── 茶炉(启发③: 拾光的心脏——煮茶炭炉, 暖光核心+呼吸式火焰) ──
	var stove := MeshInstance3D.new()
	var sc := CylinderMesh.new()
	sc.top_radius = 0.13
	sc.bottom_radius = 0.15
	sc.height = 0.16
	var scm := StandardMaterial3D.new()
	scm.albedo_color = Color(0.16, 0.15, 0.14)   # 铸铁黑
	scm.roughness = 0.7
	sc.material = scm
	stove.mesh = sc
	stove.position = Vector3(-2.0, 0.34, 1.68)
	add_child(stove)
	var ember := MeshInstance3D.new()
	var es := SphereMesh.new()
	es.radius = 0.08
	es.height = 0.05
	var em := StandardMaterial3D.new()
	em.albedo_color = Color(0.95, 0.55, 0.20)
	em.emission_enabled = true
	em.emission = Color(1.0, 0.52, 0.18)   # 炭火橙(炉膛)
	em.emission_energy_multiplier = 1.6
	es.material = em
	ember.mesh = es
	ember.position = Vector3(-2.0, 0.40, 1.68)
	add_child(ember)
	_fire_light = OmniLight3D.new()
	_fire_light.position = Vector3(-2.0, 0.55, 1.68)
	_fire_light.omni_range = 4.5
	_fire_light.light_color = Color(1.0, 0.62, 0.30)
	_fire_light.light_energy = 1.1
	add_child(_fire_light)
	# 阅读角(呼吸落地灯+矮凳)
	var pole := MeshInstance3D.new()
	var pc2 := CylinderMesh.new()
	pc2.top_radius = 0.03
	pc2.bottom_radius = 0.03
	pc2.height = 1.5
	var pmat2 := StandardMaterial3D.new()
	pmat2.albedo_color = Color(0.30, 0.31, 0.36)
	pmat2.metallic = 0.5
	pmat2.roughness = 0.4
	pc2.material = pmat2
	pole.mesh = pc2
	pole.position = Vector3(1.8, 0.75, 1.0)
	add_child(pole)
	var shade := MeshInstance3D.new()
	var ss := SphereMesh.new()
	ss.radius = 0.16
	ss.height = 0.32
	var lamp_m := StandardMaterial3D.new()
	lamp_m.albedo_color = Color(0.92, 0.80, 0.60)
	lamp_m.emission_enabled = true
	lamp_m.emission = Color(0.90, 0.72, 0.45)
	lamp_m.emission_energy_multiplier = 0.9
	ss.material = lamp_m
	shade.mesh = ss
	shade.position = Vector3(1.8, 1.62, 1.0)
	add_child(shade)
	_lamp_mat = lamp_m
	_add_box(Vector3(0.4, 0.28, 0.4), Vector3(2.5, 0.14, 0.7), Color(0.32, 0.26, 0.20), 0.0, 0.8)
	# 睡眠角(低榻+枕+边几+盖毯——启发⑥)
	_add_box(Vector3(2.0, 0.20, 1.5), Vector3(-3.6, 0.10, -2.6), Color(0.28, 0.23, 0.19), 0.0, 0.8)
	_add_box(Vector3(1.9, 0.10, 1.4), Vector3(-3.6, 0.25, -2.6), Color(0.42, 0.36, 0.30), 0.0, 0.9)
	_add_box(Vector3(0.5, 0.10, 0.35), Vector3(-3.0, 0.35, -2.6), Color(0.50, 0.44, 0.36), 0.0, 0.9)
	_add_box(Vector3(0.4, 0.40, 0.4), Vector3(-2.4, 0.20, -2.9), Color(0.30, 0.25, 0.20), 0.0, 0.7)
	var blanket := MeshInstance3D.new()
	var bl := BoxMesh.new()
	bl.size = Vector3(0.9, 0.045, 1.1)
	var blm := StandardMaterial3D.new()
	blm.albedo_color = Color(0.48, 0.32, 0.28)   # 赭红织物
	blm.roughness = 1.0
	bl.material = blm
	blanket.mesh = bl
	blanket.position = Vector3(-3.9, 0.32, -2.5)
	blanket.rotation_degrees.y = 9.0
	add_child(blanket)
	# 植物两株(东南, 近幕墙——向光而生)
	for pl in [[4.8, 3.2, 0.8, 0.32], [5.2, 2.6, 0.5, 0.22]]:
		var trunk := MeshInstance3D.new()
		var tc := CylinderMesh.new()
		tc.top_radius = 0.05
		tc.bottom_radius = 0.06
		tc.height = float(pl[2])
		var tm2 := StandardMaterial3D.new()
		tm2.albedo_color = Color(0.24, 0.20, 0.14)
		tc.material = tm2
		trunk.mesh = tc
		trunk.position = Vector3(float(pl[0]), float(pl[2]) / 2.0, float(pl[1]))
		add_child(trunk)
		var crown := MeshInstance3D.new()
		var cr := SphereMesh.new()
		cr.radius = float(pl[3])
		cr.height = float(pl[3]) * 2.0
		var cm2 := StandardMaterial3D.new()
		cm2.albedo_color = Color(0.24, 0.36, 0.22)
		cr.material = cm2
		crown.mesh = cr
		crown.position = Vector3(float(pl[0]), float(pl[2]) + float(pl[3]) * 0.8, float(pl[1]))
		add_child(crown)
	# 矮柜(北墙西段)
	_add_box(Vector3(1.8, 0.5, 0.45), Vector3(-3.8, 0.25, -HALF_D + 0.35), Color(0.26, 0.25, 0.30), 0.1, 0.6)
	_add_box(Vector3(0.15, 0.12, 0.15), Vector3(-3.8, 0.56, -HALF_D + 0.35), Color(0.60, 0.48, 0.32), 0.0, 0.7)

# 丰档: 细节满盈(书堆/杯盏/织物/窗台小物/烛灯/陶罐)
func _build_living_extras() -> void:
	for i in range(3):
		_add_box(Vector3(0.22, 0.035, 0.16), Vector3(HALF_W - 0.75, 0.80 + i * 0.038, -0.1),
			Color(0.42, 0.34, 0.30) if i % 2 == 0 else Color(0.50, 0.44, 0.36), 0.0, 0.9)
	for i in range(2):
		_add_box(Vector3(0.26, 0.04, 0.20), Vector3(2.1, 0.02 + i * 0.042, 1.35), Color(0.46, 0.38, 0.32), 0.0, 0.9)
	var cup1 := MeshInstance3D.new()
	var cc1 := CylinderMesh.new()
	cc1.top_radius = 0.05
	cc1.bottom_radius = 0.04
	cc1.height = 0.07
	var cm1 := StandardMaterial3D.new()
	cm1.albedo_color = Color(0.35, 0.48, 0.55)
	cc1.material = cm1
	cup1.mesh = cc1
	cup1.position = Vector3(-2.55, 0.29, 1.75)
	add_child(cup1)
	var cup2 := MeshInstance3D.new()
	var cc2 := CylinderMesh.new()
	cc2.top_radius = 0.05
	cc2.bottom_radius = 0.04
	cc2.height = 0.07
	var cm2 := StandardMaterial3D.new()
	cm2.albedo_color = Color(0.58, 0.40, 0.28)
	cc2.material = cm2
	cup2.mesh = cc2
	cup2.position = Vector3(-1.9, 0.29, 1.45)
	add_child(cup2)
	var cloth := MeshInstance3D.new()
	var clb := BoxMesh.new()
	clb.size = Vector3(0.06, 0.8, 0.5)
	var clm := StandardMaterial3D.new()
	clm.albedo_color = Color(0.48, 0.32, 0.28)
	clm.roughness = 1.0
	clb.material = clm
	cloth.mesh = clb
	cloth.position = Vector3(-HALF_W + 0.3, 1.7, -3.2)
	add_child(cloth)
	_add_box(Vector3(0.12, 0.10, 0.10), Vector3(3.2, 0.05, HALF_D + 1.6), Color(0.42, 0.36, 0.28), 0.0, 0.9)
	# 烛灯(金属框+火苗微光——参考图的黑金属蜡烛风灯)
	var lantern := MeshInstance3D.new()
	var lc := CylinderMesh.new()
	lc.top_radius = 0.06
	lc.bottom_radius = 0.075
	lc.height = 0.22
	var lcm := StandardMaterial3D.new()
	lcm.albedo_color = Color(0.15, 0.15, 0.16)
	lcm.metallic = 0.6
	lcm.roughness = 0.5
	lc.material = lcm
	lantern.mesh = lc
	lantern.position = Vector3(-2.4, 0.51, -2.9)
	add_child(lantern)
	var flame := MeshInstance3D.new()
	var fs := SphereMesh.new()
	fs.radius = 0.025
	fs.height = 0.05
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(1.0, 0.75, 0.35)
	fm.emission_enabled = true
	fm.emission = Color(1.0, 0.72, 0.30)
	fm.emission_energy_multiplier = 1.8
	fs.material = fm
	flame.mesh = fs
	flame.position = Vector3(-2.4, 0.58, -2.9)
	add_child(flame)
	# 陶罐(矮柜上)
	var jar := MeshInstance3D.new()
	var jc := CylinderMesh.new()
	jc.top_radius = 0.07
	jc.bottom_radius = 0.05
	jc.height = 0.18
	var jm := StandardMaterial3D.new()
	jm.albedo_color = Color(0.58, 0.33, 0.22)   # 赭陶
	jm.roughness = 0.9
	jc.material = jm
	jar.mesh = jc
	jar.position = Vector3(-3.4, 0.65, -HALF_D + 0.35)
	add_child(jar)

# ═══════════ 玻璃幕墙(南): 黑细框 + 通高玻璃(启发②) ═══════════

func _build_glass_wall() -> void:
	var gz := HALF_D
	# 玻璃(一整面通高, 微蓝透)
	var glass := MeshInstance3D.new()
	var gp := BoxMesh.new()
	gp.size = Vector3(HALF_W * 2.0, WALL_H - 0.1, 0.05)
	var gm := StandardMaterial3D.new()
	gm.albedo_color = Color(0.75, 0.82, 0.88)
	gm.albedo_color.a = 0.10
	gm.metallic = 0.8
	gm.roughness = 0.05
	gm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	gp.material = gm
	glass.mesh = gp
	glass.position = Vector3(0, WALL_H / 2.0, gz)
	add_child(glass)
	# 竖梃(黑细框, 每 1.5m)
	var mull_mat := StandardMaterial3D.new()
	mull_mat.albedo_color = Color(0.12, 0.12, 0.13)   # 玄色系近黑
	mull_mat.metallic = 0.7
	mull_mat.roughness = 0.35
	for x in [-6.0, -4.5, -3.0, -1.5, 0.0, 1.5, 3.0, 4.5, 6.0]:
		var post := MeshInstance3D.new()
		var pm3 := BoxMesh.new()
		pm3.size = Vector3(0.07, WALL_H, 0.07)
		pm3.material = mull_mat
		post.mesh = pm3
		post.position = Vector3(x, WALL_H / 2.0, gz)
		add_child(post)
	# 横档(1.0m / 2.5m / 顶)
	for hy in [1.0, 2.5, WALL_H - 0.05]:
		var rail := MeshInstance3D.new()
		var rb := BoxMesh.new()
		rb.size = Vector3(HALF_W * 2.0, 0.07, 0.07)
		rb.material = mull_mat
		rail.mesh = rb
		rail.position = Vector3(0, hy, gz)
		add_child(rail)

# ═══════════ 户外平台 + 栏杆 + 冷暖大地(启发⑦) ═══════════

func _build_balcony_deck() -> void:
	# 木平台
	_add_box(Vector3(HALF_W * 2.0 + 0.4, 0.18, DECK_D + 0.4), Vector3(0, -0.09, HALF_D + DECK_D / 2.0 - 0.2), Color(0.30, 0.24, 0.18), 0.0, 0.85)
	# 金属栏杆
	var rail_mat := StandardMaterial3D.new()
	rail_mat.albedo_color = Color(0.72, 0.74, 0.80)
	rail_mat.metallic = 0.9
	rail_mat.roughness = 0.18
	var rz := HALF_D + DECK_D
	for x in [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0]:
		var post := MeshInstance3D.new()
		var pc3 := CylinderMesh.new()
		pc3.top_radius = 0.045
		pc3.bottom_radius = 0.045
		pc3.height = 1.05
		pc3.material = rail_mat
		post.mesh = pc3
		post.position = Vector3(x, 0.53, rz)
		add_child(post)
	for hy in [1.04, 0.55]:
		var bar := MeshInstance3D.new()
		var bb2 := BoxMesh.new()
		bb2.size = Vector3(12.8, 0.06, 0.07)
		bb2.material = rail_mat
		bar.mesh = bb2
		bar.position = Vector3(0, hy, rz)
		add_child(bar)
	# 苍茫大地(启发⑦: 偏冷灰蓝——室内暖 vs 窗外冷的对撞底)
	var land := MeshInstance3D.new()
	var lp := PlaneMesh.new()
	lp.size = Vector2(600.0, 600.0)
	var lm := StandardMaterial3D.new()
	lm.albedo_color = Color(0.10, 0.12, 0.15)   # 冷灰蓝调(靛蓝系大地)
	lp.material = lm
	land.mesh = lp
	land.position = Vector3(0, -0.12, rz + 295.0)
	add_child(land)
	# 远村灯火(启发⑦: 远处暖黄灯点——如是的夜市在远方回应)
	var rng := 41
	for i in range(14):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var lx := float(rng % 400) - 200.0
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var lz := rz + 60.0 + float(rng % 200)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ly := 0.5 + float(rng % 30) / 10.0
		var dot := MeshInstance3D.new()
		var ds := SphereMesh.new()
		ds.radius = 0.22
		ds.height = 0.44
		var dm := StandardMaterial3D.new()
		dm.albedo_color = Color(1.0, 0.78, 0.42)
		dm.emission_enabled = true
		dm.emission = Color(1.0, 0.76, 0.40)   # 藤黄系灯点
		dm.emission_energy_multiplier = 1.2
		ds.material = dm
		dot.mesh = ds
		dot.position = Vector3(lx, ly, lz)
		add_child(dot)

# ═══════════ 相机与交互 ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.position = Vector3(0, 1.6, 1.5)
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			if not event.pressed:
				_snap_to_wall()
			return
		return
	if event is InputEventMouseMotion and _dragging:
		_yaw = fmod(_yaw - event.relative.x * 0.25 + 720.0, 360.0)
		_pitch = clampf(_pitch - event.relative.y * 0.15, -20.0, 45.0)   # 上限 45°: 仰视挑高顶与天窗
		if _snap_tween != null:
			_snap_tween.kill()
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")   # 翻书入街

func _snap_to_wall() -> void:
	var target: float = roundf(_yaw / 90.0) * 90.0
	if _snap_tween != null:
		_snap_tween.kill()
	_snap_tween = create_tween()
	_snap_tween.tween_method(func(t: float):
		_yaw = lerpf(_yaw, target, t)
		_apply_cam()
	, 0.0, 1.0, 0.25).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _process(delta: float) -> void:
	if Game.current_scene != "阳台":
		return
	_flow_channels(delta)
	_time_acc += delta
	if _term_mat != null:
		var night_boost: float = 1.0 + 0.5 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
		_term_mat.emission_energy_multiplier = (1.0 + 0.12 * sin(_time_acc * 1.1)) * night_boost
	if _lamp_mat != null:
		_lamp_mat.emission_energy_multiplier = 0.75 + 0.18 * sin(_time_acc * 0.8 + 2.0)
	if _fire_light != null:
		# 炭火: 双正弦呼吸(慢燃+快爆——火焰的自然节律)
		_fire_light.light_energy = 1.0 + 0.28 * sin(_time_acc * 3.3) + 0.14 * sin(_time_acc * 7.1 + 1.0)

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
