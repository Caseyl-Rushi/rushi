# Game.gd — 全局单例: 场景切换 + 全局状态
# 挂法: Autoload(project.godot [autoload] 段, 名字=Game)
# 职责: 阳台/街道/地图三场景切换(带过渡), 全局状态(当前场景名)
# v2 修复(卡死事故): ①切换加锁防连点 ②场景树暂停时也能过渡(输入清锁)
#   ③change_scene_to_file 改为手动释放旧场景——异步竞态(旧场景还在 _process 抢相机)是卡死主因
extends Node

# 当前场景名(只读用): "阳台" / "街道"
var current_scene: String = "阳台"

var _switching: bool = false    # 切换锁: 过渡期间忽略新的切换请求(防连点竞态)

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS   # 单例永活(场景暂停也能收输入)

func _unhandled_input(event: InputEvent) -> void:
	# 任何按键抬起都清切换锁——万一 tween 死锁, 玩家按任意键可自救
	if event is InputEventKey and not event.pressed:
		_switching = false

func goto_scene(scene_name: String) -> void:
	if _switching:
		return
	if scene_name == current_scene:
		return
	_switching = true
	current_scene = scene_name
	var path := "res://scenes/" + scene_name + ".tscn"
	# 渐黑(简单实现: 一层 CanvasLayer 遮罩, G4 升级为翻书过渡)
	var fade := CanvasLayer.new()
	fade.layer = 100   # 顶层
	var rect := ColorRect.new()
	rect.color = Color(0, 0, 0, 0)
	rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE   # 遮罩不挡输入
	fade.add_child(rect)
	add_child(fade)
	# 0.15s 淡入黑 → 手动切换(释放旧场景树, 消灭竞态) → 0.15s 淡出 → 解锁
	var tw := create_tween()
	tw.tween_property(rect, "color:a", 1.0, 0.15)
	tw.tween_callback(func(): _swap_scene(path))
	tw.tween_interval(0.05)   # 给新场景一帧 _ready 的喘息
	tw.tween_property(rect, "color:a", 0.0, 0.15)
	tw.tween_callback(func():
		fade.queue_free()
		_switching = false
	)

# 手动换场: 逐个释放当前场景的所有子节点, 再实例化新场景
# (change_scene_to_file 是"排队延迟换"——过渡期间新旧两棵树并存竞态, 卡死主因)
func _swap_scene(path: String) -> void:
	var tree := get_tree()
	var root := tree.root
	# 释放根下除单例/过渡层以外的所有场景(Autoload 挂在 root 下最前, 本单例除外)
	for child in root.get_children():
		if child == self:
			continue
		if child is CanvasLayer and child.layer == 100:
			continue   # 过渡遮罩留着
		child.queue_free()
	var ps: PackedScene = load(path)
	if ps == null:
		push_error("[Game] 场景加载失败: " + path)
		return
	var inst := ps.instantiate()
	root.add_child(inst)
	# 通知总线(安全版: 只发给活着的连接; scene_entered 在新场景 _ready 之后发,
	# 旧场景的连接已在 _swap_scene 释放前由 _exit_tree 清理——不再有悬挂 emit)
	await get_tree().process_frame   # 等新场景完整初始化一帧
	for node in EventBus._registry.keys():
		if not is_instance_valid(node):
			EventBus.safe_disconnect_all(node)
	EventBus.scene_entered.emit(current_scene)
