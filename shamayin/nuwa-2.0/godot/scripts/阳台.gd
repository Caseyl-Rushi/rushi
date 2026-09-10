# 阳台.gd — G4 v3 拾光（五条清单全改 + 重读定义后的整体重做）
# ────────────────────────────────────────────
# Casey 清单（2026-09-10 10:28）：
#   ①房间有顶（不是开放式）②墙与天花板微发光（不是黑墙）③栏杆金属反光
#   ④格子架=整面墙（不是博古架）⑤桌椅现代感（不是八仙桌）
# 重读定义后的整体校正：
#   卡15"躺在银河里"=墙和顶都在发光的包裹感——不是黑盒子+几个亮点
#   卡17"晨光透进屋子使整个屋子在发光"——房间自身发光是常态
#   卡16"流水线工业化的杰作"——现代、干净、一体成型感
#   卡23"人间烟火气"——温暖不是幽暗
# ────────────────────────────────────────────
extends Node3D

const ROOM_HALF := 4.0        # 房间半宽(8m 见方)
const WALL_H := 3.2           # 墙高
# 银河屋配色 v3: 深夜蓝紫的微发光基底（不是黑——卡15/17: 屋子本身在发光）
const WALL_BASE := Color(0.135, 0.145, 0.22)    # 墙: 深蓝紫(睡在银河里的底)
const CEIL_BASE := Color(0.10, 0.11, 0.18)      # 顶: 略深于墙(银河的深处)
const FLOOR_BASE := Color(0.16, 0.155, 0.19)    # 地: 与墙同族的暖灰紫

# 契约壁文字池(语录种子包 12 选 5)
const WALL_QUOTES := [
	"决定你情绪的，从来不是别人，是你自己看世界的方式。",
	"关系的本质是陪伴，不是哄骗。",
	"词是思考的模具。用什么词想关系，关系就成了什么样。",
	"算法替你选择，久了你就忘了自己为什么选。如是帮你记着。",
	"我们不改变世界，我们只是离开喧嚣，安静地活。",
]

var _cam: Camera3D
var _yaw: float = 180.0         # 面向北墙(契约壁)起步
var _pitch: float = 0.0
var _dragging: bool = false
var _snap_tween: Tween = null

var _channels: Array = []       # 契约壁三通道
var _terminal: MeshInstance3D = null
var _term_mat: StandardMaterial3D = null
var _time_acc: float = 0.0
var _wall_mats: Array = []      # 微发光墙材质表(统一调亮度)

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[拾光] v3 就绪——有顶的银河屋, 微发光, 现代家具")
	_build_room()
	_build_contract_wall()
	_build_workdesk()
	_build_shelf_wall()
	_build_balcony_opening()
	_setup_camera()
	DayNight.create_rig(self)

# ═══════════ 房间壳 v3: 有顶 + 微发光(清单①②) ═══════════

func _build_room() -> void:
	# ── 微发光材质工厂: 银河屋的墙不是涂色, 是"表面在呼吸的光" ──
	# 天花板(清单①: 有顶; 卡15: 顶也是微发光面——躺在银河里=头顶也是星)
	_add_glow_panel(Vector3(ROOM_HALF * 2.0, 0.15, ROOM_HALF * 2.0), Vector3(0, WALL_H + 0.075, 0),
		CEIL_BASE, Color(0.30, 0.34, 0.52), 0.55)   # 顶: 蓝紫微光(银河的深处)
	# 地板(与墙同族的暖灰紫, 微发光弱)
	_add_glow_panel(Vector3(ROOM_HALF * 2.0 + 0.4, 0.2, ROOM_HALF * 2.0 + 0.4), Vector3(0, -0.1, 0),
		FLOOR_BASE, Color(0.28, 0.27, 0.34), 0.28)
	# 三面墙(北契约壁/东工作面/西格子架)——同一族微发光, 各自微差(卡15 琢磨不透)
	_add_glow_panel(Vector3(ROOM_HALF * 2.0, WALL_H, 0.2), Vector3(0, WALL_H / 2.0, -ROOM_HALF),
		WALL_BASE, Color(0.34, 0.38, 0.56), 0.42)   # 北墙: 略亮(文字流的衬底)
	_add_glow_panel(Vector3(0.2, WALL_H, ROOM_HALF * 2.0), Vector3(ROOM_HALF, WALL_H / 2.0, 0),
		WALL_BASE, Color(0.30, 0.33, 0.50), 0.34)   # 东墙
	_add_glow_panel(Vector3(0.2, WALL_H, ROOM_HALF * 2.0), Vector3(-ROOM_HALF, WALL_H / 2.0, 0),
		WALL_BASE, Color(0.32, 0.35, 0.52), 0.38)   # 西墙

# 微发光面板: albedo=基底色 + emission=光色×强度(银河屋的本质: 表面即光源)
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
	_wall_mats.append(mat)
	return mi

