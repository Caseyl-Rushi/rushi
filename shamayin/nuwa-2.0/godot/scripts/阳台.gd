# 阳台.gd — G4 v12 照图施工（2026-09-17 Casey 手绘布景图·精确版）
# ═══════════════════════════════════════════
# 依据: Casey 手绘布景图(侧视+正视) + 文字说明(权威)
#   坐北朝南(垂直面=北=背海, 斜面=南=面海)
#   100m立方空间 / 海床10m / 海水30m(水面y=40) / 山高60m(水下30+水上30, 顶y=70)
#   山体: 单坡直角梯形, 下宽30m→上宽20m, 直线坡
#   房: 山露出水面中心(y≈55)——本版不建房, 只立景
# 纪律: 照图施工, 不加想象 / PlaneMesh零旋转 / 节点命名 / @export
# ═══════════════════════════════════════════
extends Node3D

# ── 图纸常量(10px=1m, 图左下=世界中心) ──
const SPACE := 100.0        # 场景边长
const BED_H := 10.0         # 海床厚(图: 底部10m)
const SEA_TOP := 40.0       # 水面高(海床10+海水30)
const MTN_BASE := 10.0      # 山底=海床顶
const MTN_TOP := 70.0       # 山顶(60m总高)
const MTN_W_BOTTOM := 30.0  # 山下深(南北截面)
const MTN_W_TOP := 10.0     # 山上深(Casey 09:05: 上深10)
const MTN_DEPTH := 30.0     # 山南北深(下宽30; 上深按图: 梯形截面即底30顶20沿南北收——图1侧视为南北剖面)

# Godot 坐标: +y=上, 北=-z(背海), 南=+z(面海), 东=+x
# 山的北面(垂直面)在 z=-15(底)…… 顶在 z 北移——按图: 斜面朝南收

# ── 颜色(九色) ──
const C_BED := Color(0.26, 0.24, 0.21)     # 海床(赭石)
const C_SEA := Color(0.09, 0.16, 0.22)     # 海(靛蓝)
const C_MTAIN := Color(0.45, 0.36, 0.28)   # 山(赭石亮调——可见性调试, 贴图阶段归玄色系)

@export var island_count: int = 3   # (学费16: 类型注解后默认值用 = ; := 是类型推断声明, 与显式类型+默认值互斥)

var MAT_BED: StandardMaterial3D
var MAT_SEA: StandardMaterial3D
var MAT_MTAIN: StandardMaterial3D
var MAT_ISLAND: StandardMaterial3D

var _environment: Node3D
var _cam: Camera3D
var _cam_pos := Vector3(0, 55.0, 80.0)   # 南侧高空, 朝北望山(山在北!)
var _yaw: float = 0.0                     # 朝 -z 北(望山)——默认朝向即北
var _pitch: float = -18.0
var _dragging: bool = false

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[照图施工 v12] 坐北朝南——海床10/海30/山60(水下30)")
	_setup_materials()
	_setup_groups()
	_build_bed()
	_build_sea()
	_build_mountain()
	_setup_camera()
	DayNight.create_rig(self)

func _setup_materials() -> void:
	MAT_BED = _mk_mat(C_BED, 0.98)
	MAT_SEA = _mk_glow(C_SEA, Color(0.05, 0.10, 0.14), 0.45, 0.62)   # 半透——山的水下段可见(照图: 海水层)
	MAT_MTAIN = _mk_mat(C_MTAIN, 0.95, true)
	MAT_ISLAND = _mk_unshaded(Color(0.10, 0.11, 0.13))

