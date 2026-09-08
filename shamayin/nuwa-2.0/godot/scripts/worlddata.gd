# WorldData.gd — 全局单例: world.json 加载与查询(河站坐标系统)
# 挂法: Autoload(名字=WorldData)
# 数据源: res://data/world.json(web 版同源文件——一套数据两种投影, 引擎无关)
# 提供投影原语: dyAt(s) 河势摆动 / riverPoint(s) 河中心线点 / zones / nodes
extends Node

var data: Dictionary = {}
var _river_pts: Array = []       # [[lng,lat], ...] 59 点
var _dy: Array = []              # [[s, dy_km], ...] 河势剖面

func _ready() -> void:
	var f := FileAccess.open("res://data/world.json", FileAccess.READ)
	if f == null:
		push_error("[WorldData] world.json 加载失败——数据文件丢了, 场景会空")
		return
	var parsed = JSON.parse_string(f.get_as_text())
	if parsed == null or not parsed is Dictionary:
		push_error("[WorldData] world.json 解析失败")
		return
	data = parsed
	_river_pts = data.get("river", {}).get("centerline", [])
	_dy = data.get("river", {}).get("dyProfile", [])
	var zones: Array = data.get("zones", [])
	var nodes: Array = data.get("nodes", [])
	print("[WorldData] 就绪: 河 ", data.get("river", {}).get("lengthKm", "?"), "km, 区块 ", zones.size(), ", 金点 ", nodes.size(), ", 河中心线 ", _river_pts.size(), " 点")

# 河势摆动 dy(s): km 单位(线性插值, 与 web 版 dyAt 同算法)
func dy_at(s: float) -> float:
	if _dy.is_empty():
		return 0.0
	if s <= float(_dy[0][0]):
		return float(_dy[0][1])
	for i in range(1, _dy.size()):
		if s <= float(_dy[i][0]):
			var span: float = maxf(float(_dy[i][0]) - float(_dy[i - 1][0]), 0.000001)
			var t: float = (s - float(_dy[i - 1][0])) / span
			return float(_dy[i - 1][1]) + (float(_dy[i][1]) - float(_dy[i - 1][1])) * t
	return float(_dy[_dy.size() - 1][1])

# 河中心线取点(按 s 归一索引——web 版同款简化)
func river_point(s: float) -> Array:
	if _river_pts.is_empty():
		return [112.53, 37.86]
	var idx: int = clampi(int(round(s * (_river_pts.size() - 1))), 0, _river_pts.size() - 1)
	return _river_pts[idx]

func zones() -> Array:
	return data.get("zones", [])

func nodes() -> Array:
	return data.get("nodes", [])

func river_point_count() -> int:
	return _river_pts.size()

func river_length_km() -> float:
	return float(data.get("river", {}).get("lengthKm", 19.1))
