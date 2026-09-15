# 阳台.gd — G4 v7 拾光·观沧海（2026-09-15 定案，从山体开始生长）
# ────────────────────────────────────────────
# 设计宪法（Casey 12:01-12:47 定案）:
#   观沧海——东临碣石以观沧海
#   山体从背后包住基座(先构形后贴图) / 平基座拖 + 旗杆脊拎(一拖一拎)
#   一层玻璃+混凝土各半(工作) / 二层发呆+挑空平台(透明雨棚)
#   居中单脊从山体伸出渐升≤30°, 脊末悬空成尖角, 双坡向东西
#   明珠+折光在脊线前端玻璃体内 / 海背景板+岛影(无帆影)+风云接DayNight
#   盖房期纪律: 一切室内内容挂档(density 0=纯房子)
# ────────────────────────────────────────────
extends Node3D

# ── 房屋几何(米) ──
const HALF_W := 7.0     # 房宽半幅(14m 宽)
const HALF_D := 5.0     # 房深半幅(10m 深)
const BASE_H := 2.2     # 基座高(平的、厚重)
const F1_H := 3.2       # 一层高
const F2_H := 3.0       # 二层高
const PLAT_D := 3.0     # 挑空平台深(向海)
const RIDGE_RISE := 0.5 # 脊线坡度(tan≈0.5→约27°<30°)

# 海的方向: +z(南). 山体: -z(北)方向
const SEA_Z := 60.0     # 海平线距离(占位)

const WALL_CONCRETE := Color(0.42, 0.40, 0.37)   # 混凝土(赭石系灰)
const WALL_GLOW := Color(0.30, 0.34, 0.52)       # 室内微发光(紫棠系)
const GLASS_TINT := Color(0.75, 0.82, 0.88)      # 玻璃(天青系)

var _cam: Camera3D
var _cam_pos := Vector3(0, 6.0, 26.0)   # 开局: 从海上看房子(观沧海的第一个镜头)
var _yaw: float = 180.0                  # 面向房子
var _pitch: float = -8.0
var _dragging: bool = false
var _snap_tween: Tween = null

var _time_acc: float = 0.0
var _gem_mat: StandardMaterial3D = null
var _beam_mesh: MeshInstance3D = null
var _rainbow_mat: StandardMaterial3D = null
var _sea_mat: StandardMaterial3D = null

@export var density: int = 0   # 0=纯房子(盖房) 1=装修 2=布置居 3=布置丰

func _ready() -> void:
	Game.current_scene = "阳台"
	print("[拾光·观沧海] v7 就绪——从山体开始生长")
	_build_mountain()
	_build_base()
	_build_floor1()
	_build_stair()
	_build_floor2()
	_build_platform()
	_build_roof_ridge()
	_build_sea()
	_build_sky_hint()
	_setup_camera()
	DayNight.create_rig(self)

# ═══════════ 山体(从背后包住基座) ═══════════

