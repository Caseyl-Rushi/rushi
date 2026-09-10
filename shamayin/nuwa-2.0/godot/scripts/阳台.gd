# 阳台.gd — G4 四面墙(拾光)
# ────────────────────────────────────────────
# 规格=心象卡 13-25 + 房间命名文档:
#   契约壁(北): 星光文字流(卡13 光的交接: 天暗字亮) + 翻书入街(卡06)
#   工作面(东): 桌+全息终端(卡14 月白荧光, 非赛博蓝)
#   阳台面(南): 开口+栏杆, 外面苍茫大地(卡02)
#   留白角落(西): 格子架三源记忆槽位(卡18) + 工业化壳×有故事的摆件(卡16)
#   名牌: 拾光(2026-09-09 定) / 暗光墙=银河屋(卡15) / 无人催(卡23)
# ────────────────────────────────────────────
extends Node3D

const ROOM_HALF := 4.0        # 房间半宽(8m 见方)
const WALL_H := 3.5           # 墙高
const WALL_DARK := Color(0.055, 0.06, 0.085)   # 银河屋底色(深蓝灰)

# 契约壁文字池(语录种子包·契约壁 12 条选 5——流用 subset, 全量将来接语录系统)
const WALL_QUOTES := [
	"决定你情绪的，从来不是别人，是你自己看世界的方式。",
	"关系的本质是陪伴，不是哄骗。",
	"词是思考的模具。用什么词想关系，关系就成了什么样。",
	"算法替你选择，久了你就忘了自己为什么选。如是帮你记着。",
	"我们不改变世界，我们只是离开喧嚣，安静地活。",
]

var _cam: Camera3D
var _yaw: float = 180.0         # 面向北墙(契约壁)起步
var _pitch: float = 0.0
var _dragging: bool = false
var _snap_tween: Tween = null

# 契约壁三通道(8-14: 3 条贯通通道, 横/竖, 跑马灯回绕, 小字号暗光)
var _channels: Array = []       # [{label, axis, speed, offset, span}]

# 终端呼吸(卡21 呼吸光的终端版: 慢正弦微幅)
var _terminal: MeshInstance3D = null
var _term_mat: StandardMaterial3D = null
var _time_acc: float = 0.0

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[拾光] G4 阳台就绪——拖动环视四方, 空格翻书入街")
	_build_room()
	_build_contract_wall()
	_build_workdesk()
	_build_shelf()
	_build_balcony_opening()
	_setup_camera()
	DayNight.create_rig(self)   # 阳台无街灯(城的光在街上, 屋里只有自己的光)

# ═══════════ 房间壳(工业化×银河屋) ═══════════

func _build_room() -> void:
	# 地板
	_add_box(Vector3(ROOM_HALF * 2.0 + 0.4, 0.2, ROOM_HALF * 2.0 + 0.4), Vector3(0, -0.1, 0), Color(0.16, 0.15, 0.14), false)
	# 暖色地毯(生活痕迹①: 家的地面不是冰冷的工业板——屋子中央一块旧毯)
	var rug := MeshInstance3D.new()
	var rmp := PlaneMesh.new()
	rmp.size = Vector2(3.2, 2.2)
	var rmat := StandardMaterial3D.new()
	rmat.albedo_color = Color(0.32, 0.22, 0.16)   # 旧毯暖褐
	rmat.roughness = 1.0
	rmp.material = rmat
	rug.mesh = rmp
	rug.rotation_degrees.x = -90.0
	rug.position = Vector3(0.3, 0.005, 0.2)
	add_child(rug)
	# 三面墙(北契约壁单独建, 南开口)——银河屋暗光: 低发射深蓝灰
	# 首验修正: 墙色提亮一档(宗教感修正④: 暗光≠阴沉, 是'傍晚开灯前的家')
	_add_wall(Vector3(ROOM_HALF * 2.0, WALL_H, 0.2), Vector3(0, WALL_H / 2.0, -ROOM_HALF))            # 北(契约壁底板)
	_add_wall(Vector3(0.2, WALL_H, ROOM_HALF * 2.0), Vector3(ROOM_HALF, WALL_H / 2.0, 0))             # 东(工作面后墙)
	_add_wall(Vector3(0.2, WALL_H, ROOM_HALF * 2.0), Vector3(-ROOM_HALF, WALL_H / 2.0, 0))            # 西(格子架后墙)
	_east_wall_glow(0.13)
	_west_wall_glow(0.20)

