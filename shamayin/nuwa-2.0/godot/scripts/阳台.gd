# 阳台.gd — 留白壳(2026-09-17 10:25 Casey 确认执行删除)
# ═══════════════════════════════════════════
# 山海景已按 Casey 要求删除(09:52 提出, 10:25 确认)
# 完整版保存在 git tag: v12-山海初成 (褐山三层+半透海+图纸几何全量)
# 恢复方式: git checkout v12-山海初成 -- shamayin/nuwa-2.0/godot/scripts/阳台.gd
# 现在: 空白世界, 只剩相机和天色——等下一个决定, 这个场景先安静待着
# ═══════════════════════════════════════════
extends Node3D

var _cam: Camera3D

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[阳台·留白] 景已删——完整山海版在 tag: v12-山海初成")
	_cam = Camera3D.new()
	_cam.name = "相机"
	_cam.position = Vector3(0, 30.0, 80.0)
	_cam.rotation_degrees = Vector3(-10.0, 0.0, 0.0)
	_cam.far = 3000.0
	add_child(_cam)
	_cam.make_current()
	DayNight.create_rig(self)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")
