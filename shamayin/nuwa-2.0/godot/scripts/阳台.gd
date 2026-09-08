# 阳台.gd — G1 骨架版: 环视占位 + 进街道入口
# G4 会重写为四面墙(契约壁/格子架/工作面/阳台面), 现在只要能站、能走
extends Node3D

func _ready() -> void:
	print("[阳台] G1 骨架就绪——按 空格 进街道(或右下按钮)")
	# 防旧场景残留相机驱动(卡死事故修复点): 本场景激活时置当前场景名
	Game.current_scene = "阳台"
	# 简单地面(占位)
	var g := CSGBox3D.new()
	g.size = Vector3(8, 0.2, 8)
	g.position = Vector3(0, -0.1, 0)
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.35, 0.30, 0.24)
	g.material = m
	add_child(g)
	# 相机
	var cam := Camera3D.new()
	cam.position = Vector3(0, 1.6, 3)
	add_child(cam)
	cam.make_current()
	# 方向光(占位)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-45, 30, 0)
	add_child(sun)
	# UI: 进街道按钮(G4 换成契约壁翻书过渡)
	var ui := CanvasLayer.new()
	var btn := Button.new()
	btn.text = "翻书入街(G4 换过渡)"
	btn.position = Vector2(40, 40)
	btn.pressed.connect(func(): Game.goto_scene("街道"))
	ui.add_child(btn)
	add_child(ui)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")

func _exit_tree() -> void:
	# 场景销毁时清信号连接(悬挂 emit 崩溃事故的修复纪律)
	EventBus.safe_disconnect_all(self)
