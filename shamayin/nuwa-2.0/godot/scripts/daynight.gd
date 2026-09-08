# DayNight.gd — 全局单例: 昼夜与四季(心象卡09)
# 真实时间驱动: 打开游戏那一刻, 天色=你所在的真实时刻
# 表现方式: 底色(天空+环境光) + 灯效(太阳弧线+街灯渐亮) + 四季色偏
# 挂法: Autoload(名字=DayNight)
# 调试(编辑器里选中场景树底部的 DayNight):
#   time_scale 拖到 3600 = 一分钟过完一天
#   hour_override 填 20.5 = 锁定在晚上八点半看夜景
extends Node

# ---- 调试旋钮(检查器直改, F5 生效) ----
@export var time_scale: float = 1.0        # 1.0=真实时间; 3600=分钟过一天
@export var use_real_clock: bool = true    # 启动时对齐真实时钟
@export var hour_override: float = -1.0    # >=0 时锁定时刻(调试夜景用)
@export var season_tint_on: bool = true    # 四季色偏开关
@export var lamp_threshold: float = 0.08   # 街灯渐亮阈值(太阳强度低于此值)

# ---- 对外只读状态(场景/其他系统查询) ----
var world_time: float = 0.5     # 0.0~1.0, 0=午夜 0.5=正午
var sky_color: Color = Color(0.7, 0.78, 0.86)
var energy: float = 1.0         # 太阳强度 0~1
var lamp_on: float = 0.0        # 街灯亮度 0~1
var season: int = 2             # 0春 1夏 2秋 3冬(默认秋=如是定调的沉稳)

# ---- 昼夜九键曲线(与试炼场/web 三方同源——一条曲线三个实现) ----
# [小时, 天空色, 太阳强度]: 午夜深蓝黑→黎明暗紫→朝霞→上午天青→正午亮白→午后暖白→黄昏暮色→入夜暗紫→午夜(闭合)
const SKY_KEYS := [
	[0.0,  Color(0.05, 0.05, 0.09), 0.00],
	[5.0,  Color(0.10, 0.08, 0.12), 0.05],
	[6.5,  Color(0.85, 0.55, 0.35), 0.35],
	[9.0,  Color(0.65, 0.75, 0.85), 0.90],
	[12.0, Color(0.72, 0.80, 0.88), 1.00],
	[16.5, Color(0.75, 0.70, 0.60), 0.85],
	[18.5, Color(0.90, 0.55, 0.30), 0.40],
	[20.0, Color(0.15, 0.10, 0.15), 0.08],
	[24.0, Color(0.05, 0.05, 0.09), 0.00],
]

# 四季色偏(对天色的微调量——不换曲线,只偏色温: 春嫩/夏暖/秋赭/冬冷)
const SEASON_TINT := [
	Color(0.00, 0.025, 0.000),   # 春: 微向嫩绿
	Color(0.025, 0.012, -0.012), # 夏: 微向暖亮
	Color(0.030, 0.010, -0.030), # 秋: 微向赭黄(如是沉稳调)
	Color(-0.020, -0.012, 0.030) # 冬: 微向冷灰
]
const SEASON_NAMES := ["春", "夏", "秋", "冬"]

# ---- 场景 rig(场景 _ready 调 create_rig; 场景销毁自动失效) ----
var _rig_env: WorldEnvironment = null
var _rig_sun: DirectionalLight3D = null
var _rig_lamps: Array = []

var _last_hour: int = -1

func _ready() -> void:
	# 四季判定: 真实日期(心象卡09: 真实时空——时间/季节都跟现实走)
	var dd: Dictionary = Time.get_date_dict_from_system()
	season = season_of(dd.get("month", 10))
	if use_real_clock:
		var td: Dictionary = Time.get_time_dict_from_system()
		world_time = (float(td.get("hour", 12)) + float(td.get("minute", 0)) / 60.0 + float(td.get("second", 0)) / 3600.0) / 24.0
	else:
		world_time = 0.5
	print("[DayNight] 就绪: ", SEASON_NAMES[season], " 季, 当前时刻 ", current_hour(), " 点, time_scale=", time_scale)

