# 阳台.gd — v13.2 尺规作图·实物与图纸并排(2026-09-17 自检修正②)
# ═══════════════════════════════════════════
# 修正史: v13 作图埋进立方体内部→v13.1 压在脚印下(中点竖标/斜半径被实物遮挡)→v13.2 分离:
#   桌左=实物(月白立方体+天青描边+接触阴影), 桌右=图纸(完整φ作图: 方形/延长线/中点竖标/斜半径/圆规弧/φ矩形/φ点)
# 古法四律: 只用立方体与平面 / 尺寸单位生 / 位置作图定 / 辅助线是图纸的一部分
# ═══════════════════════════════════════════
extends Node3D

const PHI := 1.6180339887
const R := 1.1180339887   # sqrt(1.25) 作图半径
const BX := 1.2           # 图纸方形左缘 x
const BZ0 := 0.0          # 图纸方形后缘 z
const BZ1 := 1.0          # 图纸方形前缘 z(基线)

var MAT_PAPER: StandardMaterial3D
var MAT_LINE: StandardMaterial3D
var MAT_POINT: StandardMaterial3D
var MAT_SHADOW: StandardMaterial3D

var _rig: Node3D
var _cam: Camera3D
var _target := Vector3(1.05, 0.15, 0.30)
var _yaw: float = 26.0
var _pitch: float = 27.0
var _dist: float = 3.6
var _dragging: bool = false

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[尺规 v13.2] 实物与图纸并排——桌左立方体, 桌右生成图")
	_setup_materials()
	_rig = Node3D.new()
	_rig.name = "Drawing"
	add_child(_rig)
	_build_paper()
	_build_cube()
	_build_phi_blueprint()
	_setup_camera()
	DayNight.create_rig(self)

func _setup_materials() -> void:
	MAT_PAPER = StandardMaterial3D.new()
	MAT_PAPER.albedo_color = Color(0.93, 0.92, 0.89)   # 月白偏宣纸暖
	MAT_PAPER.roughness = 0.95
	MAT_LINE = StandardMaterial3D.new()
	MAT_LINE.albedo_color = Color(0.36, 0.50, 0.62)   # 天青墨线
	MAT_LINE.emission_enabled = true
	MAT_LINE.emission = Color(0.22, 0.34, 0.44)
	MAT_LINE.emission_energy_multiplier = 0.5
	MAT_POINT = StandardMaterial3D.new()
	MAT_POINT.albedo_color = Color(0.72, 0.22, 0.16)   # 朱红心跳(全屏唯一)
	MAT_POINT.emission_enabled = true
	MAT_POINT.emission = Color(0.55, 0.12, 0.08)
	MAT_POINT.emission_energy_multiplier = 0.8
	MAT_SHADOW = StandardMaterial3D.new()
	MAT_SHADOW.albedo_color = Color(0.1, 0.1, 0.12, 0.16)   # 伪接触阴影
	MAT_SHADOW.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	MAT_SHADOW.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED

func _line(name: String, a: Vector3, b: Vector3, w: float = 0.016) -> void:
	var mid := (a + b) / 2.0
	var d := b - a
	var ln := d.length()
	if ln < 0.0001:
		return
	var bm := BoxMesh.new()
	bm.size = Vector3(w, w, ln)
	bm.material = MAT_LINE
	var mi := MeshInstance3D.new()
	mi.name = name
	mi.mesh = bm   # 学费17: 网格必挂
	mi.position = mid
	mi.look_at_from_position(mid, b, Vector3.UP)
	_rig.add_child(mi)

func _build_paper() -> void:
	# 纸(PlaneMesh 零旋转——学费15)
	var pm := PlaneMesh.new()
	pm.size = Vector2(5.4, 3.4)
	pm.material = MAT_PAPER
	var mi := MeshInstance3D.new()
	mi.name = "纸"
	mi.mesh = pm
	mi.position = Vector3(1.3, 0.0, 0.3)
	_rig.add_child(mi)
	# 图框(纸边内缩 0.06 的细线矩形——古法图纸边框)
	var x0 := 1.3 - 2.64
	var x1 := 1.3 + 2.64
	var z0 := 0.3 - 1.64
	var z1 := 0.3 + 1.64
	var y := 0.004
	_line("图框上", Vector3(x0, y, z0), Vector3(x1, y, z0), 0.008)
	_line("图框下", Vector3(x0, y, z1), Vector3(x1, y, z1), 0.008)
	_line("图框左", Vector3(x0, y, z0), Vector3(x0, y, z1), 0.008)
	_line("图框右", Vector3(x1, y, z0), Vector3(x1, y, z1), 0.008)

