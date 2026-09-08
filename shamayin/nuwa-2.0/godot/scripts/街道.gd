# 街道.gd — G3 河轴长卷: world.json 投影进 Godot(双形态的引擎版)
# ────────────────────────────────────────────
# 心象与宪法:
#   横向滑动 = 沿河走(宪法交互语言) / 河在画面下方黄金分割(61.8%)
#   缩到头旋转成地图(0.5s, 同一份数据两种投影) / 六金点立 Kenney 建筑
# 数据: world.json(59 点实测河中心线 + dy 河势 + 六金点河站坐标)
# 资产: Kenney 11 件(占位贴图——风格基准定后逐件换'如是件')
# ────────────────────────────────────────────
extends Node3D

const M_PER_KM := 1000.0
const ZONE_WASH := {   # 六区块底色(与 web ZONE_WASH 同源——两岸色带的 Godot 版)
	"府城": Color(0.18, 0.16, 0.13),
	"迎泽核心": Color(0.20, 0.16, 0.13),
	"小店新区": Color(0.16, 0.18, 0.16),
	"河西": Color(0.16, 0.17, 0.20),
	"东山": Color(0.15, 0.19, 0.16),
	"西山": Color(0.18, 0.17, 0.14),
}

# ---- 视图状态 ----
var _s0: float = 0.30          # 画面左边缘的河站(0~1)
var _view_cross: float = 1.2    # 视觉重心离岸(km)——拖动上下改变它(看东岸街区/看河西)
var _zoom: float = 1.0         # 1.0 = 1km≈100m 视野宽(基准)
var _mode: int = 0             # 0=长卷 1=地图
var _rot: float = 0.0          # 旋转进度 0~1
var _dragging: bool = false
var _orbit_mode: bool = false   # 直升机环绕模式: 右键/中键按住
var _orbit_hold: bool = false   # 松开后保持环绕姿态(左键拖动才回长卷机位)
var _orbit_yaw: float = 0.0     # 环绕水平角(弧度)
var _orbit_pitch: float = 0.733  # 环绕俯角(≈42°)
var _orbit_dist: float = 650.0  # 环绕半径(m)
var _rot_tween: Tween = null

# ---- 世界节点引用 ----
var _world_root: Node3D        # 河轴内容根(旋转/缩放都转它)
var _cam: Camera3D
var _water: MeshInstance3D
var _bank_e: MeshInstance3D
var _bank_w: MeshInstance3D
var _hero_nodes: Dictionary = {}   # 金点 id -> Node3D

func _ready() -> void:
	Game.current_scene = "街道"
	print("[街道] G3 河轴长卷就绪——拖动沿河走, 滚轮缩放, 缩到头转地图")
	_build_world()
	_setup_camera()
	DayNight.create_rig(self, _build_lamp_positions())

# ═══════════ 世界搭建 ═══════════

# 河站坐标 → Godot 世界坐标(米制, 东=x 正, 北=-z)
# 长卷投影: s → x, cross → z(东岸负 z 靠近相机), dy 河势 → y 微起伏
func s_to_x(s: float) -> float:
	return s * WorldData.river_length_km() * M_PER_KM

func project(s: float, cross_km: float) -> Vector3:
	var x := s_to_x(s)
	var dy_m: float = WorldData.dy_at(s) * 60.0    # 河势放大系数(视觉起伏)
	var z := -cross_km * M_PER_KM                   # 东正 → z 负(靠相机)
	return Vector3(x, dy_m, z)

func _build_world() -> void:
	_world_root = Node3D.new()
	_world_root.name = "河轴世界"
	add_child(_world_root)
	_build_banks()
	_build_water()
	_build_zones()
	_build_heros()
	_build_roads()

# 两岸绿地带(空城底: 大平面两块, 东岸 61.8% 纵深 / 西岸 38.2%)
func _build_banks() -> void:
	var km := WorldData.river_length_km()
	# 东岸(主城侧): cross 0.2~+7km; 西岸: cross -0.4~-6km
	_bank_e = _make_ground_plane(km * M_PER_KM + 600.0, 6.8 * M_PER_KM, Color(0.13, 0.17, 0.11), Vector3(km * M_PER_KM / 2.0, -0.5, -(0.2 + 3.4) * M_PER_KM))
	_bank_w = _make_ground_plane(km * M_PER_KM + 600.0, 5.6 * M_PER_KM, Color(0.11, 0.15, 0.10), Vector3(km * M_PER_KM / 2.0, -0.5, (0.4 + 2.8) * M_PER_KM))

