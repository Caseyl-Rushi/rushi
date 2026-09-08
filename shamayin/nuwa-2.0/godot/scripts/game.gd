# Game.gd — 全局单例: 场景切换 + 全局状态
# 挂法: Autoload(project.godot [autoload] 段, 名字=Game)
# 职责: 阳台/街道/地图三场景切换(带过渡), 全局状态(当前场景名)
extends Node

# 当前场景名(只读用): "阳台" / "街道"
var current_scene: String = "阳台"

# 切换场景(带 0.3s 渐黑过渡——切换要像翻书, 不像断电)
func goto_scene(scene_name: String) -> void:
	current_scene = scene_name
	var path := "res://scenes/" + scene_name + ".tscn"
	# 渐黑(简单实现: 一层 CanvasLayer 遮罩, G4 升级为翻书过渡)
	var fade := CanvasLayer.new()
	var rect := ColorRect.new()
	rect.color = Color(0, 0, 0, 0)
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	fade.add_child(rect)
	add_child(fade)
	# 0.15s 淡入黑 → 切场景 → 0.15s 淡出
	var tw := create_tween()
	tw.tween_property(rect, "color:a", 1.0, 0.15)
	tw.tween_callback(func(): get_tree().change_scene_to_file(path))
	tw.tween_property(rect, "color:a", 0.0, 0.15)
	tw.tween_callback(func(): fade.queue_free())