func _build_cube() -> void:
	var bm := BoxMesh.new()
	bm.size = Vector3(1.0, 1.0, 1.0)
	bm.material = MAT_PAPER
	var mi := MeshInstance3D.new()
	mi.name = "单位立方体"
	mi.mesh = bm
	mi.position = Vector3(0.0, 0.5, 0.0)   # 桌左: 足印 x-0.5~0.5, z-0.5~0.5
	_rig.add_child(mi)
	# 伪接触阴影(贴地暗片——实体感)
	var sm := PlaneMesh.new()
	sm.size = Vector2(1.25, 1.25)
	sm.material = MAT_SHADOW
	var sh := MeshInstance3D.new()
	sh.name = "接触阴影"
	sh.mesh = sm
	sh.position = Vector3(0.0, 0.002, 0.0)
	_rig.add_child(sh)
	# 十二条棱(天青描边)
	var e := 0.008
	_line("棱下前", Vector3(-0.5, 0.0, 0.5), Vector3(0.5, 0.0, 0.5), e)
	_line("棱下后", Vector3(-0.5, 0.0, -0.5), Vector3(0.5, 0.0, -0.5), e)
	_line("棱下左", Vector3(-0.5, 0.0, -0.5), Vector3(-0.5, 0.0, 0.5), e)
	_line("棱下右", Vector3(0.5, 0.0, -0.5), Vector3(0.5, 0.0, 0.5), e)
	_line("棱上前", Vector3(-0.5, 1.0, 0.5), Vector3(0.5, 1.0, 0.5), e)
	_line("棱上后", Vector3(-0.5, 1.0, -0.5), Vector3(0.5, 1.0, -0.5), e)
	_line("棱上左", Vector3(-0.5, 1.0, -0.5), Vector3(-0.5, 1.0, 0.5), e)
	_line("棱上右", Vector3(0.5, 1.0, -0.5), Vector3(0.5, 1.0, 0.5), e)
	_line("棱立前左", Vector3(-0.5, 0.0, 0.5), Vector3(-0.5, 1.0, 0.5), e)
	_line("棱立前右", Vector3(0.5, 0.0, 0.5), Vector3(0.5, 1.0, 0.5), e)
	_line("棱立后左", Vector3(-0.5, 0.0, -0.5), Vector3(-0.5, 1.0, -0.5), e)
	_line("棱立后右", Vector3(0.5, 0.0, -0.5), Vector3(0.5, 1.0, -0.5), e)

func _build_phi_blueprint() -> void:
	# 图纸区: 方形 (BX,BZ0)-(BX+1,BZ1); 基线=前缘 z=BZ1; 中点 M=(BX+0.5, BZ1); 对角点 T=(BX, BZ0)
	var y := 0.006
	var fx := BX + PHI   # φ 落点
	# ① 方形四边(1x1)
	_line("图方形前", Vector3(BX, y, BZ1), Vector3(BX + 1.0, y, BZ1), 0.015)
	_line("图方形后", Vector3(BX, y, BZ0), Vector3(BX + 1.0, y, BZ0), 0.015)
	_line("图方形左", Vector3(BX, y, BZ0), Vector3(BX, y, BZ1), 0.015)
	_line("图方形右", Vector3(BX + 1.0, y, BZ0), Vector3(BX + 1.0, y, BZ1), 0.015)
	# ② 基线延长: 前缘向右延到 φ
	_line("基线延长", Vector3(BX + 1.0, y, BZ1), Vector3(fx, y, BZ1), 0.015)
	# ③ 中点竖标: M 前缘中点 → 后缘
	_line("中点竖标", Vector3(BX + 0.5, y, BZ1), Vector3(BX + 0.5, y, BZ0), 0.011)
	# ④ 作图半径: M → 对角 T
	_line("作图半径", Vector3(BX + 0.5, y, BZ1), Vector3(BX, y, BZ0), 0.008)
	# ⑤ 圆规弧: 圆心 M 半径 R, 从 T 扫到 (fx, BZ1)(经 z<BZ0 外侧鼓出)
	var c := Vector2(BX + 0.5, BZ1)
	var a0 := atan2(BZ0 - BZ1, BX - (BX + 0.5))   # 指向 T
	var segs := 28
	var prev := Vector2(BX, BZ0)
	for i: int in range(1, segs + 1):
		var t := float(i) / float(segs)
		var ang := lerpf(a0, 0.0, t)
		var p := c + Vector2(cos(ang), sin(ang)) * R
		_line("弧%d" % i, Vector3(prev.x, y, prev.y), Vector3(p.x, y, p.y), 0.012)
		prev = p
	# ⑥ φ 矩形右缘: (fx, BZ0)-(fx, BZ1)
	_line("phi矩形右缘", Vector3(fx, y, BZ0), Vector3(fx, y, BZ1), 0.017)
	# ⑦ φ 点(朱红)
	var sm := SphereMesh.new()
	sm.radius = 0.024
	sm.height = 0.048
	sm.material = MAT_POINT
	var dot := MeshInstance3D.new()
	dot.name = "phi点"
	dot.mesh = sm
	dot.position = Vector3(fx, 0.03, BZ1)
	_rig.add_child(dot)

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.name = "相机"
	_cam.far = 100.0
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	var p := Vector3(
		_target.x + _dist * cos(deg_to_rad(_pitch)) * sin(deg_to_rad(_yaw)),
		_target.y + _dist * sin(deg_to_rad(_pitch)),
		_target.z + _dist * cos(deg_to_rad(_pitch)) * cos(deg_to_rad(_yaw)))
	_cam.position = p
	_cam.look_at(_target, Vector3.UP)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			return
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			_dist = maxf(_dist - 0.25, 1.4)
			_apply_cam()
			return
		if event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			_dist = minf(_dist + 0.25, 7.0)
			_apply_cam()
			return
		return
	if event is InputEventMouseMotion and _dragging:
		_yaw = fmod(_yaw - event.relative.x * 0.3 + 720.0, 360.0)
		_pitch = clampf(_pitch + event.relative.y * 0.2, 5.0, 75.0)
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")
