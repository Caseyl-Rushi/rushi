extends Control
# 如是 · 环视空间 + 两个全息界面
# 一张连续长卷，惯性滑动模拟转头环视
# 契约壁区域 → 向前推 → 街道全息展开
# 阳台区域 → 向外推 → 星球全息展开
# 返回：从四周合上缩回

var camera_x: float = 0.0       # 当前视角位置（长卷上的坐标）
var velocity_x: float = 0.0     # 惯性速度
var dragging: bool = false
var drag_last_x: float = 0.0
var drag_last_time: int = 0
var animating: bool = false

# 连续长卷
var panorama: Control
var panorama_width: float = 0.0

# 两个全息界面
var holo_street: Control
var holo_planet: Control

# 当前状态
enum State { ROOM, STREET_HOLO, PLANET_HOLO }
var state: State = State.ROOM

# 触发区域（在长卷上的 x 坐标范围）
var zone_contract: Vector2  # 契约壁区域 [x_start, x_end]
var zone_balcony: Vector2   # 阳台区域 [x_start, x_end]

var ww: float = 1920.0
var wh: float = 1080.0

# 惯性参数
const FRICTION: float = 0.92
const MIN_VELOCITY: float = 1.0


func _ready():
	var vs = get_viewport_rect().size
	if vs.x > 0:
		ww = vs.x; wh = vs.y

	set_anchors_preset(PRESET_FULL_RECT)
	set_size(Vector2(ww, wh))
	mouse_filter = MOUSE_FILTER_STOP

	_build_panorama()
	_build_holo_street()
	_build_holo_planet()

	# 初始视角：阳台区域（中间偏右）
	camera_x = zone_balcony.x


func _build_panorama():
	# 空间顺序: 契约壁 | 阳台 | 工作面 | 留白角落
	# 每段宽度相同，紧密排列
	var section_w = ww * 0.9  # 每段略窄于屏幕，产生"转头看到一部分上一段"的效果
	var tex_paths = [
		"res://assets/wall_qiyue.jpg",    # 段0: 契约壁
		"res://assets/wall_yangtai.jpg",   # 段1: 阳台
		"res://assets/wall_gongzuo.jpg",   # 段2: 工作面
		"res://assets/wall_liubai.jpg",    # 段3: 留白角落
	]
	var labels = ["契约壁", "阳台", "工作面", "留白角落"]

	panorama_width = section_w * 4
	zone_contract = Vector2(section_w * 0 + section_w * 0.3, section_w * 0 + section_w * 0.7)  # 契约壁中心
	zone_balcony  = Vector2(section_w * 1 + section_w * 0.3, section_w * 1 + section_w * 0.7)  # 阳台中心

	panorama = Control.new()
	panorama.set_size(Vector2(panorama_width, wh))
	panorama.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(panorama)

	for i in range(4):
		var sec = Control.new()
		sec.set_position(Vector2(i * section_w, 0))
		sec.set_size(Vector2(section_w, wh))
		sec.mouse_filter = MOUSE_FILTER_IGNORE

		var tex = TextureRect.new()
		tex.set_size(Vector2(section_w, wh))
		tex.texture = load(tex_paths[i])
		tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tex.stretch_mode = TextureRect.STRETCH_SCALE
		tex.mouse_filter = MOUSE_FILTER_IGNORE
		sec.add_child(tex)

		var lb = Label.new()
		lb.text = labels[i]
		lb.add_theme_font_size_override("font_size", 28)
		lb.add_theme_color_override("font_color", Color(1, 1, 1, 0.7))
		lb.set_position(Vector2(section_w / 2 - 40, 30))
		sec.add_child(lb)

		panorama.add_child(sec)

	# 起始视角
	_apply_camera()