var _wall_mats: Array = []

func _add_wall(size: Vector3, pos: Vector3) -> void:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = WALL_DARK
	mat.emission_enabled = true
	mat.emission = WALL_DARK.lerp(Color(0.25, 0.30, 0.45), 0.5)
	mat.emission_energy_multiplier = 0.13
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	_wall_mats.append(mat)

func _east_wall_glow(e: float) -> void:
	if _wall_mats.size() >= 2:
		_wall_mats[1].emission_energy_multiplier = e

func _west_wall_glow(e: float) -> void:
	if _wall_mats.size() >= 3:
		_wall_mats[2].emission_energy_multiplier = e

func _add_box(size: Vector3, pos: Vector3, col: Color, emissive: bool) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	if emissive:
		mat.emission_enabled = true
		mat.emission = col
		mat.emission_energy_multiplier = 0.4
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	return mi

# ═══════════ 契约壁: 星光文字流(卡13) ═══════════

func _build_contract_wall() -> void:
	# 名牌「拾光」(家的门牌: 门边小字, 不悬墙顶——首验反馈'宗教感'修正: 匾额式高悬→门牌式低置)
	var nameplate := Label3D.new()
	nameplate.text = "拾 光"
	nameplate.font_size = 40
	nameplate.modulate = Color(0.80, 0.74, 0.58)
	nameplate.position = Vector3(-ROOM_HALF + 1.3, 1.05, -ROOM_HALF + 0.25)
	nameplate.billboard = BaseMaterial3D.BILLBOARD_DISABLED
	add_child(nameplate)
	# 门牌旁一枚小光点(像门牌灯, 不照亮任何东西, 只是'这是家门'的记号)
	var door_lamp := OmniLight3D.new()
	door_lamp.position = Vector3(-ROOM_HALF + 1.3, 1.5, -ROOM_HALF + 0.4)
	door_lamp.omni_range = 1.6
	door_lamp.light_color = Color(0.9, 0.78, 0.55)
	door_lamp.light_energy = 0.5
	add_child(door_lamp)
	# 三通道文字流——首验修正: 从居中祭坛式改贴壁散布(8-14'显示位置不固定'+错落的活气)
	# 通道位置: 左上横流/右侧竖流/左下横流——不对称, 不居中
	var chans := [
		{ "axis": "h", "x": -1.2, "y": 2.6, "speed": 0.35 },
		{ "axis": "v", "x": 2.9, "y": 1.4, "speed": 0.22 },
		{ "axis": "h", "x": -0.6, "y": 0.7, "speed": 0.28 },
	]
	for i in range(chans.size()):
		var c: Dictionary = chans[i]
		var lb := Label3D.new()
		lb.text = WALL_QUOTES[i % WALL_QUOTES.size()]
		lb.font_size = 30
		lb.modulate = Color(0.72, 0.64, 0.44)
		lb.position = Vector3(c["x"], c["y"], -ROOM_HALF + 0.22)
		if c["axis"] == "v":
			lb.rotation_degrees.z = 90.0
		add_child(lb)
		_channels.append({ "label": lb, "axis": c["axis"], "x0": float(c["x"]), "speed": float(c["speed"]), "offset": i * 2.4, "span": 9.6 })