func _build_mountain() -> void:
	# 大梯形体: 北高南低, 从背后与两侧包住基座——先构形(占位), 后贴图
	# 主山体(北): 底 60×40, 顶 46×28, 高 22——大而缓的山
	var m1 := MeshInstance3D.new()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var mm := StandardMaterial3D.new()
	mm.albedo_color = Color(0.16, 0.15, 0.14)   # 玄色系岩体(占位)
	mm.roughness = 0.95
	st.set_material(mm)
	# 梯形台(简化为 5 面: 背/左/右/顶 + 前斜面)
	var y0 := 0.0
	var y1 := 22.0
	var w0 := 60.0   # 底半宽
	var w1 := 23.0   # 顶半宽
	var d0 := -55.0  # 底北缘
	var d1 := -6.0   # 底南缘(包到基座后)
	var t1 := -14.0  # 顶北缘
	var t2 := -20.0  # 顶南缘
	# 前斜面(面向海——山被切了一个朝海的坡面)
	_quad(st, Vector3(-w1, y1, t2), Vector3(w1, y1, t2), Vector3(w0, y0, d1), Vector3(-w0, y0, d1))
	# 背面
	_quad(st, Vector3(w0, y0, d0), Vector3(w0, y0, d1), Vector3(w1, y1, t1), Vector3(-w1, y1, t1))
	_quad(st, Vector3(w0, y0, d0), Vector3(w1, y1, t1), Vector3(-w1, y1, t1), Vector3(-w0, y0, d0))
	# 左右两侧
	_quad(st, Vector3(-w0, y0, d0), Vector3(-w0, y0, d1), Vector3(-w1, y1, t2), Vector3(-w1, y1, t1))
	_quad(st, Vector3(w0, y0, d0), Vector3(w0, y0, d1), Vector3(w1, y1, t2), Vector3(w1, y1, t1))
	# 顶面
	_quad(st, Vector3(-w1, y1, t1), Vector3(w1, y1, t1), Vector3(w1, y1, t2), Vector3(-w1, y1, t2))
	m1.mesh = st.commit()
	add_child(m1)
	# 两侧护山(矮一些, 包基座两侧)
	for side: float in [-1.0, 1.0]:
		var m2 := MeshInstance3D.new()
		var st2 := SurfaceTool.new()
		st2.begin(Mesh.PRIMITIVE_TRIANGLES)
		st2.set_material(mm)
		var sx := side * 16.0
		var sw := 14.0
		# 简化: 斜坡三角柱从主山斜向两侧海边
		_quad(st2,
			Vector3(sx - sw * 0.5 * side, 0.0, -6.0), Vector3(sx + sw * 0.5 * side, 0.0, -6.0),
			Vector3(sx + 6.0 * side, 10.0, -16.0), Vector3(sx - 2.0 * side, 10.0, -16.0))
		_quad(st2,
			Vector3(sx - sw * 0.5 * side, 0.0, -6.0), Vector3(sx + sw * 0.5 * side, 0.0, -6.0),
			Vector3(sx + 6.0 * side, 0.0, -22.0), Vector3(sx - 2.0 * side, 0.0, -22.0))
		m2.mesh = st2.commit()
		add_child(m2)

func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	st.add_vertex(a); st.add_vertex(b); st.add_vertex(c)
	st.add_vertex(a); st.add_vertex(c); st.add_vertex(d)

# ═══════════ 基座(平的、厚重——拖着整栋房子) ═══════════

func _build_base() -> void:
	var b := MeshInstance3D.new()
	var bb := BoxMesh.new()
	bb.size = Vector3(HALF_W * 2.0 + 5.0, BASE_H, HALF_D * 2.0 + 6.0)   # 比房子大一圈
	var bm := StandardMaterial3D.new()
	bm.albedo_color = WALL_CONCRETE   # 混凝土
	bm.roughness = 0.9
	bb.material = bm
	b.mesh = bb
	b.position = Vector3(0, BASE_H / 2.0, 0)
	add_child(b)
	# 基座前缘描边(月白微光——夜里从海上看, 基座是一块亮的台)
	var edge := MeshInstance3D.new()
	var eb := BoxMesh.new()
	eb.size = Vector3(HALF_W * 2.0 + 5.0, 0.06, 0.1)
	var em := StandardMaterial3D.new()
	em.albedo_color = Color(0.70, 0.75, 0.86)
	em.emission_enabled = true
	em.emission = Color(0.60, 0.66, 0.80)   # 月白
	em.emission_energy_multiplier = 0.5
	em.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	eb.material = em
	edge.mesh = eb
	edge.position = Vector3(0, BASE_H - 0.03, HALF_D + 3.0)
	add_child(edge)

# ═══════════ 一层(玻璃面海 + 混凝土背山——工作层, 内容挂档) ═══════════

