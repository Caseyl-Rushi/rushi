# 阳台.gd — G4 v4 拾光·大开间+半开放（A+B 定案 2026-09-11 13:24）
# ────────────────────────────────────────────
# Casey 定案: "大开间+半开放是最佳选择, 尤其是留了一个敞口,
#            那种云卷云舒大开大合的感觉, 很好"
# 结构: 12×9m 大开间(不隔断, 功能区分区) + 南面整面敞开(侧柱+顶梁框景)
#       + 户外平台(木质感)伸向苍茫大地, 金属栏杆收边
# 内容分区: 契约壁(北)/工作区(东)/格子架(西/整面)/茶席/阅读角(呼吸落地灯)/
#           睡眠角(西北)/植物(东南)/矮柜/中央大地毯
# 保留: 微发光壳(卡15/17)/名牌门边/三通道文字流/月白呼吸终端/翻书入街
# ────────────────────────────────────────────
extends Node3D

const HALF_W := 6.0     # 东西宽 12m(大开间)
const HALF_D := 4.5     # 南北深 9m
const WALL_H := 3.8     # 层高(LOFT 感)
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
var _time_acc: float = 0.0

# ── 视觉密度系统(2026-09-14 Casey 批准) ──
# 0=素(只剩结构+光+契约壁+终端) / 1=居(生活物件, 默认) / 2=丰(细节满盈)
# 风格不分叉: 三档共用同一套九色/光/空间——密度只动物件数量
@export var density: int = 1

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[拾光] v4 大开间+半开放 就绪——南向敞口, 云卷云舒")
	_build_room()
	_build_contract_wall()
	_build_workzone()
	_build_shelf_wall()
	_build_living_zones()
	_build_balcony_deck()
	_setup_camera()
	DayNight.create_rig(self)

# ═══════════ 房间壳: 微发光 + 南面整面敞开 ═══════════

func _build_room() -> void:
	# 天花板(有顶——清单①)
	_add_glow_panel(Vector3(HALF_W * 2.0 + 0.4, 0.15, HALF_D * 2.0 + 0.4), Vector3(0, WALL_H + 0.075, 0),
		CEIL_BASE, Color(0.30, 0.34, 0.52), 0.55)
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
	# 南面: 敞口! 两侧窄柱 + 顶梁框景(大开大合需要框才知道是开)
	_add_glow_panel(Vector3(0.35, WALL_H, 0.25), Vector3(-HALF_W + 0.175, WALL_H / 2.0, HALF_D),
		WALL_BASE, Color(0.32, 0.35, 0.52), 0.38)
	_add_glow_panel(Vector3(0.35, WALL_H, 0.25), Vector3(HALF_W - 0.175, WALL_H / 2.0, HALF_D),
		WALL_BASE, Color(0.32, 0.35, 0.52), 0.38)
	_add_glow_panel(Vector3(HALF_W * 2.0 + 0.4, 0.5, 0.3), Vector3(0, WALL_H - 0.25, HALF_D),
		WALL_BASE, Color(0.33, 0.36, 0.53), 0.40)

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
		{ "axis": "h", "x": -2.5, "y": 2.9, "speed": 0.35 },
		{ "axis": "v", "x": 4.4, "y": 1.4, "speed": 0.22 },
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
	var zw := -0.8   # 工作区中轴(z)
	# 桌(现代一体: 石墨灰顶板 + 落地侧柜)
	var top := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(0.7, 0.06, 2.4)
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color(0.34, 0.35, 0.40)   # 哑光石墨灰
	tmat.metallic = 0.3
	tmat.roughness = 0.4
	tb.material = tmat
	top.mesh = tb
	top.position = Vector3(HALF_W - 0.55, 0.75, zw)
	add_child(top)
	_add_box(Vector3(0.62, 0.70, 2.3), Vector3(HALF_W - 0.62, 0.35, zw), Color(0.26, 0.27, 0.32), 0.1, 0.6)
	# 现代椅(单柱脚 + 微倾靠背)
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
	back.rotation_degrees.z = 8.0   # 微倾靠背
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
	# 桌上手作物(生活痕迹)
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
	# 全息面板: 月白(卡14)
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

# ═══════════ 格子架(西): 整面墙 6×12 ═══════════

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
	# 摆件(确定性哈希; 密度分档: 素=空架 / 居=42%格有物 / 丰=70%)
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

# ═══════════ 生活分区(密度分档: 素/居/丰) ═══════════

func _build_living_zones() -> void:
	# 密度系统(2026-09-14): 居档=生活物件, 丰档=细节满盈, 素档=全收
	if density >= 1:
		_build_living_core()
	if density >= 2:
		_build_living_extras()

