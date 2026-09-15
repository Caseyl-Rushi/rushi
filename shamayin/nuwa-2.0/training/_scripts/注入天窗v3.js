// 替换天窗塔函数段(v3) + 补状态变量 + _process 折光动态
const fs = require('fs');
const ROOT = 'A:/如是AI/shamayin/nuwa-2.0';
let gd = fs.readFileSync(ROOT + '/godot/scripts/阳台.gd', 'utf8');
const newFn = fs.readFileSync('A:/如是AI/.openclaw/tmp/spike_v3.gd', 'utf8').replace(/\r\n/g, '\n');

// 1. 替换函数段
const i1 = gd.indexOf('func _build_spike');
const i2 = gd.indexOf('# 主斜顶面高度');
if (i1 < 0 || i2 < 0) { console.error('段定位失败'); process.exit(1); }
gd = gd.slice(0, i1) + newFn + gd.slice(i2);

// 2. 补状态变量(在 _fire_light 声明后)
if (!gd.includes('_gem_mat')) {
  gd = gd.replace('var _fire_light: OmniLight3D = null',
    'var _fire_light: OmniLight3D = null\nvar _gem_mat: StandardMaterial3D = null      # 皇冠明珠(卡33)\nvar _shaft_light: OmniLight3D = null        # 折光柱光源\nvar _beam_mesh: MeshInstance3D = null       # 折光柱面\nvar _rainbow_mat: StandardMaterial3D = null # 晨昏彩虹');
}

// 3. _process 加折光动态(在 _fire_light 呼吸后)
const procAnchor = '_fire_light.light_energy = 1.1 + 0.28 * sin(_time_acc * 3.3) + 0.14 * sin(_time_acc * 7.1 + 1.0)';
if (gd.includes(procAnchor) && !gd.includes('_beam_mesh.rotation')) {
  const dyn = `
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
		_gem_mat.emission_energy_multiplier = 0.7 + 0.25 * sin(_time_acc * 0.9 + 1.7)`;
  gd = gd.replace(procAnchor, procAnchor + dyn);
}

fs.writeFileSync(ROOT + '/godot/scripts/阳台.gd', gd);
console.log('[OK] v3 注入完成');
// 复核
const g2 = fs.readFileSync(ROOT + '/godot/scripts/阳台.gd', 'utf8');
['_gem_mat', '_beam_mesh', '_rainbow_mat', '皇冠明珠', 'sun_t', '0.42 - DayNight.energy'].forEach(k => console.log(k + ':', g2.includes(k)));
const lines = g2.split('\n');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
console.log('缩进:' + mixed);