func _build_floor1() -> void:
	var f1y := BASE_H
	# 北墙(混凝土实墙——背山)
	_add_panel(Vector3(HALF_W * 2.0, F1_H, 0.3), Vector3(0, f1y + F1_H / 2.0, -HALF_D), WALL_CONCRETE, 0.9)
	# 东西山墙(混凝土)
	_add_panel(Vector3(0.3, F1_H, HALF_D * 2.0), Vector3(-HALF_W, f1y + F1_H / 2.0, 0), WALL_CONCRETE, 0.9)
	_add_panel(Vector3(0.3, F1_H, HALF_D * 2.0), Vector3(HALF_W, f1y + F1_H / 2.0, 0), WALL_CONCRETE, 0.9)
	# 南面(玻璃幕墙——面海全开)
	var g := MeshInstance3D.new()
	var gb := BoxMesh.new()
	gb.size = Vector3(HALF_W * 2.0, F1_H, 0.05)
	var gm := StandardMaterial3D.new()
	gm.albedo_color = GLASS_TINT
	gm.albedo_color.a = 0.22
	gm.metallic = 0.8
	gm.roughness = 0.05
	gm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	gb.material = gm
	g.mesh = gb
	g.position = Vector3(0, f1y + F1_H / 2.0, HALF_D)
	add_child(g)
	# 幕墙竖梃(玄色金属)
	var mull := StandardMaterial3D.new()
	mull.albedo_color = Color(0.12, 0.12, 0.13)
	mull.metallic = 0.7
	mull.roughness = 0.35
	for x: float in [-7.0, -4.66, -2.33, 0.0, 2.33, 4.66, 7.0]:
		var post := MeshInstance3D.new()
		var pb := BoxMesh.new()
		pb.size = Vector3(0.07, F1_H, 0.07)
		pb.material = mull
		post.mesh = pb
		post.position = Vector3(x, f1y + F1_H / 2.0, HALF_D)
		add_child(post)
	# 一层楼板(基座顶)
	_add_panel(Vector3(HALF_W * 2.0, 0.25, HALF_D * 2.0), Vector3(0, f1y - 0.125, 0), WALL_CONCRETE, 0.85)
	# 室内微发光地板(工作层的地面——将来内容回来)
	var fl := MeshInstance3D.new()
	var fb := BoxMesh.new()
	fb.size = Vector3(HALF_W * 2.0 - 0.6, 0.06, HALF_D * 2.0 - 0.6)
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.14, 0.15, 0.20)
	fm.emission_enabled = true
	fm.emission = WALL_GLOW
	fm.emission_energy_multiplier = 0.20
	fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fb.material = fm
	fl.mesh = fb
	fl.position = Vector3(0, f1y + 0.03, 0)
	add_child(fl)

func _add_panel(size: Vector3, pos: Vector3, col: Color, rough: float) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	bm.material = m
	mi.mesh = bm
	mi.position = pos
	add_child(mi)
	return mi

# ═══════════ 楼梯(开放踏步, 沿西墙——登临的仪式) ═══════════

func _build_stair() -> void:
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0.35, 0.33, 0.30)   # 暖灰木色(占位)
	sm.roughness = 0.7
	var sx := -HALF_W + 1.2   # 楼梯沿西山墙
	var steps := 12
	var total_rise := F1_H + 0.25
	for i: int in range(steps):
		var t := float(i) / float(steps)
		var step := MeshInstance3D.new()
		var sb := BoxMesh.new()
		sb.size = Vector3(1.1, 0.06, 0.28)
		sb.material = sm
		step.mesh = sb
		step.position = Vector3(sx, BASE_H + 0.06 + t * total_rise, -2.8 + i * 0.42)
		add_child(step)

# ═══════════ 二层(发呆层, 内容挂档) ═══════════

