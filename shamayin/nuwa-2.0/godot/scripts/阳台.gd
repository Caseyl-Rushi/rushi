# 阳台.gd — G4 v10 观沧海·三层嵌套（2026-09-16 11:30 Casey 三感受定案）
# ────────────────────────────────────────────
# 三感受 → 三组几何(Casey 原话直译):
#   ①山从海里长出来: 山底 y0=-18(水下18m), 海面 y≈-0.2, 前坡陡(拔起)
#   ②房嵌到山中去: 山包住房北东西三面(主山+山背+山臂), 只留南面朝海,
#     北墙消失进山里——房是从山里凿出的开口
#   ③坐上观海: 平台下沉式(比二层低0.4m), 坐姿视线刚好过栏上沿
# 工程纪律(参考代码六件全收): 材质工厂/节点分组/@export/全命名/具名回调/锥形岛
# 旋转纪律(学费15): PlaneMesh 默认水平——零旋转
# 相机纪律(学费14): Godot 相机默认朝-z; 朝南=180
# 盖房期: density 0=纯房子, 室内内容全挂档
# ═══════════════════════════════════════════
extends Node3D

# ── 房屋几何 ──
const HALF_W := 7.0        # 房宽半幅(14m)
const HALF_D := 5.0        # 房深半幅(10m)
const BASE_H := 2.2        # 基座高
const F1_H := 3.2          # 一层高
const F2_H := 3.0          # 二层高
const PLAT_D := 3.4        # 挑空平台深(向海)
const SUNKEN := 0.4        # 平台下沉量(坐姿视野)

# ── 环境几何(感受一) ──
const SEA_Y := -0.2        # 海平面(贴近水面线)
const SEA_LINE := 12.0     # 海岸线 z(山脚咬合处南侧)
const MTN_BOTTOM := -18.0  # 山底(水下 18m——山从海里长出来)
const MTN_TOP := 34.0      # 山顶
const MTN_R := 62.0        # 山底半径

# ── 颜色 ──
const C_CONCRETE := Color(0.42, 0.40, 0.37)   # 混凝土(赭石系)
const C_GLOW := Color(0.30, 0.34, 0.52)       # 微发光(紫棠系)
const C_GLASS := Color(0.75, 0.82, 0.88)      # 玻璃(天青系)
const C_MOUNTAIN := Color(0.20, 0.19, 0.18)   # 山(玄色系占位)
const C_SEA := Color(0.09, 0.16, 0.22)        # 海(靛蓝)

# ── 可调参数(编辑器可拖) ──
@export var density: int = 0            # 0=纯房子 1=装修 2=居 3=丰
@export var ridge_rise: float = 0.42    # 脊线坡度(tan≈0.42→约23°<30°)
@export var island_count: int = 3       # 岛影数量

# ── 材质(工厂预建) ──
var MAT_CONCRETE: StandardMaterial3D
var MAT_FLOOR_GLOW: StandardMaterial3D
var MAT_GLASS_MED: StandardMaterial3D
var MAT_GLASS_RAIL: StandardMaterial3D
var MAT_GLASS_CANOPY: StandardMaterial3D
var MAT_METAL_DARK: StandardMaterial3D
var MAT_STAIR_WOOD: StandardMaterial3D
var MAT_MTAIN: StandardMaterial3D
var MAT_SEA: StandardMaterial3D
var MAT_ISLAND: StandardMaterial3D

# ── 节点组 ──
var _structure: Node3D
var _furniture: Node3D
var _effects: Node3D
var _environment: Node3D

# ── 相机 ──
var _cam: Camera3D
var _cam_pos := Vector3(0, 8.0, 11.0)   # v10.1: 坐在平台上(居住者视角——不是海上回望)
var _yaw: float = 180.0                 # v10.1: 朝南(+z 海)——本工程约定 rotation.y=180(学费14)
var _pitch: float = -6.0   # 微俯——坐姿看海面
var _dragging: bool = false
var _snap_tween: Tween = null

