# 阳台.gd — G4 v6 拾光·形体重生（2026-09-14 卡27-32 全落地）
# ────────────────────────────────────────────
# 形体: 北低(3.4m 温馨生活面) → 南高(7.8m) → 尖角刺天(10.0m)
#       15×11m 平面; 梯形侧墙(SurfaceTool); 斜顶一体; 南面通高幕墙
# 卡27: 通顶格子架(西墙南段高区, 5.2m, 记忆的锚)
# 卡29: 顶分段——北段厚重(融山体), 南段轻透(融天空), 尖角刺向时间海
# 卡30: 墙复合内容(重点是主不是全部)
# 卡32: 屋子的形状=情绪的形状(前章高冷后章低暖)
# ────────────────────────────────────────────
extends Node3D

const HALF_W := 7.5     # 东西宽 15m
const HALF_D := 5.5     # 南北深 11m
const H_N := 3.4        # 北墙高(压低·温馨)
const H_S := 7.8        # 南端高(展开·张力)
const SPIKE_H := 10.2   # 尖角顶高(刺天)
const DECK_D := 2.4     # 户外平台深

const WALL_BASE := Color(0.135, 0.145, 0.22)
const CEIL_BASE := Color(0.10, 0.11, 0.18)
const FLOOR_BASE := Color(0.16, 0.155, 0.19)
const GLOW_C := Color(0.30, 0.34, 0.52)

const WALL_QUOTES := [
	"决定你情绪的，从来不是别人，是你自己看世界的方式。",
	"关系的本质是陪伴，不是哄骗。",
	"词是思考的模具。用什么词想关系，关系就成了什么样。",
	"算法替你选择，久了你就忘了自己为什么选。如是帮你记着。",
	"我们不改变世界，我们只是离开喧嚣，安静地活。",
]

var _cam: Camera3D
var _cam_pos := Vector3(0, 1.6, 1.5)   # 相机位置(自由行走: WASD)
var _yaw: float = 180.0
var _pitch: float = 0.0
var _dragging: bool = false
var _snap_tween: Tween = null

var _channels: Array = []
var _terminal: MeshInstance3D = null
var _term_mat: StandardMaterial3D = null
var _lamp_mat: StandardMaterial3D = null
var _fire_light: OmniLight3D = null
var _gem_mat: StandardMaterial3D = null      # 皇冠明珠(卡33)
var _shaft_light: OmniLight3D = null        # 折光柱光源
var _beam_mesh: MeshInstance3D = null       # 折光柱面
var _rainbow_mat: StandardMaterial3D = null # 晨昏彩虹
var _time_acc: float = 0.0

@export var density: int = 0   # 0=素 / 1=居 / 2=丰

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[拾光] v6 形体重生——北低南高, 尖角刺天, 15×11")
	_build_shell()
	_build_roof()
	_build_spike()
	_build_contract_wall()
	_build_workzone()
	if density >= 1:
		_build_shelf_tower()
	_build_living_zones()
	_build_glass_wall()
	_build_balcony_deck()
	_setup_camera()
	DayNight.create_rig(self)

# ═══════════ 形体壳: 地板/北墙/梯形侧墙(SurfaceTool) ═══════════