func _make_ground_plane(w: float, d: float, col: Color, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(w, d)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.roughness = 1.0
	pm.material = mat
	mi.mesh = pm
	mi.position = pos
	_world_root.add_child(mi)
	return mi

# 河道: 沿 59 点中心线的带状 Mesh(宽 0.35km, 微发光水面)
func _build_water() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var pts: Array = []
	for i in range(WorldData.river_point_count()):
		var s: float = float(i) / float(WorldData.river_point_count() - 1)
		var c: Vector3 = project(s, 0.0)
		var e: Vector3 = project(s, 0.18)    # 东缘
		var w: Vector3 = project(s, -0.17)   # 西缘
		st.set_color(Color(0.18, 0.29, 0.32))
		st.add_vertex(Vector3(w.x, 0.0, w.z))
		st.add_vertex(Vector3(e.x, 0.0, e.z))
	var mesh := st.commit()
	var mi := MeshInstance3D.new()
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.24, 0.38, 0.42)
	mat.metallic = 0.10   # 修复: 金属 0.6 无环境贴图时发黑(上一版'河看不见'原因)
	mat.roughness = 0.30
	mat.emission_enabled = true
	mat.emission = Color(0.09, 0.17, 0.19)
	mat.emission_energy_multiplier = 0.8
	mi.mesh = _apply_mat(mesh, mat)
	mi.position = Vector3(0, 0.05, 0)
	_world_root.add_child(mi)
	_water = mi

func _apply_mat(mesh: Mesh, mat: Material) -> Mesh:
	var arr := mesh.surface_get_arrays(0)
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = arr[Mesh.ARRAY_VERTEX]
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLE_STRIP, arrays)
	m.surface_set_material(0, mat)
	return m

# 六区块色带: 沿河的椭圆底色(色斑弱化版——用薄圆盘表达气场)
func _build_zones() -> void:
	for z in WorldData.zones():
		var name: String = z.get("name", "")
		var pos := project(float(z.get("s", 0.5)), float(z.get("cross", 0.0)))
		var mi := MeshInstance3D.new()
		var qm := QuadMesh.new()
		qm.size = Vector2(2600.0, 1900.0)
		var mat := StandardMaterial3D.new()
		var wash: Color = ZONE_WASH.get(name, Color(0.2, 0.2, 0.2))
		mat.albedo_color = Color(wash.r + 0.06, wash.g + 0.06, wash.b + 0.06, 0.55)
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		qm.material = mat
		mi.mesh = qm
		mi.rotation_degrees.x = -90.0
		mi.position = Vector3(pos.x, 0.02, pos.z)
		_world_root.add_child(mi)

# 六金点建筑群: 每金点 2-3 件 Kenney 建筑(占位——将来换如是件/混元件)
const HERO_KIT := [
	["building-a.glb", "building-c.glb", "detail-awning.glb"],           # 主市集(红铺+青铺+篷)
	["building-b.glb", "detail-parasol-a.glb"],                          # 茶馆(暖铺+伞)
	["building-d.glb", "detail-awning-wide.glb"],                        # 书铺
	["building-a.glb", "detail-parasol-b.glb"],                          # 老字号
	["low-detail-building-a.glb", "low-detail-building-b.glb"],          # 新区市集(轻建筑)
	["low-detail-building-c.glb", "building-b.glb"],                     # 河西工坊
]

func _build_heros() -> void:
	var nodes: Array = WorldData.nodes()
	for i in range(nodes.size()):
		var n: Dictionary = nodes[i]
		var pos := project(float(n.get("s", 0.5)), float(n.get("cross", 0.0)))
		var group := Node3D.new()
		group.name = String(n.get("name", "金点")) + "_" + String(n.get("id", ""))
		group.position = pos
		var kit: Array = HERO_KIT[i % HERO_KIT.size()]
		for j in range(kit.size()):
			var obj := _load_glb(String(kit[j]))
			if obj == null:
				continue
			# 微缩模型比例: ×22(对齐 web 版'1 格=0.32km'的世界观——金点是纪念碑尺度的存在)
			obj.position = Vector3(-320.0 + j * 360.0, 0.0, (j % 2) * 180.0 - 90.0)
			obj.rotation_degrees.y = 180.0 + (j - 1) * 12.0   # 面向河
			var sc: float = (20.0 + 2.0 * j)
			obj.scale = Vector3.ONE * sc
			group.add_child(obj)
		_world_root.add_child(group)
		_hero_nodes[String(n.get("id", ""))] = group

