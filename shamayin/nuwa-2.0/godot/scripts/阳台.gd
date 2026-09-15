# 阳台.gd — G4 v8 标尺房（2026-09-15 13:30 Casey 选路线③：一步一步来）
# ────────────────────────────────────────────
# 标尺房 = 只有四个元素, 把比例关系立对:
#   ①一块平地(台地) ②一座山 ③一个盒子房 ④一片海
# 每个元素一个常量块, 一个函数, 清清楚楚——对了再加下一个元素
# 步骤: 本版只放 [地] 和 [海]——你先看这两个对不对
# ────────────────────────────────────────────
extends Node3D

# ═══ 第 1 步元素 ═══
const GROUND_SIZE := Vector2(60.0, 40.0)   # 台地: 60 宽 × 40 深(z: -20 ~ +20)
const GROUND_H := 3.0                       # 台地高(人站上面)
const SEA_START := 20.0                     # 海从台地前缘(z=20)开始
const SEA_END := 600.0                      # 海铺到 z=600
const SEA_Y := 0.0                          # 海面高度(台地脚下 3m 以下)

var _cam: Camera3D
var _cam_pos := Vector3(0, GROUND_H + 1.7, 10.0)   # 站台地上, 人眼高度
var _yaw: float = 180.0   # 朝南(+z)看海(Godot 相机默认朝-z, 转身180°)
var _pitch: float = 0.0
var _dragging: bool = false

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[标尺房·第1步] 台地+海——看这两个对不对, 对了加山")
	_build_ground()
	_build_sea()
	_setup_camera()
	DayNight.create_rig(self)

# ── ① 台地(平地) ──
func _build_ground() -> void:
	var g := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = GROUND_SIZE
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.35, 0.33, 0.30)   # 暖灰(赭石系)
	m.roughness = 0.95
	pm.material = m
	g.mesh = pm
	g.name = "台地"
	# PlaneMesh 默认就是水平的(FACE_Y 朝上)——不旋转! (本周最大乌龙: -90° 把水平面立成墙)
	g.position = Vector3(0, GROUND_H, 0)   # 台地面在 y=3
	add_child(g)
	# 台地前缘(一条天青描边——台地尽头的记号)
	var edge := MeshInstance3D.new()
	var eb := BoxMesh.new()
	eb.size = Vector3(GROUND_SIZE.x, 0.1, 0.15)
	var em := StandardMaterial3D.new()
	em.albedo_color = Color(0.55, 0.62, 0.70)
	em.emission_enabled = true
	em.emission = Color(0.40, 0.48, 0.58)
	em.emission_energy_multiplier = 0.4
	em.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	eb.material = em
	edge.mesh = eb
	edge.name = "前缘描边"
	edge.position = Vector3(0, GROUND_H - 0.05, GROUND_SIZE.y / 2.0)
	add_child(edge)

# ── ② 海(从台地脚下铺到天边) ──
func _build_sea() -> void:
	var sea := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(1000.0, SEA_END - SEA_START)   # 宽 1000, 深(SEA_START→SEA_END)
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.09, 0.16, 0.22)   # 靛蓝
	m.emission_enabled = true
	m.emission = Color(0.05, 0.10, 0.14)
	m.emission_energy_multiplier = 0.5
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pm.material = m
	sea.mesh = pm
	sea.name = "海"
	# 不旋转——PlaneMesh 默认水平躺平(FACE_Y); 之前的 -90° 是把它立起来的真凶
	sea.position = Vector3(0, SEA_Y, (SEA_START + SEA_END) / 2.0)
	add_child(sea)

# ── 相机(WASD+QE) ──
func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.far = 2000.0
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	_cam.position = _cam_pos
	_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

func _process(delta: float) -> void:
	if Game.current_scene != "阳台":
		return
	var speed := 5.0
	if Input.is_key_pressed(KEY_SHIFT):
		speed = 14.0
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
		_cam_pos.x = clampf(_cam_pos.x, -100.0, 100.0)
		_cam_pos.z = clampf(_cam_pos.z, -60.0, 200.0)
		_cam_pos.y = clampf(_cam_pos.y, 0.5, 100.0)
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
