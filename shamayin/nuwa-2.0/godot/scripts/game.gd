# Game.gd — 全局单例: 场景切换 + 全局状态
# v3 修复(连环崩溃真凶): 旧版释放"root 下除自己外的所有子节点"——
#   把 Autoload 单例(EventBus/WorldData)也杀了! 单例也是 root 的孩子。
#   症状链: 第一次换场后单例变尸体 → 任何触发 emit/访问都崩。
#   正解: 用 get_tree().current_scene 精确释放"当前场景", 单例永不清。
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
	# 0.15s 淡入黑 → 只换场景(不碰单例) → 0.15s 淡出 → 解锁
	var tw := create_tween()
	tw.tween_property(rect, "color:a", 1.0, 0.15)
	tw.tween_callback(func(): _swap_scene(path))
	tw.tween_interval(0.05)   # 给新场景一帧 _ready 的喘息
	tw.tween_property(rect, "color:a", 0.0, 0.15)
	tw.tween_callback(func():
		fade.queue_free()
		_switching = false
	)

# 精确换场: 只释放当前场景节点(v3——单例是 root 的孩子但绝不能碰)
func _swap_scene(path: String) -> void:
	var tree := get_tree()
	var old := tree.current_scene
	if old != null:
		old.queue_free()          # 只杀场景, Autoload(EventBus/WorldData/Game)全保
	var ps: PackedScene = load(path)
	if ps == null:
		push_error("[Game] 场景加载失败: " + path)
		return
	var inst := ps.instantiate()
	tree.root.add_child(inst)
	tree.current_scene = inst     # 挂上"当前场景"标记, 下次换场由它被释放
	EventBus.scene_entered.emit(current_scene)
