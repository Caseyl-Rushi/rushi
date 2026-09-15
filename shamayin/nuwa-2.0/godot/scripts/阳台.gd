# 阳台.gd — G4 v9 标尺房·第 2 步：环境（底·山·海平面）
# ────────────────────────────────────────────
# Casey 空间结构定案(14:53): 台地=整个空间的底, 底上长山, 适当位置做海平面——依山傍海
# 本步三件: ①底(大地全覆盖) ②山(从底上长出, 北侧) ③海平面(薄水 y≈0.5 铺底上南侧)
# 描边删除。下一步等 Casey 的完整代码参考。
# 命名纪律: 每个节点有名字(场景树里可认)
# 旋转纪律: PlaneMesh 默认水平——不旋转!(学费15)
# ═══════════════════════════════════════════
extends Node3D

# ── 环境常量 ──
const FLOOR_SIZE := Vector2(400.0, 400.0)   # 底: 400×400 大地(全覆盖)
const SEA_LEVEL := 0.5                       # 海平面高度(薄水)
const SEA_LINE := 10.0                       # 海岸线 z: z>10 是海, z<10 是干地(山脚区)
const MOUNTAIN_H := 55.0                     # 山高
const MOUNTAIN_R := 70.0                     # 山底半径(卡35: 山脚泡进海, 底收窄)

var _cam: Camera3D
var _cam_pos := Vector3(0, 5.0, 45.0)   # 开局: 海上望山——看山脚咬进海的关系(坐山观海)
var _yaw: float = 0.0                  # 朝北(-z)看山(Godot 相机默认朝-z; 站海上望山)
var _pitch: float = -3.0
var _dragging: bool = false

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[标尺房·第2步] 底·山·海——依山傍海的环境")
	_build_floor()
	_build_mountain()
	_build_sea()
	_setup_camera()
	DayNight.create_rig(self)

# ── ① 底(大地——海床与干地一体) ──
func _build_floor() -> void:
	var f := MeshInstance3D.new()
	f.name = "大地"
	var pm := PlaneMesh.new()
	pm.size = FLOOR_SIZE
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.30, 0.28, 0.25)   # 暖褐(赭石系大地)
	m.roughness = 0.95
	pm.material = m
	f.mesh = pm
	f.position = Vector3(0, 0, 0)
	add_child(f)

# ── ② 山(从底上长出——用 CylinderMesh 层叠, 不用手写 quad) ──
func _build_mountain() -> void:
	var mtn := Node3D.new()
	mtn.name = "山"
	add_child(mtn)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.20, 0.19, 0.18)   # 深玄(占位)
	mat.roughness = 0.95
	# 三层圆台堆叠(下大上小)——像山不像墙
	var layers := [
		{ "r": MOUNTAIN_R, "h": 18.0, "y": 9.0 },
		{ "r": MOUNTAIN_R * 0.62, "h": 20.0, "y": 18.0 + 10.0 },
		{ "r": MOUNTAIN_R * 0.30, "h": 17.0, "y": 38.0 + 8.5 },
	]
	for L: Dictionary in layers:
		var layer := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = float(L.get("r", 10.0)) * 0.72   # 顶略收
		cm.bottom_radius = float(L.get("r", 10.0))
		cm.height = float(L.get("h", 10.0))
		cm.material = mat
		layer.mesh = cm
		layer.position = Vector3(0, float(L.get("y", 0.0)), -45.0)   # 山心南移(卡35): 山脚 r90 压过海岸线 z=10, 山脚泡进海里——坐山观海
		mtn.add_child(layer)

# ── ③ 海平面(薄水铺在底上) ──
func _build_sea() -> void:
	var sea := MeshInstance3D.new()
	sea.name = "海"
	var pm := PlaneMesh.new()
	pm.size = Vector2(FLOOR_SIZE.x, FLOOR_SIZE.y / 2.0 - SEA_LINE)   # 从海岸线铺到南缘
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.09, 0.16, 0.22)   # 靛蓝
	m.emission_enabled = true
	m.emission = Color(0.05, 0.10, 0.14)
	m.emission_energy_multiplier = 0.5
	m.metallic = 0.3
	m.roughness = 0.15   # 水面微反光
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pm.material = m
	sea.mesh = pm
	sea.position = Vector3(0, SEA_LEVEL, SEA_LINE + (FLOOR_SIZE.y / 2.0 - SEA_LINE) / 2.0)
	add_child(sea)
	# 海岸线(靛蓝与赭石的交界——自然形成, 不需要描边)

# ── 相机(WASD+QE 自由) ──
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
	var speed := 8.0
	if Input.is_key_pressed(KEY_SHIFT):
		speed = 25.0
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
		_cam_pos.x = clampf(_cam_pos.x, -180.0, 180.0)
		_cam_pos.z = clampf(_cam_pos.z, -220.0, 180.0)
		_cam_pos.y = clampf(_cam_pos.y, 0.5, 150.0)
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