func _build_holo_street():
	holo_street = Control.new()
	holo_street.set_size(Vector2(ww, wh))
	holo_street.visible = false
	holo_street.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(holo_street)

	var bg = ColorRect.new()
	bg.set_size(Vector2(ww, wh))
	bg.color = Color(0.95, 0.88, 0.82)
	holo_street.add_child(bg)

	var lb = Label.new()
	lb.text = "街道 · 中卷"
	lb.add_theme_font_size_override("font_size", 42)
	lb.set_position(Vector2(40, 40))
	holo_street.add_child(lb)

	var hint = Label.new()
	hint.text = "从四周合上 → 返回"
	hint.add_theme_font_size_override("font_size", 20)
	hint.set_position(Vector2(40, 100))
	holo_street.add_child(hint)


func _build_holo_planet():
	holo_planet = Control.new()
	holo_planet.set_size(Vector2(ww, wh))
	holo_planet.visible = false
	holo_planet.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(holo_planet)

	var bg = ColorRect.new()
	bg.set_size(Vector2(ww, wh))
	bg.color = Color(0.12, 0.22, 0.38)
	holo_planet.add_child(bg)

	var lb = Label.new()
	lb.text = "星球 · 大卷"
	lb.add_theme_font_size_override("font_size", 42)
	lb.add_theme_color_override("font_color", Color(0.9, 0.9, 1.0))
	lb.set_position(Vector2(40, 40))
	holo_planet.add_child(lb)

	var hint = Label.new()
	hint.text = "缩进退出 → 返回"
	hint.add_theme_font_size_override("font_size", 20)
	hint.add_theme_color_override("font_color", Color(0.65, 0.65, 0.75))
	hint.set_position(Vector2(40, 100))
	holo_planet.add_child(hint)


# ==================== 相机 ====================

func _apply_camera():
	# 把长卷平移到 camera_x 在屏幕中央
	var offset = -camera_x + ww / 2
	offset = clamp(offset, -(panorama_width - ww), 0.0)
	panorama.position.x = offset


# ==================== 拖拽 / 惯性 ====================

func _gui_input(event: InputEvent):
	if state != State.ROOM or animating:
		return

	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			if event.double_click:
				_try_trigger_from(camera_x)
			elif event.pressed:
				dragging = true
				drag_last_x = event.position.x
				drag_last_time = Time.get_ticks_msec()
				velocity_x = 0.0
			else:
				dragging = false

	if event is InputEventMouseMotion and dragging:
		var dx = event.position.x - drag_last_x
		camera_x -= dx
		camera_x = clamp(camera_x, ww / 2, panorama_width - ww / 2)
		_apply_camera()

		var dt = Time.get_ticks_msec() - drag_last_time
		if dt > 0:
			velocity_x = -dx / (dt / 1000.0)  # px/sec
		drag_last_x = event.position.x
		drag_last_time = Time.get_ticks_msec()


func _process(delta: float):
	if state != State.ROOM or dragging or animating:
		return

	if abs(velocity_x) < MIN_VELOCITY:
		velocity_x = 0.0
		return

	camera_x += velocity_x * delta * 0.3  # 缩放到合适的手感
	camera_x = clamp(camera_x, ww / 2, panorama_width - ww / 2)
	_apply_camera()
	velocity_x *= FRICTION


# ==================== 键盘 ====================

func _input(event: InputEvent):
	if not (event is InputEventKey and event.pressed):
		return

	match state:
		State.ROOM:
			match event.keycode:
				KEY_LEFT:
					camera_x -= ww * 0.3
					camera_x = clamp(camera_x, ww / 2, panorama_width - ww / 2)
					_apply_camera()
					velocity_x = 0.0
				KEY_RIGHT:
					camera_x += ww * 0.3
					camera_x = clamp(camera_x, ww / 2, panorama_width - ww / 2)
					_apply_camera()
					velocity_x = 0.0
				KEY_SPACE:
					_try_trigger_from(camera_x)
		State.STREET_HOLO, State.PLANET_HOLO:
			if event.keycode == KEY_ESCAPE:
				_close_holo()


# ==================== 触发 ====================

func _try_trigger_from(pos: float):
	if pos >= zone_contract.x and pos <= zone_contract.y:
		_open_street_holo()
	elif pos >= zone_balcony.x and pos <= zone_balcony.y:
		_open_planet_holo()


# ==================== 街道全息：向前一步 → 数字闪过 → 展开 ====================

