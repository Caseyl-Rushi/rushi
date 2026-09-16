# 阳台.gd — G4 v11 造景先行（2026-09-16 11:51 Casey 定序：先造景，再盖楼）
# ═══════════════════════════════════════════
# 本版只有景: 底(海床)·山(从海里长出来)·海(平面+海平线+波纹+岛影)
# 房子的一切已删除(基座/墙/楼梯/平台/脊线/明珠/折光/彩虹全删)
# 造好景再谈楼——楼是景里的一个位置, 不是景的主角
# 工程纪律保留: 材质工厂/节点分组/@export/命名/学费15(PlaneMesh零旋转)
# ═══════════════════════════════════════════
extends Node3D

# ── 景观几何 ──
const SEA_Y := 0.5         # 海平面(抬离山脚——水面盖住山脚一部分)
const MTN_BOTTOM := -20.0  # 山底(水下 20m——山从海里长出来)
const MTN_TOP := 46.0      # 山顶
const MTN_R := 80.0        # 山底半径

# ── 颜色(九色) ──
const C_MOUNTAIN := Color(0.20, 0.19, 0.18)   # 玄色系山体
const C_GROUND := Color(0.26, 0.24, 0.21)     # 赭石系海床
const C_SEA := Color(0.09, 0.16, 0.22)        # 靛蓝海

# ── 可调参数 ──
@export var island_count: int = 3    # 岛影数量
@export var ripple_count: int = 4    # 近岸波纹条数

# ── 材质 ──
var MAT_MTAIN: StandardMaterial3D
var MAT_GROUND: StandardMaterial3D
var MAT_SEA: StandardMaterial3D
var MAT_ISLAND: StandardMaterial3D
var MAT_RIPPLE: StandardMaterial3D
var MAT_HORIZON: StandardMaterial3D

# ── 节点组 ──
var _environment: Node3D

# ── 相机 ──
var _cam: Camera3D
var _cam_pos := Vector3(0, 6.0, 65.0)   # 海上中距——看山生海全景
var _yaw: float = 180.0                 # 朝 -z 北(望山)——学费14: rotation.y=180=朝+z? 不: 180=朝+z(南)! 望山(北)应为 0!
var _pitch: float = -4.0
var _dragging: bool = false

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[造景 v11] 只有山和海——先造景, 再盖楼")
	_setup_materials()
	_setup_groups()
	_build_ground()
	_build_sea()
	_build_mountain()
	_setup_camera()
	DayNight.create_rig(self)

func _setup_materials() -> void:
	MAT_MTAIN = _mk_mat(C_MOUNTAIN, 0.95, true)
	MAT_GROUND = _mk_mat(C_GROUND, 0.98)
	MAT_SEA = _mk_glow(C_SEA, Color(0.05, 0.10, 0.14), 0.45)
	MAT_ISLAND = _mk_unshaded(Color(0.10, 0.11, 0.13))
	MAT_RIPPLE = _mk_glow(Color(0.55, 0.65, 0.78, 0.15), Color(0.40, 0.50, 0.65), 0.3)
	MAT_HORIZON = _mk_glow(Color(0.65, 0.72, 0.82), Color(0.50, 0.58, 0.72), 0.6)

func _mk_mat(col: Color, rough: float, cull: bool = false) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if cull:
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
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

# ═══════════ 底(海床——大地上大部分在水下) ═══════════

func _build_ground() -> void:
	_add("海床", _box(Vector3(600.0, 3.0, 600.0)), Vector3(0, MTN_BOTTOM + 0.5, 0), MAT_GROUND)

# ═══════════ 海(平面+海平线+波纹+岛影) ═══════════