func _mk_mat(col: Color, rough: float, cull: bool = false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if cull:
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m

func _mk_glow(albedo: Color, emis: Color, e: float, alpha: float = 1.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = albedo
	if alpha < 1.0:
		m.albedo_color.a = alpha
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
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
	_environment = Node3D.new()
	_environment.name = "Environment"
	add_child(_environment)

func _add(nname: String, mesh: Mesh, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.name = nname
	mesh.material = mat
	mi.mesh = mesh
	mi.position = pos
	_environment.add_child(mi)
	return mi

func _box(size: Vector3) -> BoxMesh:
	var b := BoxMesh.new()
	b.size = size
	return b

# ═══════════ 海床(底部 10m, 褐色, 100×100) ═══════════

func _build_bed() -> void:
	_add("海床", _box(Vector3(SPACE, BED_H, SPACE)), Vector3(0, BED_H / 2.0, 0), MAT_BED)

# ═══════════ 海水(海床顶到水面 40m, 靛蓝) ═══════════

func _build_sea() -> void:
	# 海水体(Box 半透明——从侧面看能看到山的水下段, 观沧海的海是透的)
	var m := StandardMaterial3D.new()
	m.albedo_color = C_SEA
	m.albedo_color.a = 0.55
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.roughness = 0.1
	m.metallic = 0.2
	# 水面(PlaneMesh 零旋转——学费15)
	var surf := MeshInstance3D.new()
	surf.name = "水面"
	var pm := PlaneMesh.new()
	pm.size = Vector2(SPACE, SPACE)
	var sm := MAT_SEA
	pm.material = sm
	surf.mesh = pm
	surf.position = Vector3(0, SEA_TOP, 0)
	_environment.add_child(surf)
	# 水下侧墙×4(围合海水层——半透明, 能看见水下山脚)
	for side_data: Array in [["北", Vector3(0, (BED_H + SEA_TOP) / 2.0, -SPACE / 2.0), Vector3(SPACE, SEA_TOP - BED_H, 0.1)],
			["南", Vector3(0, (BED_H + SEA_TOP) / 2.0, SPACE / 2.0), Vector3(SPACE, SEA_TOP - BED_H, 0.1)],
			["西", Vector3(-SPACE / 2.0, (BED_H + SEA_TOP) / 2.0, 0), Vector3(0.1, SEA_TOP - BED_H, SPACE)],
			["东", Vector3(SPACE / 2.0, (BED_H + SEA_TOP) / 2.0, 0), Vector3(0.1, SEA_TOP - BED_H, SPACE)]]:
		var wall := MeshInstance3D.new()
		wall.name = "水体侧墙_" + String(side_data[0])
		var wb := _box(side_data[2])
		wb.material = m
		wall.mesh = wb
		wall.position = side_data[1]
		_environment.add_child(wall)
	# 岛影(远处, 锥形)
	var rng := 53
	for i: int in range(island_count):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ix := float(rng % 160) - 80.0
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iz := 30.0 + float(rng % 12)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iw := 8.0 + float(rng % 10)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ih := 4.0 + float(rng % 5)
		var ic := CylinderMesh.new()
		ic.top_radius = 0.0
		ic.bottom_radius = iw / 2.0
		ic.height = ih
		_add("岛影%d" % i, ic, Vector3(ix, SEA_TOP - 0.5 + ih / 2.0, iz), MAT_ISLAND)

# ═══════════ 山(单坡直角梯形——垂直北面+朝南斜面) ═══════════
# 图纸: 下宽30(东西)×深30(南北), 上宽20×深20; 北面垂直, 南面直线斜收
# 实现: BoxMesh 楔形近似——两层(下部大梯度+上部小梯度)用旋转的 Box? 
# 正解: 用 CSGBox3D? 原型用简法: 三个 Box 叠出台地式山(下30×30, 中26×26, 上20×20)——
# 更准确的楔形用 SurfaceTool 五点楔体, 但学费13(共面)风险高; 台地式最稳且接近图

func _build_mountain() -> void:
	var mtn := Node3D.new()
	mtn.name = "山"
	_environment.add_child(mtn)
	# 山岭(Casey 09:39 再指正): 靠最北侧! 侧视图山在最左(=北), 不是居中
	# 东西贯穿 100m; 南北贴北: 北缘 z=-50(贴场景北墙), 南缘逐层收
	# 底层深 30(z -50~-20), 中层 22(z -50~-28), 顶层 10(z -50~-40)
	var tiers := [
		{ "d": 30.0, "h": 20.0, "y": MTN_BASE + 10.0 },
		{ "d": 22.0, "h": 20.0, "y": MTN_BASE + 30.0 },
		{ "d": 10.0, "h": 20.0, "y": MTN_BASE + 50.0 },
	]
	for i: int in range(tiers.size()):
		var T: Dictionary = tiers[i]
		var half_d := float(T["d"]) / 2.0
		var mi := MeshInstance3D.new()
		mi.name = "山岭台%d" % i
		var bm := _box(Vector3(SPACE, float(T["h"]), float(T["d"])))
		bm.material = MAT_MTAIN
		mi.mesh = bm   # (学费17: 重写函数丢网格赋值=隐形; 材质/位置都对也没用)
		mi.position = Vector3(0, float(T["y"]), -SPACE / 2.0 + half_d)   # 北缘贴 z=-50
		mtn.add_child(mi)
		# 南缘描边条(天青——台阶轮廓可辨)
		var edge := MeshInstance3D.new()
		edge.name = "南缘描边%d" % i
		var eb := _box(Vector3(SPACE, 0.15, 0.3))
		eb.material = _mk_glow(Color(0.55, 0.62, 0.70), Color(0.40, 0.48, 0.58), 0.6)
		edge.mesh = eb
		edge.position = Vector3(0, float(T["y"]) + float(T["h"]) / 2.0 - 0.1, -SPACE / 2.0 + float(T["d"]) - 0.15)
		mtn.add_child(edge)

# ═══════════ 相机(开局: 西南高空, 山海一帧) ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.name = "相机"
	_cam.far = 4000.0
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	_cam.position = _cam_pos
	_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

func _process(delta: float) -> void:
	if Game.current_scene != "阳台":
		return
	_walk(delta)

func _walk(delta: float) -> void:
	var speed := 12.0
	if Input.is_key_pressed(KEY_SHIFT):
		speed = 40.0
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
		_cam_pos.x = clampf(_cam_pos.x, -90.0, 90.0)
		_cam_pos.z = clampf(_cam_pos.z, -90.0, 90.0)
		_cam_pos.y = clampf(_cam_pos.y, 0.5, 160.0)
		_apply_cam()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			return
		return
	if event is InputEventMouseMotion and _dragging:
		_yaw = fmod(_yaw - event.relative.x * 0.25 + 720.0, 360.0)
		_pitch = clampf(_pitch - event.relative.y * 0.15, -40.0, 80.0)
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")