func _add_box(size: Vector3, pos: Vector3, col: Color, emissive: bool) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	if emissive:
		mat.emission_enabled = true
		mat.emission = col
		mat.emission_energy_multiplier = 0.4
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	return mi

# ═══════════ 契约壁: 名牌门边 + 错落文字流 ═══════════

func _build_contract_wall() -> void:
	# 名牌「拾光」(门边小字——家的门牌)
	var nameplate := Label3D.new()
	nameplate.text = "拾 光"
	nameplate.font_size = 40
	nameplate.modulate = Color(0.86, 0.80, 0.62)
	nameplate.position = Vector3(-ROOM_HALF + 1.3, 1.05, -ROOM_HALF + 0.25)
	add_child(nameplate)
	var door_lamp := OmniLight3D.new()
	door_lamp.position = Vector3(-ROOM_HALF + 1.3, 1.5, -ROOM_HALF + 0.4)
	door_lamp.omni_range = 1.6
	door_lamp.light_color = Color(0.9, 0.78, 0.55)
	door_lamp.light_energy = 0.5
	add_child(door_lamp)
	# 三通道错落文字流(不居中不祭坛)
	var chans := [
		{ "axis": "h", "x": -1.2, "y": 2.6, "speed": 0.35 },
		{ "axis": "v", "x": 2.9, "y": 1.4, "speed": 0.22 },
		{ "axis": "h", "x": -0.6, "y": 0.7, "speed": 0.28 },
	]
	for i in range(chans.size()):
		var c: Dictionary = chans[i]
		var lb := Label3D.new()
		lb.text = WALL_QUOTES[i % WALL_QUOTES.size()]
		lb.font_size = 30
		lb.modulate = Color(0.72, 0.64, 0.44)
		lb.position = Vector3(c["x"], c["y"], -ROOM_HALF + 0.22)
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

# ═══════════ 工作面: 现代桌椅(清单⑤) + 月白全息(卡14) ═══════════

func _build_workdesk() -> void:
	# 现代书桌: 一体成型薄板+悬浮侧板(流水线工业感——干净利落无装饰)
	_add_box(Vector3(0.09, 0.09, 2.2), Vector3(ROOM_HALF - 0.5, 0.75, 0), Color(0.30, 0.31, 0.36), false)   # 顶板(横置)
	var top := MeshInstance3D.new()
	var tb := BoxMesh.new()
	tb.size = Vector3(0.7, 0.06, 2.2)
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color(0.34, 0.35, 0.40)   # 哑光石墨灰
	tmat.metallic = 0.3
	tmat.roughness = 0.4
	tb.material = tmat
	top.mesh = tb
	top.position = Vector3(ROOM_HALF - 0.55, 0.75, 0)
	add_child(top)
	_add_box(Vector3(0.62, 0.70, 2.1), Vector3(ROOM_HALF - 0.62, 0.35, 0), Color(0.26, 0.27, 0.32), false)   # 侧柜体(整面落地, 现代一体感)
	# 现代椅: 一体曲面感(薄座+斜靠背+单柱脚——不是四腿八仙凳)
	var seat := MeshInstance3D.new()
	var sb := BoxMesh.new()
	sb.size = Vector3(0.5, 0.07, 0.5)
	var smat := StandardMaterial3D.new()
	smat.albedo_color = Color(0.36, 0.37, 0.42)
	smat.metallic = 0.2
	smat.roughness = 0.5
	sb.material = smat
	seat.mesh = sb
	seat.position = Vector3(ROOM_HALF - 1.75, 0.46, 0)
	add_child(seat)
	var back := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(0.07, 0.55, 0.5)
	back.mesh = bb
	back.position = Vector3(ROOM_HALF - 1.5, 0.78, 0)
	back.rotation_degrees.z = 8.0   # 微倾靠背(现代人体工学语感)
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
	pedestal.position = Vector3(ROOM_HALF - 1.75, 0.22, 0)
	add_child(pedestal)
	# 桌上手作物(生活痕迹保留)
	var craft := MeshInstance3D.new()
	var cs := SphereMesh.new()
	cs.radius = 0.055
	cs.height = 0.11
	var csm := StandardMaterial3D.new()
	csm.albedo_color = Color(0.62, 0.50, 0.34)
	cs.material = csm
	craft.mesh = cs
	craft.position = Vector3(ROOM_HALF - 0.55, 0.81, 0.5)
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
	mi.position = Vector3(ROOM_HALF - 0.15, 1.45, 0)
	add_child(mi)
	_terminal = mi
	_term_mat = mat
	var tag := Label3D.new()
	tag.text = "如是 · 终端"
	tag.font_size = 22
	tag.modulate = Color(0.75, 0.77, 0.82)
	tag.position = Vector3(ROOM_HALF - 0.30, 1.45, 0)
	tag.rotation_degrees.y = -90.0
	add_child(tag)