func _build_floor2() -> void:
	var f2y := BASE_H + F1_H
	# 北墙(混凝土, 略矮于一层墙——轻)
	_add_panel(Vector3(HALF_W * 2.0, F2_H * 0.6, 0.25), Vector3(0, f2y + F2_H * 0.3, -HALF_D), WALL_CONCRETE, 0.9)
	# 东西山墙(上半段)
	_add_panel(Vector3(0.25, F2_H * 0.6, HALF_D * 2.0), Vector3(-HALF_W, f2y + F2_H * 0.3, 0), WALL_CONCRETE, 0.9)
	_add_panel(Vector3(0.25, F2_H * 0.6, HALF_D * 2.0), Vector3(HALF_W, f2y + F2_H * 0.3, 0), WALL_CONCRETE, 0.9)
	# 南面玻璃(二层——发呆层的取景框)
	var g := MeshInstance3D.new()
	var gb := BoxMesh.new()
	gb.size = Vector3(HALF_W * 2.0, F2_H * 0.75, 0.05)
	var gm := StandardMaterial3D.new()
	gm.albedo_color = GLASS_TINT
	gm.albedo_color.a = 0.18
	gm.metallic = 0.8
	gm.roughness = 0.05
	gm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	gb.material = gm
	g.mesh = gb
	g.position = Vector3(0, f2y + F2_H * 0.45, HALF_D)
	add_child(g)
	# 二层楼板(略小——南侧退进给平台)
	_add_panel(Vector3(HALF_W * 2.0, 0.25, HALF_D * 2.0 - 1.2), Vector3(0, f2y - 0.125, -0.6), WALL_CONCRETE, 0.85)
	# 室内微发光地板
	var fl := MeshInstance3D.new()
	var fb := BoxMesh.new()
	fb.size = Vector3(HALF_W * 2.0 - 0.6, 0.06, HALF_D * 2.0 - 1.8)
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.14, 0.15, 0.20)
	fm.emission_enabled = true
	fm.emission = WALL_GLOW
	fm.emission_energy_multiplier = 0.20
	fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fb.material = fm
	fl.mesh = fb
	fl.position = Vector3(0, f2y + 0.03, -0.6)
	add_child(fl)

# ═══════════ 挑空平台(向海, 头顶透明雨棚=脊线伸出段) ═══════════

func _build_platform() -> void:
	var f2y := BASE_H + F1_H
	# 平台楼板(向海挑出)
	_add_panel(Vector3(HALF_W * 2.0, 0.22, PLAT_D), Vector3(0, f2y - 0.11, HALF_D - 1.2 + PLAT_D / 2.0 + 0.6), WALL_CONCRETE, 0.8)
	# 平台玻璃栏板(低矮透明——不挡海)
	var rail := MeshInstance3D.new()
	var rb := BoxMesh.new()
	rb.size = Vector3(HALF_W * 2.0, 1.05, 0.04)
	var rm := StandardMaterial3D.new()
	rm.albedo_color = GLASS_TINT
	rm.albedo_color.a = 0.15
	rm.metallic = 0.8
	rm.roughness = 0.05
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rb.material = rm
	rail.mesh = rb
	rail.position = Vector3(0, f2y + 0.52, HALF_D + PLAT_D - 0.6)
	add_child(rail)
	# 栏板顶边金属条(玄色)
	var cap := MeshInstance3D.new()
	var cb := BoxMesh.new()
	cb.size = Vector3(HALF_W * 2.0, 0.04, 0.08)
	var cm := StandardMaterial3D.new()
	cm.albedo_color = Color(0.12, 0.12, 0.13)
	cm.metallic = 0.7
	cm.roughness = 0.3
	cb.material = cm
	cap.mesh = cb
	cap.position = Vector3(0, f2y + 1.06, HALF_D + PLAT_D - 0.6)
	add_child(cap)
	# 平台底面发光(夜里从海上看——二层是一盏灯)
	var under := MeshInstance3D.new()
	var ub := BoxMesh.new()
	ub.size = Vector3(HALF_W * 2.0 - 0.4, 0.04, PLAT_D - 0.4)
	var um := StandardMaterial3D.new()
	um.albedo_color = Color(0.70, 0.75, 0.86)
	um.emission_enabled = true
	um.emission = Color(0.55, 0.62, 0.78)   # 月白
	um.emission_energy_multiplier = 0.4
	um.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ub.material = um
	under.mesh = ub
	under.position = Vector3(0, f2y - 0.26, HALF_D - 0.9 + PLAT_D / 2.0)
	add_child(under)