func _load_glb(fname: String) -> Node3D:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_file("res://assets/components/" + fname, state)
	if err != OK:
		push_warning("[街道] 资产加载失败: " + fname)
		return null
	return doc.generate_scene(state)

# 滨河路两条(窄长条, 沿 cross=+0.3 与 -0.68)
func _build_roads() -> void:
	var km := WorldData.river_length_km()
	for rc in [0.30, -0.68]:
		var pos := project(0.5, float(rc))
		var mi := _make_ground_plane(km * M_PER_KM + 600.0, 70.0, Color(0.23, 0.20, 0.13), Vector3(km * M_PER_KM / 2.0, 0.01, pos.z))
		mi.get_active_material(0).roughness = 0.9

# 街灯灯位: 沿滨河路每 1.2km 一盏, 两岸交替
func _build_lamp_positions() -> Array:
	var out: Array = []
	var km := WorldData.river_length_km()
	var i := 0
	var s := 0.02
	while s < 1.0:
		var cross: float = 0.30 if i % 2 == 0 else -0.68
		var p := project(s, cross)
		out.append([p.x, 4.2, p.z])
		s += 1.2 / km
		i += 1
	return out

# ═══════════ 相机: 长卷态 / 地图态 / 旋转过渡 ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.far = 60000.0   # 关键修复: 默认 far=4000 裁掉 19km 河段远半(上一版'上半屏全黑'主因)
	_cam.near = 0.5
	add_child(_cam)
	_cam.make_current()

# 长卷相机: 看向河站 s_center, 河线压画面下方黄金分割(61.8%)
# 高度 400m/zoom · 俯角 42°——构图: 天空上 1/3, 城市中 1/3, 河与近岸下 1/3
func _cam_scroll() -> void:
	var km_w: float = 1.6 / _zoom   # 视野宽(km)
	var s_c: float = clampf(_s0 + km_w / WorldData.river_length_km() / 2.0, 0.0, 1.0)
	var center := project(s_c, _view_cross)   # 视觉重心: 可上下移(1.2 河岸→4 东岸腹地→-1 河西)
	var z := maxf(_zoom, 0.3)
	var cam_pos := center + Vector3(0.0, 400.0 / z, 520.0 / z)
	_cam.position = cam_pos
	_cam.rotation_degrees = Vector3(-42.0, 0.0, 0.0)   # 俯角: 河线落画面下部

# 地图相机: 高空俯瞰全河段(上北下南)
func _cam_map() -> void:
	var km := WorldData.river_length_km()
	var mid := project(0.5, 0.0)
	_cam.position = Vector3(mid.x, 26000.0, mid.z + 10.0)
	_cam.rotation_degrees = Vector3(-90.0, 0.0, 0.0)

# 旋转过渡(0.5s, Casey 定调: 渐变旋转不超半秒)
func _rotate_to(target: int) -> void:
	if _rot_tween != null:
		_rot_tween.kill()
	_mode = target
	var from_a: float = _rot
	var to_a: float = 1.0 if target == 1 else 0.0
	_rot_tween = create_tween()
	_rot_tween.tween_method(func(t: float):
		_rot = lerpf(from_a, to_a, t)
		_apply_rot()
	, 0.0, 1.0, 0.5).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
func _apply_rot() -> void:
	# 交叉混合: 0=长卷机位, 1=地图机位(位置/角度插值)
	var km := WorldData.river_length_km()
	var s_c: float = clampf(_s0 + 0.8 / WorldData.river_length_km() / 2.0, 0.0, 1.0)
	var z := maxf(_zoom, 0.3)
	var scroll_pos := project(s_c, _view_cross) + Vector3(0.0, 400.0 / z, 520.0 / z)
	var scroll_rot := Vector3(-42.0, 0.0, 0.0)
	var mid := project(0.5, 0.0)
	var map_pos := Vector3(mid.x, 26000.0, mid.z + 10.0)
	var map_rot := Vector3(-90.0, 0.0, 0.0)
	_cam.position = scroll_pos.lerp(map_pos, _rot)
	_cam.rotation_degrees = scroll_rot.lerp(map_rot, _rot)

