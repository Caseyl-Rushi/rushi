# 如是 · 街角试炼场 —— 主脚本
# ============================================================
# 这是"引擎决策·轨道B"的第一步: 用纯代码(零资产)在 Godot 4.6 里
# 搭一个能跑的街角, 验证三件事:
#   1. Godot 项目全文本工作流(git 可管, 如是可写可读)
#   2. 轨道相机(拖拽旋转/滚轮缩放)——未来街道的看的方式
#   3. 心象卡09: 昼夜由真实时间演绎, 表现=底色+灯效
#      (你深夜打开, 天就是深夜的天; 正午打开, 就是正午)
# 修订(v2): 修复两处 4.x 报错——鼠标速度无 .z / ui_zoom_* 非内置动作
# ============================================================
extends Node3D

# ---- 可调参数(都在这, Casey 改数字即改画面) ----
# 时间流速: 1.0=真实时间(1秒=1秒); 3600.0=1分钟过完一天(调试用)
@export var time_scale: float = 1.0
# 是否用真实系统时间作为起点(心象卡09: 真实时空演绎)
@export var use_real_clock: bool = true
# 街灯亮起的阈值(太阳强度低于此值, 灯渐亮)——"底色和灯效"的灯效半
@export var lamp_threshold: float = 0.05

# ---- 内部状态 ----
var world_time: float = 0.0        # 0.0~1.0, 0=午夜 0.5=正午
var sun: DirectionalLight3D
var _dragging: bool = false        # 左键按住=拖拽旋转
var sky_color: Color               # 当前底色(心象卡09: 表现方式是底色)

# ---- 昼夜曲线(心象卡09 的实现核心) ----
# 每个时刻: [小时, 天空色, 太阳强度]——底色+灯效两条线
# 色值与 integrated.html 的时段天空渐变同源(暖夜/晨曦/白昼/暮色)
var _sky_keys := [
	[0.0,  Color(0.05, 0.05, 0.09), 0.00],   # 午夜: 深蓝黑
	[5.0,  Color(0.10, 0.08, 0.12), 0.05],   # 黎明前: 暗紫
	[6.5,  Color(0.85, 0.55, 0.35), 0.35],   # 日出: 朝霞(卡01 霞光)
	[9.0,  Color(0.65, 0.75, 0.85), 0.90],   # 上午: 天青
	[12.0, Color(0.72, 0.80, 0.88), 1.00],   # 正午: 亮白
	[16.5, Color(0.75, 0.70, 0.60), 0.85],   # 午后: 暖白
	[18.5, Color(0.90, 0.55, 0.30), 0.40],   # 黄昏: 暮色(参考基调)
	[20.0, Color(0.15, 0.10, 0.15), 0.08],   # 入夜: 暗紫
	[24.0, Color(0.05, 0.05, 0.09), 0.00],   # 午夜(闭合曲线)
]

func _ready() -> void:
	_build_street_corner()
	_setup_camera_rig()
	_init_world_time()