# ═══════════ 屋顶: 旗杆脊(居中单脊, 从山体伸出渐升≤30°) ═══════════
# 脊线: 从山体(z=-14, 高16)伸出, 渐升, 探出立面到 z=+9(平台上方), 脊末高≈9
# 坡度: (9-16)/(9-(-14))——不对, 脊从山体里长出时是藏在山内的, 露出段从房顶起

func _build_roof_ridge() -> void:
	var f2y := BASE_H + F1_H
	var ridge_z0 := -HALF_D - 4.0   # 脊线起点(插进山体方向的房后)
	var ridge_y0 := f2y + F2_H + 0.5   # 起点(二层顶+檐)
	var ridge_z1 := HALF_D + PLAT_D + 3.5   # 脊末(探出平台上方)
	var ridge_y1 := ridge_y0 + (ridge_z1 - ridge_z0) * RIDGE_RISE   # 渐升
	# 脊线主梁(旗杆——玄色金属杆)
	var pole := MeshInstance3D.new()
	var pb := BoxMesh.new()
	pb.size = Vector3(0.35, 0.35, ridge_z1 - ridge_z0)
	var pm := StandardMaterial3D.new()
	pm.albedo_color = Color(0.13, 0.13, 0.15)
	pm.metallic = 0.6
	pm.roughness = 0.4
	pb.material = pm
	pole.mesh = pb
	# 沿脊线方向旋转(绕 x 轴)
	var angle := atan2(ridge_y1 - ridge_y0, ridge_z1 - ridge_z0)
	pole.rotation_degrees.x = rad_to_deg(angle)
	var midZ := (ridge_z0 + ridge_z1) / 2.0
	var midY := (ridge_y0 + ridge_y1) / 2.0
	pole.position = Vector3(0, midY, midZ)
	add_child(pole)
	# ── 双坡屋面(从脊向东西两侧披) ──
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var roof_m := StandardMaterial3D.new()
	roof_m.albedo_color = Color(0.20, 0.19, 0.21)   # 深灰(占位)
	roof_m.roughness = 0.8
	roof_m.cull_mode = BaseMaterial3D.CULL_DISABLED
	st.set_material(roof_m)
	var roof_w := HALF_W + 1.2   # 屋面出檐宽
	# 沿脊线分 6 段铺两坡
	var segs := 6
	for i: int in range(segs):
		var t0 := float(i) / float(segs)
		var t1 := float(i + 1) / float(segs)
		var z0 := lerpf(ridge_z0, ridge_z1, t0)
		var z1 := lerpf(ridge_z0, ridge_z1, t1)
		var y0 := ridge_y0 + (ridge_y1 - ridge_y0) * t0
		var y1 := ridge_y0 + (ridge_y1 - ridge_y0) * t1
		# 西坡
		_quad(st, Vector3(-roof_w, y0 - 2.6, z0), Vector3(0, y0, z0), Vector3(0, y1, z1), Vector3(-roof_w, y1 - 2.6, z1))
		# 东坡
		_quad(st, Vector3(0, y0, z0), Vector3(roof_w, y0 - 2.6, z0), Vector3(roof_w, y1 - 2.6, z1), Vector3(0, y1, z1))
	var roof := MeshInstance3D.new()
	roof.mesh = st.commit()
	add_child(roof)
	# ── 平台上方透明雨棚(脊线伸出段下方——二层的头顶) ──
	var canopy := MeshInstance3D.new()
	var cp := PlaneMesh.new()
	cp.size = Vector2(HALF_W * 2.0 + 2.0, PLAT_D + 3.5)
	var cm2 := StandardMaterial3D.new()
	cm2.albedo_color = GLASS_TINT
	cm2.albedo_color.a = 0.15
	cm2.metallic = 0.8
	cm2.roughness = 0.05
	cm2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	cm2.cull_mode = BaseMaterial3D.CULL_DISABLED
	cp.material = cm2
	canopy.mesh = cp
	canopy.rotation_degrees.x = -90.0 + rad_to_deg(angle) * 0.5   # 微微跟随脊线倾角
	canopy.position = Vector3(0, ridge_y0 + 1.6, HALF_D + PLAT_D / 2.0 - 0.5)
	add_child(canopy)
	# ── 明珠(三棱柱: 脊末——尖角处) ──
	var gem := MeshInstance3D.new()
	var gs := SphereMesh.new()
	gs.radius = 0.30
	gs.height = 0.60
	var gm2 := StandardMaterial3D.new()
	gm2.albedo_color = Color(0.16, 0.17, 0.24)
	gm2.emission_enabled = true
	gm2.emission = Color(0.55, 0.62, 0.80)
	gm2.emission_energy_multiplier = 0.9
	gm2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	gm2.albedo_color.a = 0.6
	gs.material = gm2
	gem.mesh = gs
	gem.position = Vector3(0, ridge_y1 + 0.45, ridge_z1 - 0.3)
	add_child(gem)
	_gem_mat = gm2
	var gem_light := OmniLight3D.new()
	gem_light.position = gem.position
	gem_light.omni_range = 7.0
	gem_light.light_color = Color(0.70, 0.76, 0.88)
	gem_light.light_energy = 0.9
	add_child(gem_light)
	# ── 折光柱(从脊末明珠向二层平台斜下) ──
	var beam := MeshInstance3D.new()
	var bp := PlaneMesh.new()
	bp.size = Vector2(1.2, 4.5)
	var bm2 := StandardMaterial3D.new()
	bm2.albedo_color = Color(0.85, 0.88, 0.94)
	bm2.albedo_color.a = 0.13
	bm2.emission_enabled = true
	bm2.emission = Color(0.72, 0.78, 0.90)
	bm2.emission_energy_multiplier = 0.5
	bm2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bm2.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bm2.cull_mode = BaseMaterial3D.CULL_DISABLED
	bp.material = bm2
	beam.mesh = bp
	beam.position = Vector3(0, ridge_y1 - 2.0, ridge_z1 - 2.2)
	add_child(beam)
	_beam_mesh = beam
	# ── 晨昏彩虹(平台面上) ──
	var rainbow := MeshInstance3D.new()
	var rp := PlaneMesh.new()
	rp.size = Vector2(1.5, 0.8)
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
	rainbow.position = Vector3(0.3, BASE_H + F1_H + 0.03, HALF_D + 1.2)
	add_child(rainbow)
	_rainbow_mat = rm