func season_of(month: int) -> int:
	if month >= 3 and month <= 5: return 0
	if month >= 6 and month <= 8: return 1
	if month >= 9 and month <= 11: return 2
	return 3   # 12/1/2 月

func current_hour() -> float:
	return world_time * 24.0

# 场景接入: 一行装好环境+太阳+街灯(场景销毁时 rig 随之消亡)
# lamp_positions: 可选灯位数组 [[x,y,z],...]——G3 街道沿河传灯位; 不传则无街灯
func create_rig(parent: Node3D, lamp_positions: Array = []) -> void:
	_rig_env = null
	_rig_sun = null
	_rig_lamps = []
	# 环境与底色
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	var we := WorldEnvironment.new()
	we.environment = env
	we.name = "DayNightEnv"
	parent.add_child(we)
	_rig_env = we
	# 太阳
	var sun := DirectionalLight3D.new()
	sun.name = "DayNightSun"
	sun.rotation_degrees = Vector3(-45, 30, 0)
	parent.add_child(sun)
	_rig_sun = sun
	# 街灯(仅在调用方传灯位时创建——G3 起灯位由场景决定)
	for lp in lamp_positions:
		var l := OmniLight3D.new()
		l.position = Vector3(lp[0], lp[1], lp[2])
		l.omni_range = 8.0
		l.light_color = Color(1.0, 0.80, 0.55)
		parent.add_child(l)
		_rig_lamps.append(l)

func _process(delta: float) -> void:
	# 时间推进(hour_override 锁定时不动)
	if hour_override < 0.0:
		world_time = fmod(world_time + delta * time_scale / 86400.0, 1.0)
	else:
		world_time = hour_override / 24.0
	_update_state()
	_apply_to_rig()
	# 整点信号(EventBus 纪律: 状态变更方主动通知)
	var h: int = int(current_hour())
	if h != _last_hour:
		_last_hour = h
		EventBus.time_hour_changed.emit(h)

func _update_state() -> void:
	var h := current_hour()
	# 九键插值
	var i: int = 0
	while i < SKY_KEYS.size() - 1 and h > float(SKY_KEYS[i + 1][0]):
		i += 1
	var k0: Array = SKY_KEYS[i]
	var k1: Array = SKY_KEYS[min(i + 1, SKY_KEYS.size() - 1)]
	var span: float = maxf(float(k1[0]) - float(k0[0]), 0.0001)
	var t: float = clampf((h - float(k0[0])) / span, 0.0, 1.0)
	var c0: Color = k0[1]
	var c1: Color = k1[1]
	sky_color = c0.lerp(c1, t)
	energy = lerpf(float(k0[2]), float(k1[2]), t)
	# 四季色偏
	if season_tint_on:
		sky_color = Color(
			clampf(sky_color.r + SEASON_TINT[season].r, 0.0, 1.0),
			clampf(sky_color.g + SEASON_TINT[season].g, 0.0, 1.0),
			clampf(sky_color.b + SEASON_TINT[season].b, 0.0, 1.0)
		)
	# 街灯: 天暗渐亮
	lamp_on = clampf((lamp_threshold - energy) / lamp_threshold, 0.0, 1.0)

func _apply_to_rig() -> void:
	if not is_instance_valid(_rig_env):
		return
	# 底色: 天空 + 环境光
	_rig_env.environment.background_color = sky_color
	_rig_env.environment.ambient_light_color = sky_color.lerp(Color.WHITE, 0.3)
	_rig_env.environment.ambient_light_energy = 0.25 + energy * 0.5
	# 太阳弧线(6 点升 18 点落)
	if is_instance_valid(_rig_sun):
		var day_angle: float = (current_hour() - 6.0) / 12.0 * PI
		_rig_sun.rotation_degrees = Vector3(-rad_to_deg(sin(day_angle)) * 70.0 - 10.0, 30.0, 0)
		_rig_sun.light_energy = maxf(energy, 0.0)
		_rig_sun.light_color = Color(1.0, 0.92, 0.8).lerp(Color(1.0, 0.55, 0.3), 1.0 - energy)
	# 街灯
	for l in _rig_lamps:
		if is_instance_valid(l):
			l.light_energy = lamp_on * 2.2