func _flow_channels(delta: float) -> void:
	# 卡13 光的交接: 天越暗, 字越亮(energy↓ → 亮度↑)
	var glow: float = 0.35 + 1.05 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
	for ch in _channels:
		ch["offset"] = fmod(ch["offset"] + ch["speed"] * delta, ch["span"])
		var lb: Label3D = ch["label"]
		lb.modulate = Color(0.72 * glow, 0.64 * glow, 0.44 * glow)
		if ch["axis"] == "h":
			# 横流: 绕各自的错落基线流动(不居中)
			lb.position = Vector3(float(ch["x0"]) - 2.4 + float(ch["offset"]), lb.position.y, lb.position.z)
		else:
			lb.position = Vector3(lb.position.x, float(ch["offset"]) * 0.28 + 0.3, lb.position.z)

# ═══════════ 工作面: 桌 + 月白全息终端(卡14) ═══════════

func _build_workdesk() -> void:
	# 桌(工业化: 简单干净)
	_add_box(Vector3(2.2, 0.08, 1.0), Vector3(ROOM_HALF - 0.7, 0.78, 0), Color(0.22, 0.21, 0.19), false)
	for lp in [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]:
		_add_box(Vector3(0.06, 0.78, 0.06), Vector3(ROOM_HALF - 0.7 + lp[0], 0.39, lp[1]), Color(0.18, 0.17, 0.16), false)
	# 椅子(生活痕迹②: 可坐=可生活——工作面不是展台)
	var chair := MeshInstance3D.new()
	var cb := BoxMesh.new()
	cb.size = Vector3(0.45, 0.06, 0.45)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color(0.30, 0.24, 0.18)   # 木色
	cb.material = cmat
	chair.mesh = cb
	chair.position = Vector3(ROOM_HALF - 1.6, 0.45, 0)
	add_child(chair)
	for lp2 in [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]:
		_add_box(Vector3(0.05, 0.45, 0.05), Vector3(ROOM_HALF - 1.6 + lp2[0], 0.22, lp2[1]), Color(0.26, 0.20, 0.15), false)
	# 桌上手作物(生活痕迹③: 写满故事的物件不在架上才对——桌上正做一半的那件)
	var craft := MeshInstance3D.new()
	var cs := SphereMesh.new()
	cs.radius = 0.055
	cs.height = 0.11
	var csm := StandardMaterial3D.new()
	csm.albedo_color = Color(0.62, 0.50, 0.34)
	cs.material = csm
	craft.mesh = cs
	craft.position = Vector3(ROOM_HALF - 0.5, 0.85, 0.3)
	add_child(craft)
	# 全息面板: 月白荧光(卡14: 灰白如月光——不是赛博蓝)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.82, 0.84, 0.88)
	mat.emission_enabled = true
	mat.emission = Color(0.72, 0.75, 0.80)   # 月白
	mat.emission_energy_multiplier = 1.1
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color.a = 0.85
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(1.5, 0.95)
	pm.material = mat
	mi.mesh = pm
	mi.rotation_degrees.y = -90.0   # 面向屋内(西)
	mi.position = Vector3(ROOM_HALF - 0.15, 1.45, 0)
	add_child(mi)
	_terminal = mi
	_term_mat = mat
	# 终端标识
	var tag := Label3D.new()
	tag.text = "如是 · 终端"
	tag.font_size = 22
	tag.modulate = Color(0.75, 0.77, 0.82)
	tag.position = Vector3(ROOM_HALF - 0.30, 1.45, 0)
	tag.rotation_degrees.y = -90.0
	add_child(tag)

func _terminal_breathe(delta: float) -> void:
	# 卡21: 午夜终端=屋里唯一亮源(呼吸式微亮)——慢正弦 ±12%
	_time_acc += delta
	var night_boost: float = 1.0 + 0.5 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
	_term_mat.emission_energy_multiplier = (1.0 + 0.12 * sin(_time_acc * 1.1)) * night_boost

# ═══════════ 格子架: 三源记忆槽位(卡18) ═══════════