func _open_street_holo():
	if animating: return
	animating = true
	state = State.STREET_HOLO

	# 1. 画面向前推（缩放模拟）
	var t1 = create_tween()
	panorama.pivot_offset = Vector2(ww / 2, wh / 2)
	t1.tween_property(panorama, "scale", Vector2(1.08, 1.08), 0.3)\
		.set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
	t1.tween_property(panorama, "modulate:a", 0.6, 0.3)
	await t1.finished

	# 2. 数字闪过（用白色闪烁模拟）
	holo_street.visible = true
	holo_street.modulate = Color(1, 1, 1, 0.8)
	await get_tree().create_timer(0.1).timeout
	holo_street.modulate = Color(1, 1, 1, 0.3)
	await get_tree().create_timer(0.1).timeout
	holo_street.modulate = Color(1, 1, 1, 0.9)
	await get_tree().create_timer(0.08).timeout

	# 3. 全息街道从中心展开
	holo_street.modulate = Color(1, 1, 1, 1)
	holo_street.pivot_offset = Vector2(ww / 2, wh / 2)
	holo_street.scale = Vector2(0.05, 0.05)
	holo_street.modulate.a = 0.0

	var t2 = create_tween()
	t2.set_parallel(true)
	t2.tween_property(holo_street, "scale", Vector2(1.0, 1.0), 0.5)\
		.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_BACK)
	t2.tween_property(holo_street, "modulate:a", 1.0, 0.5)
	await t2.finished

	animating = false


# ==================== 星球全息：向外推 → 坠落缩放 ====================

func _open_planet_holo():
	if animating: return
	animating = true
	state = State.PLANET_HOLO

	# 1. 画面向前推
	var t1 = create_tween()
	panorama.pivot_offset = Vector2(ww / 2, wh / 2)
	t1.tween_property(panorama, "scale", Vector2(1.12, 1.12), 0.25)\
		.set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
	t1.tween_property(panorama, "modulate:a", 0.5, 0.25)
	await t1.finished

	# 2. 坠落——星球从下端中心放大填满
	holo_planet.visible = true
	holo_planet.pivot_offset = Vector2(ww / 2, wh)
	holo_planet.scale = Vector2(0.05, 0.05)
	holo_planet.modulate.a = 0.0

	var t2 = create_tween()
	t2.set_parallel(true)
	t2.tween_property(holo_planet, "scale", Vector2(1.0, 1.0), 0.7)\
		.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	t2.tween_property(holo_planet, "modulate:a", 1.0, 0.7)
	await t2.finished

	animating = false


# ==================== 关掉全息：从四周合上 / 缩回 ====================

func _close_holo():
	if animating: return
	animating = true

	if state == State.STREET_HOLO:
		# 街道从四周向中心合上
		holo_street.pivot_offset = Vector2(ww / 2, wh / 2)
		var t = create_tween()
		t.set_parallel(true)
		t.tween_property(holo_street, "scale", Vector2(0.05, 0.05), 0.4)\
			.set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
		t.tween_property(holo_street, "modulate:a", 0.0, 0.4)
		await t.finished
		holo_street.visible = false
		holo_street.scale = Vector2(1.0, 1.0)
		holo_street.modulate.a = 1.0

	elif state == State.PLANET_HOLO:
		# 星球缩回下端中心点
		holo_planet.pivot_offset = Vector2(ww / 2, wh)
		var t = create_tween()
		t.set_parallel(true)
		t.tween_property(holo_planet, "scale", Vector2(0.05, 0.05), 0.4)\
			.set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
		t.tween_property(holo_planet, "modulate:a", 0.0, 0.4)
		await t.finished
		holo_planet.visible = false
		holo_planet.scale = Vector2(1.0, 1.0)
		holo_planet.modulate.a = 1.0

	# 回到环视
	state = State.ROOM
	var t2 = create_tween()
	t2.set_parallel(true)
	t2.tween_property(panorama, "scale", Vector2(1.0, 1.0), 0.3)\
		.set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	t2.tween_property(panorama, "modulate:a", 1.0, 0.3)
	await t2.finished

	animating = false