# ── 运行时 ──
var _time_acc: float = 0.0
var _gem_mat: StandardMaterial3D = null
var _beam_mesh: MeshInstance3D = null
var _rainbow_mat: StandardMaterial3D = null

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[观沧海·v10] 三层嵌套: 山生海·房嵌山·坐观海")
	_setup_materials()
	_setup_groups()
	_build_floor_ground()
	_build_sea()
	_build_mountain()
	_build_base()
	_build_floor1()
	_build_stair()
	_build_floor2()
	_build_platform()
	_build_roof_ridge()
	_setup_camera()
	DayNight.create_rig(self)

# ═══════════ 材质工厂 ═══════════

func _setup_materials() -> void:
	MAT_CONCRETE = _mk_mat(C_CONCRETE, 0.9)
	MAT_FLOOR_GLOW = _mk_glow(Color(0.14, 0.15, 0.20), C_GLOW, 0.20)
	MAT_GLASS_MED = _mk_glass(0.22)
	MAT_GLASS_RAIL = _mk_glass(0.15)
	MAT_GLASS_CANOPY = _mk_glass(0.15, true)
	MAT_METAL_DARK = _mk_metal(Color(0.12, 0.12, 0.13), 0.35)
	MAT_STAIR_WOOD = _mk_mat(Color(0.35, 0.33, 0.30), 0.7)
	MAT_MTAIN = _mk_mat(C_MOUNTAIN, 0.95, true)
	MAT_SEA = _mk_glow(C_SEA, Color(0.05, 0.10, 0.14), 0.45)
	MAT_ISLAND = _mk_unshaded(Color(0.10, 0.11, 0.13))

