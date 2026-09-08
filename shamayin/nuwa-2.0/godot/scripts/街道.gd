# 街道.gd — G1 骨架版: Kenney 建筑沿街 + 轨道相机 + 返回阳台
# G3 会重写为河轴长卷(world.json 投影), 现在验证: 资产能进、相机能转、场景能回
extends Node3D

const LAYOUT := [
	# [文件名, x, z, 旋转°, (可选)缩放]——与轨道A同摆位(对照验收用)
	["building-a.glb", -4.5, -4.2, 0, 1.0],
	["building-b.glb", -1.2, -4.4, 4, 1.0],
	["building-c.glb", 2.1, -4.2, -3, 1.0],
	["building-d.glb", 5.6, -4.5, 6, 1.0],
	["low-detail-building-a.glb", -6.8, 1.8, 12, 1.0],
	["low-detail-building-b.glb", 7.4, 1.2, -8, 1.0],
	["low-detail-building-c.glb", 3.9, 2.6, 30, 1.0],
	["detail-awning.glb", -1.2, -2.2, 0, 1.4],
	["detail-awning-wide.glb", 2.1, -2.2, 0, 1.4],
	["detail-parasol-a.glb", 0.8, 2.2, 0, 1.2],
	["detail-parasol-b.glb", -3.6, 2.4, 20, 1.2],
]

var _dist: float = 14.0
var _yaw: float = 0.6
var _pitch: float = 0.38
var _dragging: bool = false

func _ready() -> void:
	print("[街道] G1 骨架就绪——Kenney 11 件, 拖拽旋转/滚轮缩放/空格回阳台")
	# 地面
	var g := CSGBox3D.new()
	g.size = Vector3(30, 0.2, 30)
	g.position = Vector3(0, -0.1, 0)
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.42, 0.38, 0.33)
	g.material = m
	add_child(g)
	# Kenney 资产(GLB 直接 load——Godot 原生吃 glTF, 贴图 colormap.png 同目录自动解析)
	for item in LAYOUT:
		var name: String = item[0]
		var loader := GLTFDocument.new()
		var state := GLTFState.new()
		var err := loader.append_from_file("res://assets/components/" + name, state)
		if err != OK:
			push_warning("[街道] 资产加载失败: " + name)
			continue
		var obj: Node3D = loader.generate_scene(state)
		obj.position = Vector3(item[1], 0.0, item[2])
		obj.rotation_degrees.y = item[3]
		if item[4] != 1.0:
			obj.scale = Vector3.ONE * item[4]
		add_child(obj)
	# 相机
	var cam := Camera3D.new()
	add_child(cam)
	cam.make_current()
	# 光(占位——G2 换昼夜系统): Godot 无 HemisphereLight3D(three.js 概念),
	# 半球环境光用 WorldEnvironment 的 ambient 承担
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-45, 30, 0)
	add_child(sun)
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.55, 0.53, 0.5)
	env.ambient_light_energy = 0.7
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	# UI
	var ui := CanvasLayer.new()
	var btn := Button.new()
	btn.text = "回阳台"
	btn.position = Vector2(40, 40)
	btn.pressed.connect(func(): Game.goto_scene("阳台"))
	ui.add_child(btn)
	add_child(ui)
	# WorldData 就绪自检(G1 验收点之一: 数据层通)
	print("[街道] WorldData: 河=", WorldData.river_length_km(), "km 区块=", WorldData.zones().size(), " 金点=", WorldData.nodes().size())

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			return
		if event.pressed:
			if event.button_index == MOUSE_BUTTON_WHEEL_UP:
				_dist = clampf(_dist - 1.2, 3.0, 30.0)
			elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				_dist = clampf(_dist + 1.2, 3.0, 30.0)
		return
	if event is InputEventMouseMotion and _dragging:
		_yaw -= event.relative.x * 0.005
		_pitch = clampf(_pitch + event.relative.y * 0.005, 0.08, 1.35)
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("阳台")

func _exit_tree() -> void:
	# 场景销毁时清信号连接(悬挂 emit 崩溃事故的修复纪律)
	EventBus.safe_disconnect_all(self)

func _process(_delta: float) -> void:
	# 只有当前场景才驱动相机(防新旧场景竞态抢相机——卡死事故修复点)
	if Game.current_scene != "街道":
		return
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	cam.position = Vector3(
		_dist * cos(_pitch) * sin(_yaw),
		_dist * sin(_pitch),
		_dist * cos(_pitch) * cos(_yaw)
	)
	cam.look_at(Vector3.ZERO, Vector3.UP)