func _glow_mat(base: Color, glow: Color, strength: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = base
	m.emission_enabled = true
	m.emission = glow
	m.emission_energy_multiplier = strength
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED   # 微发光壳不吃光, 自发
	m.cull_mode = BaseMaterial3D.CULL_DISABLED               # 双面(梯形片从内外都可见)
	return m

# 四边形面片(两三角): a,b,c,d 逆时针环
func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	st.add_vertex(a); st.add_vertex(b); st.add_vertex(c)
	st.add_vertex(a); st.add_vertex(c); st.add_vertex(d)

func _build_shell() -> void:
	# 地板(发光面板, Box 保留厚度感)
	var floor_m := MeshInstance3D.new()
	var fb := BoxMesh.new()
	fb.size = Vector3(HALF_W * 2.0 + 0.4, 0.2, HALF_D * 2.0 + 0.4)
	fb.material = _glow_mat(FLOOR_BASE, Color(0.28, 0.27, 0.34), 0.28)
	floor_m.mesh = fb
	floor_m.position = Vector3(0, -0.1, 0)
	add_child(floor_m)
	# 北墙(契约壁, 3.4 压低)
	var north := MeshInstance3D.new()
	var nb := BoxMesh.new()
	nb.size = Vector3(HALF_W * 2.0, H_N, 0.2)
	nb.material = _glow_mat(WALL_BASE, Color(0.34, 0.38, 0.56), 0.42)
	north.mesh = nb
	north.position = Vector3(0, H_N / 2.0, -HALF_D)
	add_child(north)
	# 东西梯形侧墙(北低南高——屋子的形状=情绪的形状)
	for side: float in [-1.0, 1.0]:
		var x := side * HALF_W
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var glow := 0.34 if side > 0 else 0.38
		st.set_material(_glow_mat(WALL_BASE, Color(0.32, 0.35, 0.52), glow))
		# 梯形: 底边从北到南, 顶边从北(h_n)到南(h_s)
		_quad(st, Vector3(x, 0, -HALF_D), Vector3(x, H_N, -HALF_D), Vector3(x, H_S, HALF_D), Vector3(x, 0, HALF_D))
		var mm := MeshInstance3D.new()
		mm.mesh = st.commit()
		add_child(mm)

# ═══════════ 屋顶: 斜板(北厚重→南轻透) + 北段厚顶 ═══════════

func _build_roof() -> void:
	# 北段厚顶(卡29: 融山体的厚重后身)——北墙内 2.2m 一块平顶
	var back := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(HALF_W * 2.0 + 0.4, 0.35, 2.2)
	bb.material = _glow_mat(CEIL_BASE, GLOW_C, 0.55)
	back.mesh = bb
	back.position = Vector3(0, H_N + 0.17, -HALF_D + 1.1)
	add_child(back)
	# 主斜顶: 从北(H_N+2.2m 处上沿)升到南(H_S)——四块拼出天窗塔洞口(z 3.6~5.6, x -2.3~2.3)
	# (15:16 修正: 屋顶开洞——天窗塔从洞里长出来, 室内仰望可见)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_material(_glow_mat(CEIL_BASE, GLOW_C, 0.40))
	var hl := -2.3   # 洞左(x)
	var hr := 2.3    # 洞右(x)
	# 北条(x 全宽, z -3.3~3.6)
	_quad(st,
		Vector3(-HALF_W, H_N + 0.3, -HALF_D + 2.2), Vector3(HALF_W, H_N + 0.3, -HALF_D + 2.2),
		Vector3(HALF_W, _roof_y(3.6), 3.6), Vector3(-HALF_W, _roof_y(3.6), 3.6))
	# 南条(x 全宽, z 5.4~5.5 收边条)
	_quad(st,
		Vector3(-HALF_W, _roof_y(5.4), 5.4), Vector3(HALF_W, _roof_y(5.4), 5.4),
		Vector3(HALF_W, H_S, HALF_D), Vector3(-HALF_W, H_S, HALF_D))
	# 西条(x -7.5~-2.3, z 3.6~5.4)
	_quad(st,
		Vector3(-HALF_W, _roof_y(3.6), 3.6), Vector3(hl, _roof_y(3.6), 3.6),
		Vector3(hl, _roof_y(5.4), 5.4), Vector3(-HALF_W, _roof_y(5.4), 5.4))
	# 东条(x 2.3~7.5, z 3.6~5.4)
	_quad(st,
		Vector3(hr, _roof_y(3.6), 3.6), Vector3(HALF_W, _roof_y(3.6), 3.6),
		Vector3(HALF_W, _roof_y(5.4), 5.4), Vector3(hr, _roof_y(5.4), 5.4))
	var mm := MeshInstance3D.new()
	mm.mesh = st.commit()
	add_child(mm)
	# 天窗(睡眠角上方, 西北——躺在榻上看见银河): 斜顶西段开洞不好切, 用"夜空片"贴在斜顶下方
	var sky := MeshInstance3D.new()
	var sp := PlaneMesh.new()
	sp.size = Vector2(2.6, 2.2)
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0.05, 0.06, 0.12)
	sm.emission_enabled = true
	sm.emission = Color(0.10, 0.13, 0.26)
	sm.emission_energy_multiplier = 0.9
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.cull_mode = BaseMaterial3D.CULL_DISABLED
	sp.material = sm
	sky.mesh = sp
	# 贴合斜面: 西北段斜顶倾角 atan((H_S-H_N)/11≈0.4rad) 附近, 取局部高度
	var tz := -3.4
	var th := H_N + 0.3 + (tz - (-HALF_D + 2.2)) / (HALF_D * 2.0 - 2.2) * (H_S - H_N) * 0.55
	sky.rotation_degrees.x = -68.0   # 近乎贴合斜顶
	sky.position = Vector3(-4.2, th + 0.1, tz)
	add_child(sky)
	# 星点(12 粒月白, 确定性散布)
	var rng := 17
	for i in range(12):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var sx := -4.2 + float(rng % 220) / 100.0 - 1.1
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var sz := tz + float(rng % 180) / 100.0 - 0.9
		var star := MeshInstance3D.new()
		var ss := SphereMesh.new()
		ss.radius = 0.016 + float(i % 3) * 0.004
		ss.height = 0.06
		var stm := StandardMaterial3D.new()
		stm.albedo_color = Color(0.84, 0.88, 0.92)
		stm.emission_enabled = true
		stm.emission = Color(0.84, 0.90, 0.94)
		stm.emission_energy_multiplier = 1.3
		stm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		ss.material = stm
		star.mesh = ss
		star.position = Vector3(sx, th + 0.05, sz)
		add_child(star)

# ═══════════ 尖角: 刺向天空(卡32) ═══════════