# 居档: 生活物件(茶席/阅读角/睡眠角/植物/矮柜/毯)
func _build_living_core() -> void:
	# 中央大地毯(家的地面)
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
	# 茶席(中西区: 矮桌+两坐垫+一壶)
	_add_box(Vector3(0.9, 0.3, 0.55), Vector3(-2.2, 0.15, 1.6), Color(0.30, 0.24, 0.18), 0.0, 0.7)
	_add_box(Vector3(0.5, 0.12, 0.5), Vector3(-2.9, 0.06, 1.6), Color(0.38, 0.28, 0.20), 0.0, 0.9)
	_add_box(Vector3(0.5, 0.12, 0.5), Vector3(-1.5, 0.06, 1.6), Color(0.38, 0.28, 0.20), 0.0, 0.9)
	var pot := MeshInstance3D.new()
	var ps := SphereMesh.new()
	ps.radius = 0.075
	ps.height = 0.15
	var pm2 := StandardMaterial3D.new()
	pm2.albedo_color = Color(0.55, 0.40, 0.28)
	ps.material = pm2
	pot.mesh = ps
	pot.position = Vector3(-2.2, 0.37, 1.5)
	add_child(pot)
	# 阅读角(东南区: 呼吸落地灯 + 矮凳)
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
	_add_box(Vector3(0.4, 0.3, 0.4), Vector3(2.5, 0.15, 0.7), Color(0.32, 0.26, 0.20), 0.0, 0.8)
	# 睡眠角(西北: 低榻+枕+边几)
	_add_box(Vector3(2.0, 0.25, 1.5), Vector3(-3.6, 0.125, -2.6), Color(0.28, 0.23, 0.19), 0.0, 0.8)
	_add_box(Vector3(1.9, 0.12, 1.4), Vector3(-3.6, 0.31, -2.6), Color(0.42, 0.36, 0.30), 0.0, 0.9)
	_add_box(Vector3(0.5, 0.10, 0.35), Vector3(-3.0, 0.42, -2.6), Color(0.50, 0.44, 0.36), 0.0, 0.9)
	_add_box(Vector3(0.4, 0.45, 0.4), Vector3(-2.4, 0.225, -2.9), Color(0.30, 0.25, 0.20), 0.0, 0.7)
	# 植物两株(东南角, 近敞口——向光而生)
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
	# 矮柜(北墙西段: 生活杂物收容)
	_add_box(Vector3(1.8, 0.5, 0.45), Vector3(-3.8, 0.25, -HALF_D + 0.35), Color(0.26, 0.25, 0.30), 0.1, 0.6)
	_add_box(Vector3(0.15, 0.12, 0.15), Vector3(-3.8, 0.56, -HALF_D + 0.35), Color(0.60, 0.48, 0.32), 0.0, 0.7)

# 丰档: 细节满盈(书堆/杯盏/织物/窗台小物)
func _build_living_extras() -> void:
	# 书堆(桌角: 三本叠放, 微歪=有手的痕迹)
	for i in range(3):
		_add_box(Vector3(0.22, 0.035, 0.16), Vector3(HALF_W - 0.75, 0.80 + i * 0.038, -0.1),
			Color(0.42, 0.34, 0.30) if i % 2 == 0 else Color(0.50, 0.44, 0.36), 0.0, 0.9)
	# 地上书堆(阅读角旁: 随手摞的)
	for i in range(2):
		_add_box(Vector3(0.26, 0.04, 0.20), Vector3(2.1, 0.02 + i * 0.042, 1.35), Color(0.46, 0.38, 0.32), 0.0, 0.9)
	# 杯盏两只(茶席上: 一只有水的蓝, 一只空的赭)
	var cup1 := MeshInstance3D.new()
	var cc1 := CylinderMesh.new()
	cc1.top_radius = 0.05
	cc1.bottom_radius = 0.04
	cc1.height = 0.07
	var cm1 := StandardMaterial3D.new()
	cm1.albedo_color = Color(0.35, 0.48, 0.55)   # 天青系
	cc1.material = cm1
	cup1.mesh = cc1
	cup1.position = Vector3(-2.5, 0.335, 1.75)
	add_child(cup1)
	var cup2 := MeshInstance3D.new()
	var cc2 := CylinderMesh.new()
	cc2.top_radius = 0.05
	cc2.bottom_radius = 0.04
	cc2.height = 0.07
	var cm2 := StandardMaterial3D.new()
	cm2.albedo_color = Color(0.58, 0.40, 0.28)   # 赭石系
	cc2.material = cm2
	cup2.mesh = cc2
	cup2.position = Vector3(-1.9, 0.335, 1.45)
	add_child(cup2)
	# 织物挂饰(西墙北段: 一块搭着的布——生活的软)
	var cloth := MeshInstance3D.new()
	var clb := BoxMesh.new()
	clb.size = Vector3(0.06, 0.8, 0.5)
	var clm := StandardMaterial3D.new()
	clm.albedo_color = Color(0.48, 0.32, 0.28)   # 赭红系织物
	clm.roughness = 1.0
	clb.material = clm
	cloth.mesh = clb
	cloth.position = Vector3(-HALF_W + 0.3, 1.7, -3.2)
	add_child(cloth)
	# 窗台小物(平台栏杆边: 一颗拾来的石头)
	_add_box(Vector3(0.12, 0.10, 0.10), Vector3(3.2, 0.05, HALF_D + 1.6), Color(0.42, 0.36, 0.28), 0.0, 0.9)

# ═══════════ 户外平台 + 金属栏杆 + 苍茫大地 ═══════════

func _build_balcony_deck() -> void:
	# 木平台(户外材质——壳外的东西用真实材质, 不微发光)
	_add_box(Vector3(HALF_W * 2.0 + 0.4, 0.18, DECK_D + 0.4), Vector3(0, -0.09, HALF_D + DECK_D / 2.0 - 0.2), Color(0.30, 0.24, 0.18), 0.0, 0.85)
	# 金属栏杆(反光)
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
	# 苍茫大地
	var land := MeshInstance3D.new()
	var lp := PlaneMesh.new()
	lp.size = Vector2(600.0, 600.0)
	var lm := StandardMaterial3D.new()
	lm.albedo_color = Color(0.10, 0.12, 0.10)
	lp.material = lm
	land.mesh = lp
	land.position = Vector3(0, -0.12, rz + 295.0)
	add_child(land)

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
		_pitch = clampf(_pitch - event.relative.y * 0.15, -20.0, 30.0)
		if _snap_tween != null:
			_snap_tween.kill()
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")   # 翻书入街(卡06; 翻书动效=G4+ 精修)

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
		# 呼吸落地灯(卡21 家具版: 慢吐纳, 相位与终端错开)
		_lamp_mat.emission_energy_multiplier = 0.75 + 0.18 * sin(_time_acc * 0.8 + 2.0)

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