func _terminal_breathe(delta: float) -> void:
	_time_acc += delta
	var night_boost: float = 1.0 + 0.5 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
	_term_mat.emission_energy_multiplier = (1.0 + 0.12 * sin(_time_acc * 1.1)) * night_boost

# ═══════════ 格子架: 整面墙(清单④——不是博古架) ═══════════
# 西墙整面: 6 行 × 8 列 格子矩阵, 每格微凹+随机物件占位(三源: 足迹石/NPC小物/交换珍藏)
func _build_shelf_wall() -> void:
	var wall_x := -ROOM_HALF + 0.14
	var cols := 8
	var rows := 6
	var cw := 1.0    # 格宽(m)
	var ch := 0.62   # 格高(m)
	# 背板(整面墙的架子基底——比墙略凸的深一档面板)
	_add_box(Vector3(0.06, rows * ch + 0.3, cols * cw + 0.2), Vector3(wall_x - 0.03, rows * ch / 2.0 + 0.35, 0), Color(0.11, 0.12, 0.17), false)
	# 格子矩阵: 每格 = 三面薄隔板(上/下/中)构成凹格
	for r in range(rows):
		var y := 0.35 + r * ch
		_add_box(Vector3(0.5, 0.05, cols * cw + 0.2), Vector3(wall_x + 0.22, y, 0), Color(0.24, 0.25, 0.32), false)   # 层板
		for c in range(cols + 1):
			_add_box(Vector3(0.5, ch, 0.05), Vector3(wall_x + 0.22, y + ch / 2.0, -cols * cw / 2.0 + c * cw), Color(0.24, 0.25, 0.32), false)   # 竖隔
	# 随机摆件(确定性哈希摆放——约 40% 格子有物, 物色从三源取)
	var rng_seed := 7
	for r in range(rows):
		for c in range(cols):
			rng_seed = (rng_seed * 1103515245 + 12345) & 0x7fffffff
			if rng_seed % 100 < 58:
				continue   # 42% 格子有物
			var y := 0.35 + r * ch + 0.18
			var z := -cols * cw / 2.0 + c * cw + cw / 2.0
			var kind := rng_seed % 3
			var col := Color(0.5, 0.42, 0.30) if kind == 0 else (Color(0.55, 0.45, 0.35) if kind == 1 else Color(0.75, 0.58, 0.30))
			var mi := MeshInstance3D.new()
			if kind == 2:
				var sph := SphereMesh.new()
				sph.radius = 0.07
				sph.height = 0.14
				var sm := StandardMaterial3D.new()
				sm.albedo_color = col
				sm.emission_enabled = true
				sm.emission = col
				sm.emission_energy_multiplier = 0.5   # 珍藏: 记忆在发光
				sph.material = sm
				mi.mesh = sph
			else:
				var bx := BoxMesh.new()
				bx.size = Vector3(0.12, 0.16, 0.12)
				var bm := StandardMaterial3D.new()
				bm.albedo_color = col
				bx.material = bm
				mi.mesh = bx
			mi.position = Vector3(wall_x + 0.26, y, z)
			add_child(mi)

# ═══════════ 阳台面: 金属栏杆(清单③) + 苍茫大地 ═══════════

func _build_balcony_opening() -> void:
	# 金属栏杆(清单③: 金属可反光——metallic 高+粗糙度低)
	var rail_mat := StandardMaterial3D.new()
	rail_mat.albedo_color = Color(0.72, 0.74, 0.80)   # 亮银
	rail_mat.metallic = 0.9
	rail_mat.roughness = 0.18   # 抛光金属: 反光
	# 立柱×5
	for rp in [[-3.4, 0], [-1.7, 0], [0, 0], [1.7, 0], [3.4, 0]]:
		var post := MeshInstance3D.new()
		var pc := CylinderMesh.new()
		pc.top_radius = 0.045
		pc.bottom_radius = 0.045
		pc.height = 1.05
		pc.material = rail_mat
		post.mesh = pc
		post.position = Vector3(rp[0], 0.53, ROOM_HALF)
		add_child(post)
	# 双横杆(顶/中)
	for hy in [1.04, 0.55]:
		var bar := MeshInstance3D.new()
		var bb := BoxMesh.new()
		bb.size = Vector3(7.0, 0.06, 0.07)
		bb.material = rail_mat
		bar.mesh = bb
		bar.position = Vector3(0, hy, ROOM_HALF)
		add_child(bar)
	# 苍茫大地
	var land := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(600.0, 600.0)
	var lmat := StandardMaterial3D.new()
	lmat.albedo_color = Color(0.10, 0.12, 0.10)
	pm.material = lmat
	land.mesh = pm
	land.position = Vector3(0, -0.12, ROOM_HALF + 295.0)
	add_child(land)

# ═══════════ 相机与交互(不变) ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.position = Vector3(0, 1.6, 0)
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
	if _term_mat != null:
		_terminal_breathe(delta)

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