# 天窗塔 v3 函数段(三棱柱皇冠明珠+折光柱+晨昏彩虹)——替换 _build_spike 到 _roof_y 前
func _build_spike() -> void:
	# 天窗塔 v3(卡33: 皇冠明珠——塔顶三棱柱 + 折光柱 + 晨昏彩虹)
	# 塔身: 四坡方塔(穿屋面, 底 5.9 屋内可见)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_material(_glow_mat(WALL_BASE, Color(0.36, 0.40, 0.58), 0.46))
	var w := 2.25
	var y_bottom := 6.9
	var y1 := 8.2
	var b1 := Vector3(-w, y_bottom, 3.65)
	var b2 := Vector3(w, y_bottom, 3.65)
	var b3 := Vector3(w, y_bottom, 5.35)
	var b4 := Vector3(-w, y_bottom, 5.35)
	var t1 := Vector3(-w, y1, 4.35)
	var t2 := Vector3(w, y1, 4.35)
	var t3 := Vector3(w, y1, 4.85)
	var t4 := Vector3(-w, y1, 4.85)
	st.add_vertex(b1); st.add_vertex(b2); st.add_vertex(t2)
	st.add_vertex(b1); st.add_vertex(t2); st.add_vertex(t1)
	st.add_vertex(b2); st.add_vertex(b3); st.add_vertex(t3)
	st.add_vertex(b2); st.add_vertex(t3); st.add_vertex(t2)
	st.add_vertex(b3); st.add_vertex(b4); st.add_vertex(t4)
	st.add_vertex(b3); st.add_vertex(t4); st.add_vertex(t3)
	st.add_vertex(b4); st.add_vertex(b1); st.add_vertex(t1)
	st.add_vertex(b4); st.add_vertex(t1); st.add_vertex(t4)
	var mm := MeshInstance3D.new()
	mm.mesh = st.commit()
	add_child(mm)
	# ── 皇冠明珠: 塔顶横置三棱柱(卡33) ──
	# 横置三棱柱: 轴向沿 x, 截面为 z-y 平面的三角形(脊线朝上)
	var st2 := SurfaceTool.new()
	st2.begin(Mesh.PRIMITIVE_TRIANGLES)
	var gem := _glow_mat(Color(0.16, 0.17, 0.24), Color(0.55, 0.62, 0.80), 0.85)
	gem.metallic = 0.0
	gem.roughness = 0.08
	gem.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	gem.albedo_color.a = 0.55
	gem.cull_mode = BaseMaterial3D.CULL_DISABLED
	st2.set_material(gem)
	var gx := 1.7          # 棱柱半长(x)
	var gz0 := 4.25        # 三角底边(z)
	var gz1 := 5.05
	var gy := y1 + 0.85    # 脊顶(尖端朝上)
	# 三棱柱三个矩形侧面 × 2 端面三角
	# 底边两点起: A(z=gz0, y=y1+0.06), B(z=gz1, y=y1+0.06), C(脊: z=4.65, y=gy)
	for side: float in [-1.0, 1.0]:
		var ex := side * gx
		var A := Vector3(ex, y1 + 0.06, gz0)
		var B := Vector3(ex, y1 + 0.06, gz1)
		var C := Vector3(ex, gy, 4.65)
		st2.add_vertex(A); st2.add_vertex(B); st2.add_vertex(C)
	# 三个纵长矩形面(两端的 A-B-C 各连)
	var A0 := Vector3(-gx, y1 + 0.06, gz0)
	var B0 := Vector3(-gx, y1 + 0.06, gz1)
	var C0 := Vector3(-gx, gy, 4.65)
	var A1 := Vector3(gx, y1 + 0.06, gz0)
	var B1 := Vector3(gx, y1 + 0.06, gz1)
	var C1 := Vector3(gx, gy, 4.65)
	st2.add_vertex(A0); st2.add_vertex(B0); st2.add_vertex(B1)
	st2.add_vertex(A0); st2.add_vertex(B1); st2.add_vertex(A1)
	st2.add_vertex(B0); st2.add_vertex(C0); st2.add_vertex(C1)
	st2.add_vertex(B0); st2.add_vertex(C1); st2.add_vertex(B1)
	st2.add_vertex(C0); st2.add_vertex(A0); st2.add_vertex(A1)
	st2.add_vertex(C0); st2.add_vertex(A1); st2.add_vertex(C1)
	var gem_m := MeshInstance3D.new()
	gem_m.mesh = st2.commit()
	add_child(gem_m)
	_gem_mat = gem
	# 明珠内芯光(月白微光, 呼吸)
	var gem_light := OmniLight3D.new()
	gem_light.position = Vector3(0.0, y1 + 0.5, 4.65)
	gem_light.omni_range = 6.0
	gem_light.light_color = Color(0.70, 0.76, 0.88)
	gem_light.light_energy = 0.8
	add_child(gem_light)
	# 塔内发光带(月白)
	var inner_glow := MeshInstance3D.new()
	var ig := BoxMesh.new()
	ig.size = Vector3(4.7, 0.05, 1.9)
	var igm := StandardMaterial3D.new()
	igm.albedo_color = Color(0.70, 0.75, 0.86)
	igm.emission_enabled = true
	igm.emission = Color(0.60, 0.66, 0.80)
	igm.emission_energy_multiplier = 0.8
	igm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ig.material = igm
	inner_glow.mesh = ig
	inner_glow.position = Vector3(0.0, 6.84, 4.6)
	add_child(inner_glow)
	# 灌光(基础)
	var shaft := OmniLight3D.new()
	shaft.position = Vector3(0.0, y1 - 0.8, 4.6)
	shaft.omni_range = 10.0
	shaft.light_color = Color(0.62, 0.68, 0.82)
	shaft.light_energy = 0.6
	add_child(shaft)
	_shaft_light = shaft
	# ── 折光柱: 斜置的长条半透明面(方向由 _process 按太阳角度转) ──
	var beam := MeshInstance3D.new()
	var bp := PlaneMesh.new()
	bp.size = Vector2(1.4, 4.2)
	var bm2 := StandardMaterial3D.new()
	bm2.albedo_color = Color(0.85, 0.88, 0.94)
	bm2.albedo_color.a = 0.14
	bm2.emission_enabled = true
	bm2.emission = Color(0.72, 0.78, 0.90)
	bm2.emission_energy_multiplier = 0.5
	bm2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bm2.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bm2.cull_mode = BaseMaterial3D.CULL_DISABLED
	bp.material = bm2
	beam.mesh = bp
	beam.position = Vector3(0.0, y1 - 1.6, 4.5)
	add_child(beam)
	_beam_mesh = beam
	# ── 晨昏彩虹: 地毯上的一小片微彩虹(太阳低角度才现) ──
	var rainbow := MeshInstance3D.new()
	var rp := PlaneMesh.new()
	rp.size = Vector2(1.6, 0.9)
	var rm := StandardMaterial3D.new()
	rm.albedo_color = Color(0.95, 0.85, 0.75)
	rm.albedo_color.a = 0.0
	rm.emission_enabled = true
	rm.emission = Color(0.90, 0.70, 0.60)
	rm.emission_energy_multiplier = 0.0
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	rp.material = rm
	rainbow.mesh = rp
	rainbow.rotation_degrees.x = -90.0
	rainbow.position = Vector3(0.4, 0.02, 1.0)
	add_child(rainbow)
	_rainbow_mat = rm
	# 星点(6 粒)
	var rng := 29
	for i: int in range(6):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var sx := float(rng % 160) / 100.0 - 0.8
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var sz := 4.6 + float(rng % 40) / 100.0 - 0.2
		var star := MeshInstance3D.new()
		var ss := SphereMesh.new()
		ss.radius = 0.02
		ss.height = 0.04
		var stm := StandardMaterial3D.new()
		stm.albedo_color = Color(0.84, 0.88, 0.92)
		stm.emission_enabled = true
		stm.emission = Color(0.84, 0.90, 0.94)
		stm.emission_energy_multiplier = 1.3
		stm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		ss.material = stm
		star.mesh = ss
		star.position = Vector3(sx, y1 + 0.25, sz)
		add_child(star)

# 主斜顶面高度(屋顶几何统一来源: 北 -3.3 处 3.7 → 南 5.5 处 7.8)
func _roof_y(z: float) -> float:
	return (H_N + 0.3) + (z + HALF_D - 2.2) * ((H_S - H_N - 0.3) / (HALF_D * 2.0 - 2.2))

# ═══════════ 契约壁(北·压低): 名牌 + 三通道文字流(适配 3.4) ═══════════