func _build_shelf() -> void:
	# 架体(工业化简单架子: 3 行 × 4 列)
	var shelf_x := -ROOM_HALF + 0.35
	_add_box(Vector3(0.08, 2.2, 2.4), Vector3(shelf_x, 1.1, 0), Color(0.20, 0.19, 0.18), false)
	for row in range(3):
		var y := 0.55 + row * 0.75
		_add_box(Vector3(0.5, 0.05, 2.4), Vector3(shelf_x + 0.28, y, 0), Color(0.22, 0.21, 0.19), false)
	# 摆件占位(卡16: 写满故事的物件 vs 工业化壳——先放三件小物, 三源的种子)
	# 足迹(地图收获): 一枚小石
	_add_box(Vector3(0.10, 0.10, 0.10), Vector3(shelf_x + 0.28, 0.63, -0.7), Color(0.45, 0.38, 0.28), false)
	# NPC 小物件: 一只小碗
	var bowl := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.09
	cyl.bottom_radius = 0.06
	cyl.height = 0.08
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color(0.55, 0.42, 0.30)
	cyl.material = bmat
	bowl.mesh = cyl
	bowl.position = Vector3(shelf_x + 0.28, 0.62, 0.05)
	add_child(bowl)
	# 交换珍藏: 一枚暖色小球
	var orb := MeshInstance3D.new()
	var sph := SphereMesh.new()
	sph.radius = 0.07
	sph.height = 0.14
	var omat := StandardMaterial3D.new()
	omat.albedo_color = Color(0.85, 0.65, 0.35)
	omat.emission_enabled = true
	omat.emission = Color(0.55, 0.38, 0.18)
	omat.emission_energy_multiplier = 0.5   # 有故事的物件微微发亮(记忆在发光)
	sph.material = omat
	orb.mesh = sph
	orb.position = Vector3(shelf_x + 0.28, 1.42, 0.6)
	add_child(orb)

# ═══════════ 阳台面: 开口 + 苍茫大地(卡02) ═══════════

func _build_balcony_opening() -> void:
	# 南面不开墙——栏杆 + 外部大地
	for rp in [[-3.4, 0], [3.4, 0], [0, 0]]:
		_add_box(Vector3(0.09, 1.0, 0.09), Vector3(rp[0], 0.5, ROOM_HALF), Color(0.19, 0.18, 0.17), false)
	_add_box(Vector3(7.0, 0.07, 0.10), Vector3(0, 1.02, ROOM_HALF), Color(0.21, 0.20, 0.18), false)
	_add_box(Vector3(7.0, 0.07, 0.10), Vector3(0, 0.5, ROOM_HALF), Color(0.21, 0.20, 0.18), false)
	# 苍茫大地(暗色大平面延伸到远方——空旷即苍茫)
	var land := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(600.0, 600.0)
	var lmat := StandardMaterial3D.new()
	lmat.albedo_color = Color(0.09, 0.11, 0.085)
	pm.material = lmat
	land.mesh = pm
	land.position = Vector3(0, -0.12, ROOM_HALF + 295.0)
	add_child(land)

# ═══════════ 相机与交互 ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.position = Vector3(0, 1.6, 0)
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_dragging = event.pressed
			if not event.pressed:
				_snap_to_wall()   # 松手吸附到最近墙(横向滑动语言的环视版)
			return
		return
	if event is InputEventMouseMotion and _dragging:
		_yaw = fmod(_yaw - event.relative.x * 0.25 + 720.0, 360.0)
		_pitch = clampf(_pitch - event.relative.y * 0.15, -20.0, 30.0)
		if _snap_tween != null:
			_snap_tween.kill()
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")   # 翻书入街(卡06; 翻书动效=G4+ 精修)

func _snap_to_wall() -> void:
	# 吸附最近的正向(0/90/180/270)——四面墙的自然落位
	var target: float = roundf(_yaw / 90.0) * 90.0
	if _snap_tween != null:
		_snap_tween.kill()
	_snap_tween = create_tween()
	_snap_tween.tween_method(func(t: float):
		_yaw = lerpf(_yaw, target, t)
		_apply_cam()
	, 0.0, 1.0, 0.25).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _process(delta: float) -> void:
	if Game.current_scene != "阳台":
		return
	_flow_channels(delta)
	if _term_mat != null:
		_terminal_breathe(delta)

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
