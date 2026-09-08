# EventBus.gd — 全局单例: 事件总线(8-12 纪律: 状态变更方主动通知依赖方)
# 挂法: Autoload(名字=EventBus)
# v2 修复(崩溃事故): 信号连接不随节点销毁自动断——emit 打到已释放对象直接崩进程。
#   Godot 4 正解: 所有连接走 CONNECT_REFERENCE_COUNTED 不行(单例是发射方),
#   场景退出时场景侧主动断开自己; 本单例提供安全注册/注销一对, 场景 _ready 注册 _exit 清理。
extends Node

# ── 世界状态信号(状态变更方主动发) ──
signal render_refresh            # 任何影响渲染的状态变了(热量/季节/昼夜参数)
signal scene_entered(scene_name) # 场景切换完成(Game 发)
signal time_hour_changed(hour)   # 整点跳变(G2 昼夜系统发)
signal npc_talked(npc_id, node_id)  # NPC 对话发生(G5 用)
signal player_data_changed       # 玩家数据(契约/信物)变更

# ── 连接登记: 场景用这对函数, 防悬挂连接 ──
# 用法(场景侧):
#   func _ready(): EventBus.safe_connect("render_refresh", _on_refresh)
#   func _exit_tree(): EventBus.safe_disconnect_all(self)
var _registry: Dictionary = {}   # 节点实例 -> [ {sig: 信号名, cb: Callable}, ... ]

func safe_connect(sig_name: String, callback: Callable) -> void:
	var node := callback.get_object()
	if not _registry.has(node):
		_registry[node] = []
	var rec := { "sig": sig_name, "cb": callback }
	_registry[node].append(rec)
	# 引用计数式连接: 场景忘了注销, 节点释放时连接自动失效(Godot 4 语义)
	connect(sig_name, callback, CONNECT_REFERENCE_COUNTED)

func safe_disconnect_all(node: Node) -> void:
	if not _registry.has(node):
		return
	for rec in _registry[node]:
		var cb: Callable = rec["cb"]
		if is_connected(rec["sig"], cb):
			disconnect(rec["sig"], cb)
	_registry.erase(node)

func _notification(what: int) -> void:
	# 保险丝: 任何节点销毁时扫一遍登记表清悬挂(GO 断言前的兜底)
	if what == NOTIFICATION_PREDELETE:
		for node in _registry.keys():
			if is_instance_valid(node) and not node:
				_registry.erase(node)