# ═══════════ 海(背景板: 渐变+海平线+岛影——无帆影) ═══════════

func _build_sea() -> void:
	# 海面(大板, 静态渐变占位——靛蓝到玄色)
	var sea := MeshInstance3D.new()
	var sp := PlaneMesh.new()
	sp.size = Vector2(900.0, 500.0)
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0.09, 0.15, 0.20)   # 靛蓝系(占位, 将来接 DayNight 联动)
	sm.emission_enabled = true
	sm.emission = Color(0.05, 0.09, 0.13)
	sm.emission_energy_multiplier = 0.4
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sp.material = sm
	sea.mesh = sp
	sea.rotation_degrees.x = -90.0
	sea.position = Vector3(0, -1.5, SEA_Z + 250.0)
	add_child(sea)
	_sea_mat = sm
	# 海平线亮线(天青微光)
	var horizon := MeshInstance3D.new()
	var hb := BoxMesh.new()
	hb.size = Vector3(900.0, 0.12, 0.12)   # BoxMesh.size 是 Vector3(海平线亮线: 宽×细高×薄深)
	var hm := StandardMaterial3D.new()
	hm.albedo_color = Color(0.55, 0.62, 0.70)
	hm.emission_enabled = true
	hm.emission = Color(0.40, 0.48, 0.58)
	hm.emission_energy_multiplier = 0.5
	hm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	hb.material = hm
	horizon.mesh = hb
	horizon.position = Vector3(0, -1.4, SEA_Z)
	add_child(horizon)
	# 岛影×3(远、静、神秘——时间海的入口, 无帆影)
	var rng := 53
	for i: int in range(3):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ix := float(rng % 600) - 300.0
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iz := SEA_Z + 120.0 + float(rng % 160)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var iw := 30.0 + float(rng % 40)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var ih := 6.0 + float(rng % 8)
		var island := MeshInstance3D.new()
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var im := StandardMaterial3D.new()
		im.albedo_color = Color(0.10, 0.11, 0.13)   # 剪影(玄色)
		im.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		st.set_material(im)
		_quad(st, Vector3(ix - iw / 2.0, -1.4, iz), Vector3(ix + iw / 2.0, -1.4, iz), Vector3(ix + iw * 0.25, -1.4 + ih, iz), Vector3(ix - iw * 0.15, -1.4 + ih * 0.4, iz))
		island.mesh = st.commit()
		add_child(island)