# ================= 场景搭建(纯代码, 零资产) =================
func _build_street_corner() -> void:
	# -- 地面: 一块暖灰的街面 --
	var ground := CSGBox3D.new()
	ground.size = Vector3(30, 0.2, 30)
	ground.position = Vector3(0, -0.1, 0)
	var gmat := StandardMaterial3D.new()
	gmat.albedo_color = Color(0.42, 0.38, 0.33)   # 暖灰路面(街道感阶段 ROAD_C 同族)
	ground.material = gmat
	add_child(ground)

	# -- 沿街小屋一排(将来换 Kenney/混元件, 现在先用色块占位) --
	var house_colors := [
		Color(0.62, 0.48, 0.36),   # 府城 wash 同族暖褐
		Color(0.55, 0.44, 0.40),
		Color(0.48, 0.45, 0.38),
		Color(0.58, 0.42, 0.32),
	]
	for i in range(4):
		var house := CSGBox3D.new()
		house.size = Vector3(2.6, 2.2 + 0.3 * (i % 2), 2.4)
		house.position = Vector3(-4.5 + i * 3.0, house.size.y / 2.0, -4.0)
		var hmat := StandardMaterial3D.new()
		hmat.albedo_color = house_colors[i % house_colors.size()]
		house.material = hmat
		add_child(house)
		# 屋顶: 挑出一点的平顶檐口——"被小心对待过"从轮廓开始
		var roof := CSGBox3D.new()
		roof.size = Vector3(house.size.x + 0.4, 0.18, house.size.z + 0.4)
		roof.position = Vector3(house.position.x, house.size.y + 0.02, house.position.z)
		var rmat := StandardMaterial3D.new()
		rmat.albedo_color = Color(0.35, 0.26, 0.20)
		roof.material = rmat
		add_child(roof)

	# -- 两棵树(球+柱的极简形, 位置不对称=自然感) --
	for pos in [Vector3(3.5, 0, 2.0), Vector3(-6.0, 0, 1.5)]:
		var trunk := CSGCylinder3D.new()
		trunk.radius = 0.12
		trunk.height = 1.4
		trunk.position = Vector3(pos.x, 0.7, pos.z)
		var tmat := StandardMaterial3D.new()
		tmat.albedo_color = Color(0.30, 0.22, 0.15)
		trunk.material = tmat
		add_child(trunk)
		var crown := CSGSphere3D.new()
		crown.radius = 0.9
		crown.position = Vector3(pos.x, 1.9, pos.z)
		var cmat := StandardMaterial3D.new()
		cmat.albedo_color = Color(0.30, 0.42, 0.25)   # 微缩模型的绿
		crown.material = cmat
		add_child(crown)

	# -- 一盏路灯(灯效的主角) --
	var pole := CSGCylinder3D.new()
	pole.radius = 0.06
	pole.height = 2.8
	pole.position = Vector3(1.8, 1.4, 1.2)
	add_child(pole)
	var lamp_head := CSGSphere3D.new()
	lamp_head.radius = 0.18
	lamp_head.position = Vector3(1.8, 2.9, 1.2)
	var lmat := StandardMaterial3D.new()
	lmat.albedo_color = Color(1.0, 0.88, 0.6)
	lmat.emission_enabled = true
	lmat.emission = Color(1.0, 0.82, 0.5)      # 暖光(契约壁背光同族)
	lmat.emission_energy_multiplier = 2.0
	lamp_head.material = lmat
	add_child(lamp_head)
	# 灯的真实光源(OmniLight)——夜里渐亮
	var lamp_light := OmniLight3D.new()
	lamp_light.name = "LampLight"
	lamp_light.position = Vector3(1.8, 2.85, 1.2)
	lamp_light.omni_range = 6.0
	lamp_light.light_color = Color(1.0, 0.80, 0.55)
	lamp_light.light_energy = 0.0              # 白天不亮, 夜里渐亮
	add_child(lamp_light)

	# -- 太阳(直射光) --
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-45, 30, 0)
	sun.light_energy = 1.0
	add_child(sun)

	# -- 环境与天(底色的另一半: WorldEnvironment) --
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.5, 0.5, 0.55)
	env.ambient_light_energy = 0.6
	var we := WorldEnvironment.new()
	we.environment = env
	we.name = "WorldEnv"
	add_child(we)

# ================= 相机与输入(轨道式: 拖拽旋转/滚轮缩放) =================
# v2 修订: 缩放改走 _unhandled_input 的滚轮事件(不再用不存在的 ui_zoom_* 动作);
#          拖拽改用事件增量(不再读鼠标速度的 .z——Vector2 根本没有 z)
func _setup_camera_rig() -> void:
	var cam := Camera3D.new()
	cam.position = Vector3(0, 5.5, 9.0)       # 初始: 街角斜上方
	add_child(cam)
	cam.make_current()
	# 轨道参数存在 meta 里: 距离/水平角/俯仰角
	set_meta("cam_dist", 10.5)
	set_meta("cam_yaw", 0.5)
	set_meta("cam_pitch", 0.42)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed            # 按下/抬起
			return
		if event.pressed:
			# 滚轮=缩放(一格 1.2, 限 3~30)
			if event.button_index == MOUSE_BUTTON_WHEEL_UP:
				set_meta("cam_dist", clampf(float(get_meta("cam_dist")) - 1.2, 3.0, 30.0))
			elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				set_meta("cam_dist", clampf(float(get_meta("cam_dist")) + 1.2, 3.0, 30.0))
		return
	if event is InputEventMouseMotion and _dragging:
		# 拖拽=旋转(增量来自事件本身, 平滑可靠)
		var yaw: float = float(get_meta("cam_yaw")) - event.relative.x * 0.005
		var pitch: float = clampf(float(get_meta("cam_pitch")) + event.relative.y * 0.005, 0.08, 1.35)
		set_meta("cam_yaw", yaw)
		set_meta("cam_pitch", pitch)