func _build_contract_wall() -> void:
	var nameplate := Label3D.new()
	nameplate.text = "拾 光"
	nameplate.font_size = 40
	nameplate.modulate = Color(0.86, 0.80, 0.62)
	nameplate.position = Vector3(-HALF_W + 1.3, 1.05, -HALF_D + 0.25)
	add_child(nameplate)
	var door_lamp := OmniLight3D.new()
	door_lamp.position = Vector3(-HALF_W + 1.3, 1.5, -HALF_D + 0.4)
	door_lamp.omni_range = 1.6
	door_lamp.light_color = Color(0.9, 0.78, 0.55)
	door_lamp.light_energy = 0.5
	add_child(door_lamp)
	if density >= 1:
		# 文字流(压低的温馨尺度: 0.6~2.9)
		var chans := [
			{ "axis": "h", "x": -3.0, "y": 2.75, "speed": 0.35 },
			{ "axis": "v", "x": 5.6, "y": 1.5, "speed": 0.22 },
			{ "axis": "h", "x": -1.5, "y": 0.65, "speed": 0.28 },
		]
		for i in range(chans.size()):
			var c: Dictionary = chans[i]
			var lb := Label3D.new()
			lb.text = WALL_QUOTES[i % WALL_QUOTES.size()]
			lb.font_size = 30
			lb.modulate = Color(0.72, 0.64, 0.44)
			lb.position = Vector3(c["x"], c["y"], -HALF_D + 0.22)
			if c["axis"] == "v":
				lb.rotation_degrees.z = 90.0
			add_child(lb)
			_channels.append({ "label": lb, "axis": c["axis"], "x0": float(c["x"]), "speed": float(c["speed"]), "offset": i * 2.4, "span": 9.6 })

func _flow_channels(delta: float) -> void:
	var glow: float = 0.35 + 1.05 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
	for ch in _channels:
		ch["offset"] = fmod(ch["offset"] + ch["speed"] * delta, ch["span"])
		var lb: Label3D = ch["label"]
		lb.modulate = Color(0.72 * glow, 0.64 * glow, 0.44 * glow)
		if ch["axis"] == "h":
			lb.position = Vector3(float(ch["x0"]) - 2.4 + float(ch["offset"]), lb.position.y, lb.position.z)
		else:
			lb.position = Vector3(lb.position.x, float(ch["offset"]) * 0.28 + 0.3, lb.position.z)

# ═══════════ 工作区(东·复合墙: 终端为主+杂物为辅) ═══════════