func _mk_mat(col: Color, rough: float, cull: bool = false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if cull:
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _mk_glass(alpha: float, cull: bool = false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = C_GLASS
	m.albedo_color.a = alpha
	m.metallic = 0.8
	m.roughness = 0.05
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if cull:
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _mk_metal(col: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.metallic = 0.7
	m.roughness = rough
	return m

func _mk_glow(albedo: Color, emis: Color, e: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = albedo
	m.emission_enabled = true
	m.emission = emis
	m.emission_energy_multiplier = e
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return m

func _mk_unshaded(col: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return m

func _setup_groups() -> void:
	_structure = Node3D.new(); _structure.name = "Structure"; add_child(_structure)
	_furniture = Node3D.new(); _furniture.name = "Furniture"; add_child(_furniture)
	_effects = Node3D.new(); _effects.name = "Effects"; add_child(_effects)
	_environment = Node3D.new(); _environment.name = "Environment"; add_child(_environment)

func _add(parent: Node3D, nname: String, mesh: Mesh, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = nname
	mesh.material = mat
	mi.mesh = mesh
	mi.position = pos
	parent.add_child(mi)
	return mi

func _box(size: Vector3) -> BoxMesh:
	var b := BoxMesh.new()
	b.size = size
	return b

# ═══════════ ① 环境: 底(海床) + 海平面(感受一) ═══════════

func _build_floor_ground() -> void:
	# 底: 海床+干地一体(大部分在水下, 只在山脚区露出水面)
	var f := _add(_environment, "大地海床", _box(Vector3(500.0, 2.0, 500.0)), Vector3(0, MTN_BOTTOM, 0), _mk_mat(Color(0.22, 0.20, 0.18), 0.98))
	f.position = Vector3(0, MTN_BOTTOM + 0.5, 0)
	# 干地露台(山脚南侧的干地面——房子所在, 略高于海面)
	_add(_environment, "干地露台", _box(Vector3(120.0, 1.2, 60.0)), Vector3(0, SEA_Y - 0.3, -18.0), _mk_mat(Color(0.30, 0.28, 0.25), 0.95))

func _build_sea() -> void:
	# 海平面: 薄水覆盖底上(感受一: 山从水里长出来——水面贴着山脚)
	var sea := MeshInstance3D.new()
	sea.name = "海"
	var pm := PlaneMesh.new()
	pm.size = Vector2(600.0, 400.0)
	pm.material = MAT_SEA
	sea.mesh = pm
	sea.position = Vector3(0, SEA_Y, 80.0)   # 海面中心偏南(山脚以北是干地)
	_environment.add_child(sea)
	# 岛影(远、静、神秘——时间海的入口; CylinderMesh 锥形)
	var rng := 53
	for i: int in range(island_count):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ix := float(rng % 500) - 250.0
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iz := 150.0 + float(rng % 180)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iw := 30.0 + float(rng % 40)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ih := 6.0 + float(rng % 8)
		var ic := CylinderMesh.new()
		ic.top_radius = 0.0
		ic.bottom_radius = iw / 2.0
		ic.height = ih
		_add(_environment, "岛影%d" % i, ic, Vector3(ix, SEA_Y - 1.0 + ih / 2.0, iz), MAT_ISLAND)

# ═══════════ ② 山(感受一+二: 从海里长出来, 包住房) ═══════════

func _build_mountain() -> void:
	# 主山: 三层圆台, 底延伸到水下(从海里长出来)
	var mtn := Node3D.new()
	mtn.name = "山"
	_structure.add_child(mtn)
	var layers := [
		{ "r": MTN_R, "tr": MTN_R * 0.80, "h": 16.0, "y": MTN_BOTTOM + 8.0 },        # 底层(大半在水下)
		{ "r": MTN_R * 0.66, "tr": MTN_R * 0.52, "h": 16.0, "y": MTN_BOTTOM + 16.0 + 8.0 },
		{ "r": MTN_R * 0.40, "tr": 0.0, "h": 14.0, "y": MTN_BOTTOM + 32.0 + 7.0 },   # 顶层(尖)
	]
	for i: int in range(layers.size()):
		var L: Dictionary = layers[i]
		var cm := CylinderMesh.new()
		cm.top_radius = float(L["tr"])
		cm.bottom_radius = float(L["r"])
		cm.height = float(L["h"])
		_add(mtn, "山层%d" % i, cm, Vector3(0, float(L["y"]), -46.0), MAT_MTAIN)
	# 山背(感受二: 包住北——房北墙身后隆起的体块, 北墙嵌进它)
	_add(mtn, "山背", _box(Vector3(56.0, 26.0, 14.0)), Vector3(0, 8.0, -HALF_D - 7.0), MAT_MTAIN)
	# 山臂×2(感受二: 包住东西——从山体探出, 环抱房子两侧)
	for side: float in [-1.0, 1.0]:
		var arm := _add(mtn, "山臂%s" % ("西" if side < 0 else "东"), _box(Vector3(10.0, 15.0, 30.0)), Vector3(side * (HALF_W + 5.0), 4.5, -8.0), MAT_MTAIN)
		arm.rotation_degrees.y = side * -12.0   # 微抱向

# ═══════════ ③ 房(基座·一层·楼梯·二层·下沉平台·旗杆脊) ═══════════

func _build_base() -> void:
	# 基座(平的厚重——拖着房子; 落在干地露台上)
	_add(_structure, "基座", _box(Vector3(HALF_W * 2.0 + 5.0, BASE_H, HALF_D * 2.0 + 6.0)), Vector3(0, SEA_Y - 0.3 + 1.2 + BASE_H / 2.0, 0), MAT_CONCRETE)
	# 基座前缘月白描边(夜里从海上看——台是亮的)
	_add(_structure, "基座描边", _box(Vector3(HALF_W * 2.0 + 5.0, 0.06, 0.1)), Vector3(0, SEA_Y - 0.3 + 1.2 + BASE_H - 0.03, HALF_D + 3.0), _mk_glow(Color(0.70, 0.75, 0.86), Color(0.60, 0.66, 0.80), 0.5))

func _build_floor1() -> void:
	var f1y := SEA_Y - 0.3 + 1.2 + BASE_H   # 一层地坪
	# 北墙省略——嵌进山背(感受二: 北墙消失在山里)
	# 东西山墙(混凝土——外侧贴山臂)
	_add(_structure, "一层西墙", _box(Vector3(0.3, F1_H, HALF_D * 2.0)), Vector3(-HALF_W, f1y + F1_H / 2.0, 0), MAT_CONCRETE)
	_add(_structure, "一层东墙", _box(Vector3(0.3, F1_H, HALF_D * 2.0)), Vector3(HALF_W, f1y + F1_H / 2.0, 0), MAT_CONCRETE)
	# 南面玻璃幕墙(面海)
	var g := _add(_structure, "一层幕墙", _box(Vector3(HALF_W * 2.0, F1_H, 0.05)), Vector3(0, f1y + F1_H / 2.0, HALF_D), MAT_GLASS_MED)
	g.name = "一层幕墙"
	# 竖梃
	for x: float in [-7.0, -4.66, -2.33, 0.0, 2.33, 4.66, 7.0]:
		_add(_structure, "一层梃_%d" % int(x * 100), _box(Vector3(0.07, F1_H, 0.07)), Vector3(x, f1y + F1_H / 2.0, HALF_D), MAT_METAL_DARK)
	# 一层地板(微发光——工作层地面, 内容挂档)
	_add(_structure, "一层地板", _box(Vector3(HALF_W * 2.0 - 0.6, 0.06, HALF_D * 2.0 - 0.6)), Vector3(0, f1y + 0.03, 0), MAT_FLOOR_GLOW)

func _build_stair() -> void:
	var f1y := SEA_Y - 0.3 + 1.2 + BASE_H
	var steps := 12
	for i: int in range(steps):
		var t := float(i) / float(steps)
		_add(_furniture, "梯%d" % i, _box(Vector3(1.1, 0.06, 0.28)), Vector3(-HALF_W + 1.2, f1y + 0.06 + t * (F1_H + 0.25), -2.8 + i * 0.42), MAT_STAIR_WOOD)

func _build_floor2() -> void:
	var f2y := SEA_Y - 0.3 + 1.2 + BASE_H + F1_H   # 二层地坪
	# 北墙(半高混凝土——上半留空看山)
	_add(_structure, "二层北墙", _box(Vector3(HALF_W * 2.0, F2_H * 0.45, 0.25)), Vector3(0, f2y + F2_H * 0.225, -HALF_D), MAT_CONCRETE)
	# 东西山墙(上半段)
	_add(_structure, "二层西墙", _box(Vector3(0.25, F2_H * 0.6, HALF_D * 2.0)), Vector3(-HALF_W, f2y + F2_H * 0.3, 0), MAT_CONCRETE)
	_add(_structure, "二层东墙", _box(Vector3(0.25, F2_H * 0.6, HALF_D * 2.0)), Vector3(HALF_W, f2y + F2_H * 0.3, 0), MAT_CONCRETE)
	# 南面玻璃(发呆层取景框)
	_add(_structure, "二层南玻", _box(Vector3(HALF_W * 2.0, F2_H * 0.7, 0.05)), Vector3(0, f2y + F2_H * 0.42, HALF_D), MAT_GLASS_MED)
	# 二层地板(南侧退进给平台)
	_add(_structure, "二层地板", _box(Vector3(HALF_W * 2.0, 0.25, HALF_D * 2.0 - 1.2)), Vector3(0, f2y - 0.125, -0.6), MAT_CONCRETE)
	_add(_structure, "二层地面光", _box(Vector3(HALF_W * 2.0 - 0.6, 0.06, HALF_D * 2.0 - 1.8)), Vector3(0, f2y + 0.03, -0.6), MAT_FLOOR_GLOW)

func _build_platform() -> void:
	var f2y := SEA_Y - 0.3 + 1.2 + BASE_H + F1_H
	# 下沉式平台(感受三: 比二层低 0.4, 坐进去视线刚过栏上沿)
	var py := f2y - SUNKEN
	_add(_structure, "平台板", _box(Vector3(HALF_W * 2.0, 0.22, PLAT_D)), Vector3(0, py - 0.11, HALF_D - 1.2 + PLAT_D / 2.0 + 0.6), MAT_CONCRETE)
	# 玻璃栏板(坐姿视线: 坐高1.2 → 眼 y=py+1.05 ≈ 栏顶——刚好越过看海)
	_add(_structure, "平台栏板", _box(Vector3(HALF_W * 2.0, 1.05, 0.04)), Vector3(0, py + 0.52, HALF_D + PLAT_D - 0.6), MAT_GLASS_RAIL)
	_add(_structure, "栏顶条", _box(Vector3(HALF_W * 2.0, 0.04, 0.08)), Vector3(0, py + 1.06, HALF_D + PLAT_D - 0.6), MAT_METAL_DARK)
	# 平台底面月白(夜灯)
	_add(_structure, "平台底光", _box(Vector3(HALF_W * 2.0 - 0.4, 0.04, PLAT_D - 0.4)), Vector3(0, py - 0.26, HALF_D - 0.9 + PLAT_D / 2.0), _mk_glow(Color(0.70, 0.75, 0.86), Color(0.55, 0.62, 0.78), 0.4))

func _build_roof_ridge() -> void:
	var f2y := SEA_Y - 0.3 + 1.2 + BASE_H + F1_H
	var ridge_z0 := -HALF_D - 6.0   # 起点(藏进山背)
	var ridge_y0 := f2y + F2_H + 0.4
	var ridge_z1 := HALF_D + PLAT_D + 3.0   # 脊末(平台上方)
	var ridge_y1 := ridge_y0 + (ridge_z1 - ridge_z0) * ridge_rise
	# 旗杆脊(玄色金属方梁)
	var pole := _add(_structure, "旗杆脊", _box(Vector3(0.35, 0.35, ridge_z1 - ridge_z0)), Vector3(0, (ridge_y0 + ridge_y1) / 2.0, (ridge_z0 + ridge_z1) / 2.0), MAT_METAL_DARK)
	var ang := atan2(ridge_y1 - ridge_y0, ridge_z1 - ridge_z0)
	pole.rotation_degrees.x = -rad_to_deg(ang)
	# 双坡(平行四边形段——四点共面纪律)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_material(_mk_mat(Color(0.20, 0.19, 0.21), 0.8, true))
	var roof_w := HALF_W - 0.8
	var segs := 6
	for i: int in range(segs):
		var t0 := float(i) / float(segs)
		var t1 := float(i + 1) / float(segs)
		var z0 := lerpf(ridge_z0, ridge_z1, t0)
		var z1 := lerpf(ridge_z0, ridge_z1, t1)
		var y0 := ridge_y0 + (ridge_y1 - ridge_y0) * t0
		var y1 := ridge_y0 + (ridge_y1 - ridge_y0) * t1
		_quad(st, Vector3(-roof_w, y0 - 2.6, z0), Vector3(0.0, y0, z0), Vector3(0.0, y1, z1), Vector3(-roof_w, y1 - 2.6, z1))
		_quad(st, Vector3(roof_w, y0 - 2.6, z0), Vector3(0.0, y0, z0), Vector3(0.0, y1, z1), Vector3(roof_w, y1 - 2.6, z1))
	var roof := MeshInstance3D.new()
	roof.name = "双坡顶"
	roof.mesh = st.commit()
	_structure.add_child(roof)
	# 雨棚(平台上方透明——PlaneMesh 默认水平, 微倾跟脊)
	var canopy := MeshInstance3D.new()
	canopy.name = "雨棚"
	var cp := PlaneMesh.new()
	cp.size = Vector2(HALF_W * 2.0 + 2.0, PLAT_D + 3.0)
	cp.material = MAT_GLASS_CANOPY
	canopy.mesh = cp
	canopy.rotation_degrees.x = rad_to_deg(ang) * 0.4   # 微倾(从水平起, 不再 -90)
	canopy.position = Vector3(0, ridge_y0 + 1.4, HALF_D + PLAT_D / 2.0 - 0.5)
	_furniture.add_child(canopy)
	# 明珠(脊末, 呼吸)
	var gm := _mk_glass(0.6, true)
	gm.emission_enabled = true
	gm.emission = Color(0.55, 0.62, 0.80)
	gm.emission_energy_multiplier = 0.9
	var gem := MeshInstance3D.new()
	gem.name = "明珠"
	var gs := SphereMesh.new()
	gs.radius = 0.30
	gs.height = 0.60
	gs.material = gm
	gem.mesh = gs
	gem.position = Vector3(0, ridge_y1 + 0.45, ridge_z1 - 0.3)
	_effects.add_child(gem)
	_gem_mat = gm
	var gl := OmniLight3D.new()
	gl.name = "明珠光"
	gl.position = gem.position
	gl.omni_range = 7.0
	gl.light_color = Color(0.70, 0.76, 0.88)
	gl.light_energy = 0.9
	_effects.add_child(gl)
	# 折光柱(挂太阳)
	var bm := _mk_glass(0.13, true)
	bm.emission_enabled = true
	bm.emission = Color(0.72, 0.78, 0.90)
	bm.emission_energy_multiplier = 0.5
	bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var beam := MeshInstance3D.new()
	beam.name = "折光柱"
	var bp := PlaneMesh.new()
	bp.size = Vector2(1.2, 4.5)
	bp.material = bm
	beam.mesh = bp
	beam.position = Vector3(0, ridge_y1 - 2.0, ridge_z1 - 2.2)
	_effects.add_child(beam)
	_beam_mesh = beam
	# 晨昏彩虹(平台面——PlaneMesh 水平, 不转)
	var rm := _mk_glass(0.0)
	rm.emission_enabled = true
	rm.emission = Color(0.90, 0.70, 0.60)
	rm.emission_energy_multiplier = 0.0
	rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var rb := MeshInstance3D.new()
	rb.name = "晨昏彩虹"
	var rp := PlaneMesh.new()
	rp.size = Vector2(1.5, 0.8)
	rp.material = rm
	rb.mesh = rp
	rb.position = Vector3(0.3, SEA_Y - 0.3 + 1.2 + BASE_H + F1_H - SUNKEN + 0.05, HALF_D + 1.2)
	_effects.add_child(rb)
	_rainbow_mat = rm

func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	st.add_vertex(a); st.add_vertex(b); st.add_vertex(c)
	st.add_vertex(a); st.add_vertex(c); st.add_vertex(d)

# ═══════════ 相机(坐姿预览 + WASDQE) ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.name = "相机"
	_cam.far = 3000.0
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	_cam.position = _cam_pos
	# 学费14: Godot 相机默认朝 -z(北)。朝 +z(南/海) 需 yaw=180
	_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

func _process(delta: float) -> void:
	if Game.current_scene != "阳台":
		return
	_walk(delta)
	_time_acc += delta
	if _gem_mat != null:
		_gem_mat.emission_energy_multiplier = 0.7 + 0.25 * sin(_time_acc * 0.9 + 1.7)
	if _beam_mesh != null:
		var h := DayNight.current_hour()
		var sun_t := clampf((h - 6.0) / 12.0, 0.0, 1.0)
		_beam_mesh.rotation_degrees.z = (0.5 - sun_t) * 40.0
	if _rainbow_mat != null:
		var r := clampf((0.42 - DayNight.energy) / 0.20, 0.0, 1.0)
		_rainbow_mat.albedo_color.a = 0.28 * r
		_rainbow_mat.emission_energy_multiplier = 0.9 * r

func _walk(delta: float) -> void:
	var speed := 8.0
	if Input.is_key_pressed(KEY_SHIFT):
		speed = 25.0
	# fwd 与 yaw=180(朝南) 自洽: sin180=0 → fwd=(0,0,+1) ✓
	var fwd := Vector3(sin(deg_to_rad(_yaw)) * -1.0, 0.0, cos(deg_to_rad(_yaw)) * -1.0)
	var right := Vector3(cos(deg_to_rad(_yaw)), 0.0, -sin(deg_to_rad(_yaw)))
	var moved := false
	if Input.is_key_pressed(KEY_W):
		_cam_pos += fwd * speed * delta
		moved = true
	if Input.is_key_pressed(KEY_S):
		_cam_pos -= fwd * speed * delta
		moved = true
	if Input.is_key_pressed(KEY_A):
		_cam_pos -= right * speed * delta
		moved = true
	if Input.is_key_pressed(KEY_D):
		_cam_pos += right * speed * delta
		moved = true
	if Input.is_key_pressed(KEY_Q):
		_cam_pos.y -= speed * delta
		moved = true
	if Input.is_key_pressed(KEY_E):
		_cam_pos.y += speed * delta
		moved = true
	if moved:
		_cam_pos.x = clampf(_cam_pos.x, -200.0, 200.0)
		_cam_pos.z = clampf(_cam_pos.z, -160.0, 250.0)
		_cam_pos.y = clampf(_cam_pos.y, 0.3, 200.0)
		_apply_cam()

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
		_pitch = clampf(_pitch - event.relative.y * 0.15, -30.0, 70.0)
		if _snap_tween != null:
			_snap_tween.kill()
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")

func _snap_to_wall() -> void:
	var target: float = roundf(_yaw / 90.0) * 90.0
	if _snap_tween != null:
		_snap_tween.kill()
	_snap_tween = create_tween()
	_snap_tween.tween_method(_tween_yaw, _yaw, target, 0.25).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _tween_yaw(v: float) -> void:
	_yaw = v
	_apply_cam()

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