func _process(delta: float) -> void:
	# -- 时间推进: 心象卡09 --
	world_time = fmod(world_time + delta * time_scale / 86400.0, 1.0)
	_apply_daylight()
	_orbit_camera()

# ================= 昼夜系统(底色+灯效) =================
func _hour() -> float:
	return world_time * 24.0

func _apply_daylight() -> void:
	var h := _hour()
	# 在曲线键之间插值: 找到 h 所在区间, lerp 天色与强度
	var i := 0
	while i < _sky_keys.size() - 1 and h > _sky_keys[i + 1][0]:
		i += 1
	var k0: Array = _sky_keys[i]
	var k1: Array = _sky_keys[min(i + 1, _sky_keys.size() - 1)]
	var span: float = max(float(k1[0]) - float(k0[0]), 0.0001)
	var t: float = clampf((h - float(k0[0])) / span, 0.0, 1.0)
	var c0: Color = k0[1]
	var c1: Color = k1[1]
	sky_color = c0.lerp(c1, t)
	var energy: float = lerpf(float(k0[2]), float(k1[2]), t)

	# 底色: 天空背景 + 环境光
	var we: WorldEnvironment = get_node("WorldEnv")
	we.environment.background_color = sky_color
	we.environment.ambient_light_color = sky_color.lerp(Color.WHITE, 0.3)
	we.environment.ambient_light_energy = 0.25 + energy * 0.5

	# 灯效: 太阳高度角随时刻转(东升西落的简化弧线)
	var day_angle: float = (h - 6.0) / 12.0 * PI          # 6点升起 18点落下
	sun.rotation_degrees = Vector3(-rad_to_deg(sin(day_angle)) * 70.0 - 10.0, 30.0, 0)
	sun.light_energy = maxf(energy, 0.0)
	sun.light_color = Color(1.0, 0.92, 0.8).lerp(Color(1.0, 0.55, 0.3), 1.0 - energy)  # 低角度偏暖

	# 街灯: 太阳弱于阈值时渐亮(夜里是灯的世界)
	var lamp_on: float = clampf((lamp_threshold - energy) / lamp_threshold, 0.0, 1.0)
	var lamp := get_node_or_null("LampLight")
	if lamp:
		lamp.light_energy = lamp_on * 2.2

# ================= 轨道相机应用(每帧从 meta 读参数摆机位) =================
func _orbit_camera() -> void:
	var dist: float = float(get_meta("cam_dist"))
	var yaw: float = float(get_meta("cam_yaw"))
	var pitch: float = float(get_meta("cam_pitch"))
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	# 球坐标→位置(绕原点看街角)
	var cam_pos := Vector3(
		dist * cos(pitch) * sin(yaw),
		dist * sin(pitch),
		dist * cos(pitch) * cos(yaw)
	)
	cam.position = cam_pos
	cam.look_at(Vector3.ZERO, Vector3.UP)

# ================= 真实时钟起点 =================
func _init_world_time() -> void:
	if use_real_clock:
		# Time.get_time_dict_from_system(): 真实系统时间(心象卡09: 真实时空演绎)
		var td: Dictionary = Time.get_time_dict_from_system()
		var hour: float = float(td.hour) + float(td.minute) / 60.0 + float(td.second) / 3600.0
		world_time = hour / 24.0
	else:
		world_time = 0.5   # 正午
	_apply_daylight()