# ═══════════ 天空暗示(云卷云舒的占位——薄云带) ═══════════

func _build_sky_hint() -> void:
	# 三条薄云带(远天, 极低亮度——真正的云留给 DayNight 天色+将来天气联动)
	var rng := 71
	for i: int in range(3):
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var cy := 30.0 + float(rng % 25)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var cz := SEA_Z + 180.0 + float(rng % 200)
		rng = (rng * 1103515245 + 12345) & 0x7fffffff
		var cw := 200.0 + float(rng % 250)
		var cloud := MeshInstance3D.new()
		var cb := BoxMesh.new()
		cb.size = Vector3(cw, 1.2, 6.0)
		var cm := StandardMaterial3D.new()
		cm.albedo_color = Color(0.85, 0.87, 0.90)
		cm.albedo_color.a = 0.08
		cm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		cm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		cb.material = cm
		cloud.mesh = cb
		cloud.position = Vector3(0, cy, cz)
		add_child(cloud)

# ═══════════ 相机(WASD+QE 自由行走, 开局从海上看房) ═══════════

func _setup_camera() -> void:
	_cam = Camera3D.new()
	_cam.far = 3000.0
	add_child(_cam)
	_cam.make_current()
	_apply_cam()

func _apply_cam() -> void:
	_cam.position = _cam_pos
	_cam.rotation_degrees = Vector3(_pitch, _yaw, 0.0)

func _walk(delta: float) -> void:
	var speed := 5.0
	if Input.is_key_pressed(KEY_SHIFT):
		speed = 14.0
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
		_cam_pos.x = clampf(_cam_pos.x, -80.0, 80.0)
		_cam_pos.z = clampf(_cam_pos.z, -80.0, 130.0)
		_cam_pos.y = clampf(_cam_pos.y, 0.5, 80.0)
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
		_pitch = clampf(_pitch - event.relative.y * 0.15, -30.0, 70.0)
		if _snap_tween != null:
			_snap_tween.kill()
		_apply_cam()
	if event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
		Game.goto_scene("街道")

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
	_time_acc += delta
	# 明珠呼吸
	if _gem_mat != null:
		_gem_mat.emission_energy_multiplier = 0.7 + 0.25 * sin(_time_acc * 0.9 + 1.7)
	# 折光柱随太阳
	if _beam_mesh != null:
		var h := DayNight.current_hour()
		var sun_t := clampf((h - 6.0) / 12.0, 0.0, 1.0)
		var lean := (0.5 - sun_t) * 40.0
		_beam_mesh.rotation_degrees.z = lean
	# 晨昏彩虹
	if _rainbow_mat != null:
		var rb := clampf((0.42 - DayNight.energy) / 0.20, 0.0, 1.0)
		_rainbow_mat.albedo_color.a = 0.28 * rb
		_rainbow_mat.emission_energy_multiplier = 0.9 * rb

func _exit_tree() -> void:
	EventBus.safe_disconnect_all(self)