# ═══════════ 输入: 拖动沿河滑 / 滚轮缩放 / 旋转触发 ═══════════

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		# 右键/中键 = 直升机环绕(轨道相机): 按住拖动绕目标转, 机头始终对准目标
		if event.button_index == MOUSE_BUTTON_RIGHT or event.button_index == MOUSE_BUTTON_MIDDLE:
			_orbit_mode = event.pressed
			if event.pressed:
				_orbit_yaw = 0.0
				_orbit_pitch = deg_to_rad(42.0)
				_orbit_dist = 650.0 / maxf(_zoom, 0.3)
			else:
				# 松开时: 保持当前环绕姿态(不弹回)——_orbit_hold=true 让 _process 继续用轨道机位
				_orbit_hold = true
			return
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			return
		if event.pressed:
			if event.button_index == MOUSE_BUTTON_WHEEL_UP:
				if _orbit_mode:
					_orbit_dist = clampf(_orbit_dist * 0.88, 40.0, 12000.0)
				else:
					_zoom = clampf(_zoom * 1.15, 0.24, 8.0)
			elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				if _orbit_mode:
					_orbit_dist = clampf(_orbit_dist * 1.14, 40.0, 12000.0)
				else:
					_zoom = clampf(_zoom / 1.15, 0.24, 8.0)
			_check_rotation()
		return
	if event is InputEventMouseMotion and (_dragging or _orbit_mode):
		if _orbit_mode:
			# 直升机: 右键拖=水平转+俯仰, 滚轮=拉近拉远
			_orbit_yaw -= event.relative.x * 0.005
			_orbit_pitch = clampf(_orbit_pitch + event.relative.y * 0.005, 0.12, 1.45)
			return
		if _dragging and _orbit_hold:
			# 保持姿态下左键拖动: 仅平移注视点(沿河走/看两岸), 不回正面
			var km_w2: float = 1.6 / _zoom
			_s0 -= event.relative.x * 0.0012 * km_w2
			_s0 = clampf(_s0, -0.02, 1.0)
			_view_cross += event.relative.y * 0.0016 * km_w2
			_view_cross = clampf(_view_cross, -1.6, 5.2)
			return
		if _mode == 0:
			var km_w: float = 1.6 / _zoom
			_s0 -= event.relative.x * 0.0012 * km_w   # 拖右=向下游走
			_s0 = clampf(_s0, -0.02, 1.0)
			_view_cross += event.relative.y * 0.0016 * km_w  # 拖下=看向河东腹地, 拖上=看向河与河西
			_view_cross = clampf(_view_cross, -1.6, 5.2)    # 河西带到东山麓(web 版两岸限位同源)
		else:
			# 地图态: 平移(以 _s0 平移实现)
			_s0 += event.relative.x * 0.002
			_s0 = clampf(_s0, -0.02, 1.0)
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("阳台")

func _check_rotation() -> void:
	# 旋转触发: 缩到长卷整体宽≈视野宽(细条)那一刻——web 版同款阈值
	var scroll_w_km: float = WorldData.river_length_km() * _zoom * 0.21
	if _mode == 0 and _zoom < 0.30:
		_rotate_to(1)
	elif _mode == 1 and _zoom > 0.36:
		_rotate_to(0)

func _process(_delta: float) -> void:
	if Game.current_scene != "街道":
		return
	if _rot_tween != null and _rot_tween.is_valid():
		return   # 过渡中由 tween 控制
	if _orbit_mode or _orbit_hold:
		_orbit_cam()   # 直升机环绕(右键) / 松开后的姿态保持
	elif _mode == 0:
		_cam_scroll()
	else:
		_cam_map()

# 轨道相机(直升机): 绕注视点球坐标转, 机头始终面向目标
func _orbit_cam() -> void:
	var km_w: float = 1.6 / _zoom
	var s_c: float = clampf(_s0 + km_w / WorldData.river_length_km() / 2.0, 0.0, 1.0)
	var target := project(s_c, _view_cross)
	_cam.position = target + Vector3(
		_orbit_dist * cos(_orbit_pitch) * sin(_orbit_yaw),
		_orbit_dist * sin(_orbit_pitch),
		_orbit_dist * cos(_orbit_pitch) * cos(_orbit_yaw)
	)
	_cam.look_at(target, Vector3.UP)

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