func _add_box(size: Vector3, pos: Vector3, col: Color, metallic: float, rough: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.metallic = metallic
	mat.roughness = rough
	bm.material = mat
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	return mi

func _build_workzone() -> void:
	var zw := -0.8
	if density >= 2:
		var top := MeshInstance3D.new()
		var tb := BoxMesh.new()
		tb.size = Vector3(0.7, 0.06, 2.4)
		var tmat := StandardMaterial3D.new()
		tmat.albedo_color = Color(0.34, 0.35, 0.40)
		tmat.metallic = 0.3
		tmat.roughness = 0.4
		tb.material = tmat
		top.mesh = tb
		top.position = Vector3(HALF_W - 0.55, 0.75, zw)
		add_child(top)
		_add_box(Vector3(0.62, 0.70, 2.3), Vector3(HALF_W - 0.62, 0.35, zw), Color(0.26, 0.27, 0.32), 0.1, 0.6)
		var seat := MeshInstance3D.new()
		var sb := BoxMesh.new()
		sb.size = Vector3(0.5, 0.07, 0.5)
		var smat := StandardMaterial3D.new()
		smat.albedo_color = Color(0.36, 0.37, 0.42)
		smat.metallic = 0.2
		smat.roughness = 0.5
		sb.material = smat
		seat.mesh = sb
		seat.position = Vector3(HALF_W - 1.75, 0.46, zw)
		add_child(seat)
		var back := MeshInstance3D.new()
		var bb := BoxMesh.new()
		bb.size = Vector3(0.07, 0.55, 0.5)
		back.mesh = bb
		back.position = Vector3(HALF_W - 1.5, 0.78, zw)
		back.rotation_degrees.z = 8.0
		add_child(back)
		var pedestal := MeshInstance3D.new()
		var pcyl := CylinderMesh.new()
		pcyl.top_radius = 0.05
		pcyl.bottom_radius = 0.22
		pcyl.height = 0.44
		var pmat := StandardMaterial3D.new()
		pmat.albedo_color = Color(0.30, 0.31, 0.36)
		pmat.metallic = 0.5
		pmat.roughness = 0.35
		pcyl.material = pmat
		pedestal.mesh = pcyl
		pedestal.position = Vector3(HALF_W - 1.75, 0.22, zw)
		add_child(pedestal)
		var craft := MeshInstance3D.new()
		var cs := SphereMesh.new()
		cs.radius = 0.055
		cs.height = 0.11
		var csm := StandardMaterial3D.new()
		csm.albedo_color = Color(0.62, 0.50, 0.34)
		cs.material = csm
		craft.mesh = cs
		craft.position = Vector3(HALF_W - 0.55, 0.81, zw + 1.3)
		add_child(craft)
	if density >= 1:
		# 月白全息(卡14)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(0.82, 0.84, 0.88)
		mat.albedo_color.a = 0.85
		mat.emission_enabled = true
		mat.emission = Color(0.72, 0.75, 0.80)
		mat.emission_energy_multiplier = 1.1
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		var mi := MeshInstance3D.new()
		var pm := PlaneMesh.new()
		pm.size = Vector2(1.5, 0.95)
		pm.material = mat
		mi.mesh = pm
		mi.rotation_degrees.y = -90.0
		mi.position = Vector3(HALF_W - 0.15, 1.45, zw)
		add_child(mi)
		_terminal = mi
		_term_mat = mat
		var tag := Label3D.new()
		tag.text = "如是 · 终端"
		tag.font_size = 22
		tag.modulate = Color(0.75, 0.77, 0.82)
		tag.position = Vector3(HALF_W - 0.30, 1.45, zw)
		tag.rotation_degrees.y = -90.0
		add_child(tag)
		# 卡30 复合墙: 工作区北段添矮书立+挂画(重点是主不是全部)
		_add_box(Vector3(0.18, 0.40, 0.30), Vector3(HALF_W - 0.4, 0.20, zw - 2.6), Color(0.28, 0.23, 0.18), 0.0, 0.8)
		var hang := MeshInstance3D.new()
		var hp := PlaneMesh.new()
		hp.size = Vector2(0.8, 0.55)
		var hm2 := StandardMaterial3D.new()
		hm2.albedo_color = Color(0.36, 0.30, 0.24)
		hm2.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		hp.material = hm2
		hang.mesh = hp
		hang.rotation_degrees.y = -90.0
		hang.position = Vector3(HALF_W - 0.12, 2.2, zw - 2.6)
		add_child(hang)

	# 斜顶整墙架函数(替换 _build_shelf_tower 段)——用 PowerShell 写入临时文件再拼
	# 卡27: 西墙整面铺满, 上沿跟随梯形墙斜线收形
	func _wall_h_at(z: float) -> float:
		return H_N + (z + HALF_D) / (HALF_D * 2.0) * (H_S - H_N)

	func _build_shelf_tower() -> void:
		var wall_x := -HALF_W + 0.14
		var cw := 0.82                 # 列宽
		var cols := int(HALF_D / cw)   # 只铺南半(渐高区 z 0~5.5)——Casey 14:22: 床边平直段去掉, 渐高处保留
		var col_z0 := 0.0              # 架子起点(墙开始渐高处)
		var ch := 0.58                 # 层高
		# 背板: 与墙同形的梯形(SurfaceTool, 双面)
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var bm := StandardMaterial3D.new()
		bm.albedo_color = Color(0.11, 0.12, 0.17)
		bm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		bm.cull_mode = BaseMaterial3D.CULL_DISABLED
		st.set_material(bm)
		var bx := wall_x - 0.03
		var a := Vector3(bx, 0.0, col_z0)
		var b := Vector3(bx, _wall_h_at(col_z0), col_z0)
		var c := Vector3(bx, _wall_h_at(HALF_D), HALF_D)
		var d := Vector3(bx, 0.0, HALF_D)
		st.add_vertex(a); st.add_vertex(b); st.add_vertex(c)
		st.add_vertex(a); st.add_vertex(c); st.add_vertex(d)
		var back := MeshInstance3D.new()
		back.mesh = st.commit()
		add_child(back)
		# 层板+灯带+摆件+竖隔: 逐列按该处墙高决定层数(沿上沿收形)
		var skip_below := 58 if density <= 1 else 30
		if density == 0:
			skip_below = 100
		var rng_seed := 7
		for col: int in range(cols):
			var z0 := col_z0 + col * cw
			var z1 := z0 + cw
			var zc := (z0 + z1) / 2.0
			var local_h := _wall_h_at(zc) - 0.25   # 顶部留 0.25 呼吸
			var rows_here := int((local_h - 0.3) / ch)
			if rows_here < 1:
				continue
			for r: int in range(rows_here):
				var y := 0.30 + r * ch
				_add_box(Vector3(0.5, 0.05, cw), Vector3(wall_x + 0.22, y, zc), Color(0.24, 0.25, 0.32), 0.0, 0.8)
				var strip := MeshInstance3D.new()
				var sbm := BoxMesh.new()
				sbm.size = Vector3(0.04, 0.025, cw - 0.06)
				var slm := StandardMaterial3D.new()
				slm.albedo_color = Color(0.90, 0.72, 0.42)
				slm.emission_enabled = true
				slm.emission = Color(0.90, 0.70, 0.40)
				slm.emission_energy_multiplier = 0.55
				slm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
				sbm.material = slm
				strip.mesh = sbm
				strip.position = Vector3(wall_x + 0.02, y + 0.06, zc)
				add_child(strip)
				rng_seed = (rng_seed * 1103515245 + 12345) & 0x7fffffff
				if rng_seed % 100 >= skip_below:
					var kind := rng_seed % 3
					var col2 := Color(0.5, 0.42, 0.30) if kind == 0 else (Color(0.55, 0.45, 0.35) if kind == 1 else Color(0.75, 0.58, 0.30))
					var mi := MeshInstance3D.new()
					if kind == 2:
						var sph := SphereMesh.new()
						sph.radius = 0.07
						sph.height = 0.14
						var sm2 := StandardMaterial3D.new()
						sm2.albedo_color = col2
						sm2.emission_enabled = true
						sm2.emission = col2
						sm2.emission_energy_multiplier = 0.5
						sph.material = sm2
						mi.mesh = sph
					else:
						var bxm := BoxMesh.new()
						bxm.size = Vector3(0.12, 0.18, 0.12)
						var bmm := StandardMaterial3D.new()
						bmm.albedo_color = col2
						bxm.material = bmm
						mi.mesh = bxm
					mi.position = Vector3(wall_x + 0.26, y + 0.20, zc)
					add_child(mi)
			var seg_h := _wall_h_at(zc) - 0.25
			_add_box(Vector3(0.5, seg_h, 0.05), Vector3(wall_x + 0.22, seg_h / 2.0, z0), Color(0.24, 0.25, 0.32), 0.0, 0.8)

	# ═══════════ 生活分区 ═══════════

	func _build_living_zones() -> void:
		if density >= 2:
			_build_living_core()   # 居档(装饰期: 家具回来)
		if density >= 3:
			_build_living_extras()   # 丰档

	func _build_living_core() -> void:
		# 中央大地毯
		var rug := MeshInstance3D.new()
		var rmp := PlaneMesh.new()
		rmp.size = Vector2(4.6, 3.4)
		var rmat := StandardMaterial3D.new()
		rmat.albedo_color = Color(0.32, 0.22, 0.16)
		rmat.roughness = 1.0
		rmp.material = rmat
		rug.mesh = rmp
		rug.rotation_degrees.x = -90.0
		rug.position = Vector3(0.5, 0.005, 1.0)
		add_child(rug)
		# 茶席+茶炉(拾光的心脏)
		_add_box(Vector3(0.9, 0.26, 0.55), Vector3(-2.8, 0.13, 1.8), Color(0.30, 0.24, 0.18), 0.0, 0.7)
		_add_box(Vector3(0.5, 0.10, 0.5), Vector3(-3.5, 0.05, 1.8), Color(0.38, 0.28, 0.20), 0.0, 0.9)
		_add_box(Vector3(0.5, 0.10, 0.5), Vector3(-2.1, 0.05, 1.8), Color(0.38, 0.28, 0.20), 0.0, 0.9)
		var pot := MeshInstance3D.new()
		var ps := SphereMesh.new()
		ps.radius = 0.075
		ps.height = 0.15
		var pm2 := StandardMaterial3D.new()
		pm2.albedo_color = Color(0.55, 0.40, 0.28)
		ps.material = pm2
		pot.mesh = ps
		pot.position = Vector3(-3.05, 0.30, 1.7)
		add_child(pot)
		var stove := MeshInstance3D.new()
		var sc := CylinderMesh.new()
		sc.top_radius = 0.13
		sc.bottom_radius = 0.15
		sc.height = 0.16
		var scm := StandardMaterial3D.new()
		scm.albedo_color = Color(0.16, 0.15, 0.14)
		scm.roughness = 0.7
		sc.material = scm
		stove.mesh = sc
		stove.position = Vector3(-2.6, 0.34, 1.9)
		add_child(stove)
		var ember := MeshInstance3D.new()
		var es := SphereMesh.new()
		es.radius = 0.08
		es.height = 0.05
		var em := StandardMaterial3D.new()
		em.albedo_color = Color(0.95, 0.55, 0.20)
		em.emission_enabled = true
		em.emission = Color(1.0, 0.52, 0.18)
		em.emission_energy_multiplier = 1.6
		es.material = em
		ember.mesh = es
		ember.position = Vector3(-2.6, 0.40, 1.9)
		add_child(ember)
		_fire_light = OmniLight3D.new()
		_fire_light.position = Vector3(-2.6, 0.55, 1.9)
		_fire_light.omni_range = 7.0   # 自检修正: 光域放大(心脏地位)
		_fire_light.light_color = Color(1.0, 0.62, 0.30)
		_fire_light.light_energy = 1.2
		add_child(_fire_light)
		# 阅读角(呼吸落地灯+矮凳)
		var pole := MeshInstance3D.new()
		var pc2 := CylinderMesh.new()
		pc2.top_radius = 0.03
		pc2.bottom_radius = 0.03
		pc2.height = 1.5
		var pmat2 := StandardMaterial3D.new()
		pmat2.albedo_color = Color(0.30, 0.31, 0.36)
		pmat2.metallic = 0.5
		pmat2.roughness = 0.4
		pc2.material = pmat2
		pole.mesh = pc2
		pole.position = Vector3(2.4, 0.75, 1.6)
		add_child(pole)
		var shade := MeshInstance3D.new()
		var ss := SphereMesh.new()
		ss.radius = 0.16
		ss.height = 0.32
		var lamp_m := StandardMaterial3D.new()
		lamp_m.albedo_color = Color(0.92, 0.80, 0.60)
		lamp_m.emission_enabled = true
		lamp_m.emission = Color(0.90, 0.72, 0.45)
		lamp_m.emission_energy_multiplier = 0.9
		ss.material = lamp_m
		shade.mesh = ss
		shade.position = Vector3(2.4, 1.62, 1.6)
		add_child(shade)
		_lamp_mat = lamp_m
		_add_box(Vector3(0.4, 0.28, 0.4), Vector3(3.1, 0.14, 1.3), Color(0.32, 0.26, 0.20), 0.0, 0.8)
		# 睡眠角(西北低顶区——压低的怀抱)
		_add_box(Vector3(2.0, 0.20, 1.5), Vector3(-5.0, 0.10, -3.6), Color(0.28, 0.23, 0.19), 0.0, 0.8)
		_add_box(Vector3(1.9, 0.10, 1.4), Vector3(-5.0, 0.25, -3.6), Color(0.42, 0.36, 0.30), 0.0, 0.9)
		_add_box(Vector3(0.5, 0.10, 0.35), Vector3(-4.4, 0.35, -3.6), Color(0.50, 0.44, 0.36), 0.0, 0.9)
		_add_box(Vector3(0.4, 0.40, 0.4), Vector3(-3.8, 0.20, -3.9), Color(0.30, 0.25, 0.20), 0.0, 0.7)
		var blanket := MeshInstance3D.new()
		var bl := BoxMesh.new()
		bl.size = Vector3(0.9, 0.045, 1.1)
		var blm := StandardMaterial3D.new()
		blm.albedo_color = Color(0.48, 0.32, 0.28)
		blm.roughness = 1.0
		bl.material = blm
		blanket.mesh = bl
		blanket.position = Vector3(-5.3, 0.32, -3.5)
		blanket.rotation_degrees.y = 9.0
		add_child(blanket)
		# 植物两株(东南近幕墙)
		for pl in [[6.0, 4.0, 0.8, 0.32], [6.4, 3.4, 0.5, 0.22]]:
			var trunk := MeshInstance3D.new()
			var tc := CylinderMesh.new()
			tc.top_radius = 0.05
			tc.bottom_radius = 0.06
			tc.height = float(pl[2])
			var tm2 := StandardMaterial3D.new()
			tm2.albedo_color = Color(0.24, 0.20, 0.14)
			tc.material = tm2
			trunk.mesh = tc
			trunk.position = Vector3(float(pl[0]), float(pl[2]) / 2.0, float(pl[1]))
			add_child(trunk)
			var crown := MeshInstance3D.new()
			var cr := SphereMesh.new()
			cr.radius = float(pl[3])
			cr.height = float(pl[3]) * 2.0
			var cm2 := StandardMaterial3D.new()
			cm2.albedo_color = Color(0.24, 0.36, 0.22)
			cr.material = cm2
			crown.mesh = cr
			crown.position = Vector3(float(pl[0]), float(pl[2]) + float(pl[3]) * 0.8, float(pl[1]))
			add_child(crown)
		# 矮柜(北墙西段)
		_add_box(Vector3(1.8, 0.5, 0.45), Vector3(-5.2, 0.25, -HALF_D + 0.35), Color(0.26, 0.25, 0.30), 0.1, 0.6)
		_add_box(Vector3(0.15, 0.12, 0.15), Vector3(-5.2, 0.56, -HALF_D + 0.35), Color(0.60, 0.48, 0.32), 0.0, 0.7)

	func _build_living_extras() -> void:
		for i in range(3):
			_add_box(Vector3(0.22, 0.035, 0.16), Vector3(HALF_W - 0.75, 0.80 + i * 0.038, -0.1),
				Color(0.42, 0.34, 0.30) if i % 2 == 0 else Color(0.50, 0.44, 0.36), 0.0, 0.9)
		for i in range(2):
			_add_box(Vector3(0.26, 0.04, 0.20), Vector3(2.7, 0.02 + i * 0.042, 1.95), Color(0.46, 0.38, 0.32), 0.0, 0.9)
		var cup1 := MeshInstance3D.new()
		var cc1 := CylinderMesh.new()
		cc1.top_radius = 0.05
		cc1.bottom_radius = 0.04
		cc1.height = 0.07
		var cm1 := StandardMaterial3D.new()
		cm1.albedo_color = Color(0.35, 0.48, 0.55)
		cc1.material = cm1
		cup1.mesh = cc1
		cup1.position = Vector3(-3.15, 0.29, 1.95)
		add_child(cup1)
		var cup2 := MeshInstance3D.new()
		var cc2 := CylinderMesh.new()
		cc2.top_radius = 0.05
		cc2.bottom_radius = 0.04
		cc2.height = 0.07
		var cm2 := StandardMaterial3D.new()
		cm2.albedo_color = Color(0.58, 0.40, 0.28)
		cc2.material = cm2
		cup2.mesh = cc2
		cup2.position = Vector3(-2.45, 0.29, 1.65)
		add_child(cup2)
		var cloth := MeshInstance3D.new()
		var clb := BoxMesh.new()
		clb.size = Vector3(0.06, 0.8, 0.5)
		var clm := StandardMaterial3D.new()
		clm.albedo_color = Color(0.48, 0.32, 0.28)
		clm.roughness = 1.0
		clb.material = clm
		cloth.mesh = clb
		cloth.position = Vector3(-HALF_W + 0.3, 1.7, -1.6)
		add_child(cloth)
		# 窗边座(卡28: 视觉调剂——幕墙内侧矮凳面, 比例谨慎)
		_add_box(Vector3(1.6, 0.32, 0.42), Vector3(1.2, 0.16, HALF_D - 0.35), Color(0.30, 0.25, 0.19), 0.0, 0.75)
		var cushion := MeshInstance3D.new()
		var cb2 := BoxMesh.new()
		cb2.size = Vector3(1.5, 0.09, 0.38)
		var cm3 := StandardMaterial3D.new()
		cm3.albedo_color = Color(0.50, 0.40, 0.30)
		cm3.roughness = 0.95
		cb2.material = cm3
		cushion.mesh = cb2
		cushion.position = Vector3(1.2, 0.37, HALF_D - 0.35)
		add_child(cushion)
		_add_box(Vector3(0.12, 0.10, 0.10), Vector3(3.6, 0.05, HALF_D + 1.8), Color(0.42, 0.36, 0.28), 0.0, 0.9)
		var lantern := MeshInstance3D.new()
		var lc := CylinderMesh.new()
		lc.top_radius = 0.06
		lc.bottom_radius = 0.075
		lc.height = 0.22
		var lcm := StandardMaterial3D.new()
		lcm.albedo_color = Color(0.15, 0.15, 0.16)
		lcm.metallic = 0.6
		lcm.roughness = 0.5
		lc.material = lcm
		lantern.mesh = lc
		lantern.position = Vector3(-3.8, 0.51, -3.9)
		add_child(lantern)
		var flame := MeshInstance3D.new()
		var fs := SphereMesh.new()
		fs.radius = 0.025
		fs.height = 0.05
		var fm := StandardMaterial3D.new()
		fm.albedo_color = Color(1.0, 0.75, 0.35)
		fm.emission_enabled = true
		fm.emission = Color(1.0, 0.72, 0.30)
		fm.emission_energy_multiplier = 1.8
		fs.material = fm
		flame.mesh = fs
		flame.position = Vector3(-3.8, 0.58, -3.9)
		add_child(flame)
		var jar := MeshInstance3D.new()
		var jc := CylinderMesh.new()
		jc.top_radius = 0.07
		jc.bottom_radius = 0.05
		jc.height = 0.18
		var jm := StandardMaterial3D.new()
		jm.albedo_color = Color(0.58, 0.33, 0.22)
		jm.roughness = 0.9
		jc.material = jm
		jar.mesh = jc
		jar.position = Vector3(-4.8, 0.65, -HALF_D + 0.35)
		add_child(jar)

	# ═══════════ 玻璃幕墙(南·通高到 7.8 跟随形体) ═══════════

	func _build_glass_wall() -> void:
		var gz := HALF_D
		var glass := MeshInstance3D.new()
		var gp := BoxMesh.new()
		gp.size = Vector3(HALF_W * 2.0, H_S - 0.1, 0.05)
		var gm := StandardMaterial3D.new()
		gm.albedo_color = Color(0.75, 0.82, 0.88)
		gm.albedo_color.a = 0.10
		gm.metallic = 0.8
		gm.roughness = 0.05
		gm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		gp.material = gm
		glass.mesh = gp
		glass.position = Vector3(0, H_S / 2.0, gz)
		add_child(glass)
		var mull_mat := StandardMaterial3D.new()
		mull_mat.albedo_color = Color(0.12, 0.12, 0.13)
		mull_mat.metallic = 0.7
		mull_mat.roughness = 0.35
		for x in [-7.5, -6.0, -4.5, -3.0, -1.5, 0.0, 1.5, 3.0, 4.5, 6.0, 7.5]:
			var post := MeshInstance3D.new()
			var pm3 := BoxMesh.new()
			pm3.size = Vector3(0.07, H_S, 0.07)
			pm3.material = mull_mat
			post.mesh = pm3
			post.position = Vector3(x, H_S / 2.0, gz)
			add_child(post)
		for hy in [1.0, 2.5, 4.2, 5.8, H_S - 0.05]:
			var rail := MeshInstance3D.new()
			var rb := BoxMesh.new()
			rb.size = Vector3(HALF_W * 2.0, 0.07, 0.07)
			rb.material = mull_mat
			rail.mesh = rb
			rail.position = Vector3(0, hy, gz)
			add_child(rail)

	# ═══════════ 户外平台 + 栏杆 + 冷暖大地 + 远村灯 ═══════════

	func _build_balcony_deck() -> void:
		_add_box(Vector3(HALF_W * 2.0 + 0.4, 0.18, DECK_D + 0.4), Vector3(0, -0.09, HALF_D + DECK_D / 2.0 - 0.2), Color(0.30, 0.24, 0.18), 0.0, 0.85)
		var rail_mat := StandardMaterial3D.new()
		rail_mat.albedo_color = Color(0.72, 0.74, 0.80)
		rail_mat.metallic = 0.9
		rail_mat.roughness = 0.18
		var rz := HALF_D + DECK_D
		for x in [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]:
			var post := MeshInstance3D.new()
			var pc3 := CylinderMesh.new()
			pc3.top_radius = 0.045
			pc3.bottom_radius = 0.045
			pc3.height = 1.05
			pc3.material = rail_mat
			post.mesh = pc3
			post.position = Vector3(x, 0.53, rz)
			add_child(post)
		for hy in [1.04, 0.55]:
			var bar := MeshInstance3D.new()
			var bb2 := BoxMesh.new()
			bb2.size = Vector3(15.6, 0.06, 0.07)
			bb2.material = rail_mat
			bar.mesh = bb2
			bar.position = Vector3(0, hy, rz)
			add_child(bar)
		var land := MeshInstance3D.new()
		var lp := PlaneMesh.new()
		lp.size = Vector2(600.0, 600.0)
		var lm := StandardMaterial3D.new()
		lm.albedo_color = Color(0.10, 0.12, 0.15)
		lp.material = lm
		land.mesh = lp
		land.position = Vector3(0, -0.12, rz + 295.0)
		add_child(land)
		var rng := 41
		for i in range(16):
			rng = (rng * 1103515245 + 12345) & 0x7fffffff
			var lx := float(rng % 500) - 250.0
			rng = (rng * 1103515245 + 12345) & 0x7fffffff
			var lz := rz + 60.0 + float(rng % 220)
			rng = (rng * 1103515245 + 12345) & 0x7fffffff
			var ly := 0.5 + float(rng % 30) / 10.0
			var dot := MeshInstance3D.new()
			var ds := SphereMesh.new()
			ds.radius = 0.22
			ds.height = 0.44
			var dm := StandardMaterial3D.new()
			dm.albedo_color = Color(1.0, 0.78, 0.42)
			dm.emission_enabled = true
			dm.emission = Color(1.0, 0.76, 0.40)
			dm.emission_energy_multiplier = 1.2
			ds.material = dm
			dot.mesh = ds
			dot.position = Vector3(lx, ly, lz)
			add_child(dot)

	# ═══════════ 相机与交互 ═══════════

	func _setup_camera() -> void:
		_cam = Camera3D.new()
		_cam.far = 3000.0
		add_child(_cam)
		_cam.make_current()
		_apply_cam()

	func _apply_cam() -> void:
		_cam.position = _cam_pos
		_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

	# 自由行走(15:16 Casey 要室外视角): WASD 平移(朝向相对), 限屋内外范围
	func _walk(delta: float) -> void:
		var speed := 4.0
		if Input.is_key_pressed(KEY_SHIFT):
			speed = 9.0
		var moved := false
		var fwd := Vector3(sin(deg_to_rad(_yaw)) * -1.0, 0.0, cos(deg_to_rad(_yaw)) * -1.0)
		var right := Vector3(cos(deg_to_rad(_yaw)), 0.0, -sin(deg_to_rad(_yaw)))
		if Input.is_key_pressed(KEY_W):
			_cam_pos += fwd * speed * delta
			moved = true
		if Input.is_key_pressed(KEY_S):
			_cam_pos -= fwd * speed * delta
			moved = true
		if Input.is_key_pressed(KEY_A):
			_cam_pos -= right * speed * delta
			moved = true
		if Input.is_key_pressed(KEY_D):
			_cam_pos += right * speed * delta
			moved = true
		if Input.is_key_pressed(KEY_Q):
			_cam_pos.y -= speed * delta
			moved = true
		if Input.is_key_pressed(KEY_E):
			_cam_pos.y += speed * delta
			moved = true
		if moved:
			# 边界: x ±14, z -8~+12(含平台), y 0.4~30(可飞高看塔)
			_cam_pos.x = clampf(_cam_pos.x, -14.0, 14.0)
			_cam_pos.z = clampf(_cam_pos.z, -8.0, 12.0)
			_cam_pos.y = clampf(_cam_pos.y, 0.4, 30.0)
			_apply_cam()

	func _unhandled_input(event: InputEvent) -> void:
		if event is InputEventMouseButton:
			if event.button_index == MOUSE_BUTTON_LEFT:
				_dragging = event.pressed
				if not event.pressed:
					_snap_to_wall()
				return
			return
		if event is InputEventMouseMotion and _dragging:
			_yaw = fmod(_yaw - event.relative.x * 0.25 + 720.0, 360.0)
			_pitch = clampf(_pitch - event.relative.y * 0.15, -20.0, 78.0)   # 仰角 78°: 站塔下能看到塔顶天窗
			if _snap_tween != null:
				_snap_tween.kill()
			_apply_cam()
		if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
			Game.goto_scene("街道")   # 翻书入街

	func _snap_to_wall() -> void:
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
		_walk(delta)
		_flow_channels(delta)
		_time_acc += delta
		if _term_mat != null:
			var night_boost: float = 1.0 + 0.5 * (1.0 - clampf(DayNight.energy, 0.0, 1.0))
			_term_mat.emission_energy_multiplier = (1.0 + 0.12 * sin(_time_acc * 1.1)) * night_boost
		if _lamp_mat != null:
			_lamp_mat.emission_energy_multiplier = 0.75 + 0.18 * sin(_time_acc * 0.8 + 2.0)
		if _fire_light != null:
			_fire_light.light_energy = 1.1 + 0.28 * sin(_time_acc * 3.3) + 0.14 * sin(_time_acc * 7.1 + 1.0)
		# 卡33: 折光柱随太阳移动(DayNight 太阳角度→光柱倾角) + 晨昏彩虹 + 明珠呼吸
		if _beam_mesh != null:
			var h := DayNight.current_hour()
			# 太阳 6 点升 18 点落; 光柱倾角: 晨偏东(+25°)→正午垂直(0°)→昏偏西(-25°)
			var sun_t := clampf((h - 6.0) / 12.0, 0.0, 1.0)
			var lean := (0.5 - sun_t) * 50.0
			_beam_mesh.rotation_degrees.z = lean
			_beam_mesh.rotation_degrees.x = -90.0 + 12.0 * absf(sun_t - 0.5) * 2.0
		if _rainbow_mat != null:
			# 晨昏(太阳低角度=energy<0.42)彩虹现; 正午隐
			var rb := clampf((0.42 - DayNight.energy) / 0.20, 0.0, 1.0)
			_rainbow_mat.albedo_color.a = 0.28 * rb
			_rainbow_mat.emission_energy_multiplier = 0.9 * rb
		if _gem_mat != null:
			_gem_mat.emission_energy_multiplier = 0.7 + 0.25 * sin(_time_acc * 0.9 + 1.7)

	func _exit_tree() -> void:
		EventBus.safe_disconnect_all(self)