func _build_sea() -> void:
	# 海面(PlaneMesh 零旋转——学费15)
	var sea := MeshInstance3D.new()
	sea.name = "海"
	var pm := PlaneMesh.new()
	pm.size = Vector2(700.0, 500.0)
	pm.material = MAT_SEA
	sea.mesh = pm
	sea.position = Vector3(0, SEA_Y, 100.0)
	_environment.add_child(sea)
	# 海平线(远方的亮线)
	_add("海平线", _box(Vector3(800.0, 0.08, 0.08)), Vector3(0, SEA_Y + 0.02, 230.0), MAT_HORIZON)
	# 近岸波纹(平行条带, 由密到疏)
	for i: int in range(ripple_count):
		_add("波纹%d" % i, _box(Vector3(180.0 - i * 25, 0.02, 0.5)), Vector3(0, SEA_Y + 0.015, 28.0 + i * 26.0), MAT_RIPPLE)
	# 岛影(锥形, 远)
	var rng := 53
	for i: int in range(island_count):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ix := float(rng % 500) - 250.0
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iz := 160.0 + float(rng % 160)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iw := 28.0 + float(rng % 40)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ih := 6.0 + float(rng % 9)
		var ic := CylinderMesh.new()
		ic.top_radius = 0.0
		ic.bottom_radius = iw / 2.0
		ic.height = ih
		_add("岛影%d" % i, ic, Vector3(ix, SEA_Y - 0.8 + ih / 2.0, iz), MAT_ISLAND)

# ═══════════ 山(从海里长出来——五层, 自然而然的轮廓) ═══════════

func _build_mountain() -> void:
	var mtn := Node3D.new()
	mtn.name = "山"
	_environment.add_child(mtn)
	# 五层圆台(下大上小, 底层全在水下)——层间错位造非对称
	var layers := [
		{ "r": MTN_R, "tr": MTN_R * 0.82, "h": 14.0, "y": MTN_BOTTOM + 7.0, "x": 0.0, "z": -60.0 },
		{ "r": MTN_R * 0.70, "tr": MTN_R * 0.55, "h": 14.0, "y": MTN_BOTTOM + 14.0 + 7.0, "x": -6.0, "z": -66.0 },
		{ "r": MTN_R * 0.48, "tr": MTN_R * 0.36, "h": 13.0, "y": MTN_BOTTOM + 28.0 + 6.5, "x": 5.0, "z": -70.0 },
		{ "r": MTN_R * 0.30, "tr": MTN_R * 0.18, "h": 12.0, "y": MTN_BOTTOM + 41.0 + 6.0, "x": -3.0, "z": -74.0 },
		{ "r": MTN_R * 0.14, "tr": 0.0, "h": 11.0, "y": MTN_BOTTOM + 53.0 + 5.5, "x": 2.0, "z": -78.0 },
	]
	for i: int in range(layers.size()):
		var L: Dictionary = layers[i]
		var cm := CylinderMesh.new()
		cm.top_radius = float(L["tr"])
		cm.bottom_radius = float(L["r"])
		cm.height = float(L["h"])
		var mi := MeshInstance3D.new()
		mi.name = "山层%d" % i
		cm.material = MAT_MTAIN
		mi.mesh = cm
		mi.position = Vector3(float(L["x"]), float(L["y"]), float(L["z"]))
		mtn.add_child(mi)

# ═══════════ 相机 ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.name = "相机"
	_cam.far = 3000.0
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
	var speed := 10.0
	if Input.is_key_pressed(KEY_SHIFT):
		speed = 30.0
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
		_cam_pos.x = clampf(_cam_pos.x, -250.0, 250.0)
		_cam_pos.z = clampf(_cam_pos.z, -200.0, 280.0)
		_cam_pos.y = clampf(_cam_pos.y, 0.3, 220.0)
		_apply_cam()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			return
		return
	if event is InputEventMouseMotion and _dragging:
		_yaw = fmod(_yaw - event.relative.x * 0.25 + 720.0, 360.0)
		_pitch = clampf(_pitch - event.relative.y * 0.15, -30.0, 70.0)
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")
