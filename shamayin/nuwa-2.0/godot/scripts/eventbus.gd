# EventBus.gd — 全局单例: 事件总线(8-12 纪律: 状态变更方主动通知依赖方)
# 挂法: Autoload(名字=EventBus)
# 用法: EventBus.emit_signal("render_refresh") / EventBus.connect("render_refresh", Callable(self, "_on_refresh"))
# 迁移自 web 版事件总线契约——信号名与 web 版对齐, 将来对照验收
extends Node

# ── 世界状态信号(状态变更方主动发) ──
signal render_refresh          # 任何影响渲染的状态变了(热量/季节/昼夜参数)
signal scene_entered(scene_name)  # 场景切换完成(Game 发)
signal time_hour_changed(hour)    # 整点跳变(G2 昼夜系统发)
signal npc_talked(npc_id, node_id)  # NPC 对话发生(G5 用)
signal player_data_changed       # 玩家数据(契约/信物)变更
