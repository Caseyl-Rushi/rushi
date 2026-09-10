// G1 静态校验: 正式 Godot 项目的结构与规则(不开 Godot)
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
let pass = 0, fail = 0;
const failList = [];
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? ' — ' + d : '')); } else { fail++; failList.push(n); console.log('  ✗ ' + n + (d ? ' — ' + d : '')); } };

console.log('== 1. 项目结构 ==');
chk('project.godot 存在', fs.existsSync(path.join(ROOT, 'project.godot')));
const proj = fs.readFileSync(path.join(ROOT, 'project.godot'), 'utf8');
chk('主场景=阳台', proj.includes('res://scenes/阳台.tscn'));
chk('四个 Autoload(Game/EventBus/WorldData/DayNight)', proj.includes('Game=') && proj.includes('EventBus=') && proj.includes('WorldData=') && proj.includes('DayNight='));
chk('4.6 + Forward Plus', proj.includes('"4.6"') && proj.includes('Forward Plus'));
for (const d of ['scenes', 'scripts', 'assets/components', 'data']) {
  chk('目录 ' + d, fs.existsSync(path.join(ROOT, d)));
}

console.log('== 2. 资产与数据 ==');
const comps = fs.readdirSync(path.join(ROOT, 'assets/components')).filter(f => f.endsWith('.glb'));
chk('Kenney 11 件 GLB', comps.length === 11, '实际 ' + comps.length);
chk('colormap.png 同目录(GLB外部贴图自动解析)', fs.existsSync(path.join(ROOT, 'assets/components/colormap.png')));
const wd = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8'));
chk('world.json 完整(59点/6区块/6金点)', wd.river.centerline.length === 59 && wd.zones.length === 6 && wd.nodes.length === 6);

console.log('== 3. 脚本规则 ==');
const gdFiles = {};
for (const f of ['Game.gd', 'EventBus.gd', 'WorldData.gd', 'DayNight.gd', '阳台.gd', '街道.gd']) {
  gdFiles[f] = fs.readFileSync(path.join(ROOT, 'scripts', f), 'utf8');
}
// 缩进(tab, 无混用)
for (const [f, src] of Object.entries(gdFiles)) {
  const lines = src.split('\n');
  let mixed = 0;
  for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
  chk(f + ' 缩进纯tab', mixed === 0, '可疑行 ' + mixed);
  const codeOnly = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');
  const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
  chk(f + ' 代码区无中文标点', !cjk.test(codeOnly));
}
// 场景文件引用
const balcony = fs.readFileSync(path.join(ROOT, 'scenes/阳台.tscn'), 'utf8');
const street = fs.readFileSync(path.join(ROOT, 'scenes/街道.tscn'), 'utf8');
chk('阳台.tscn→阳台.gd', balcony.includes('res://scripts/阳台.gd'));
chk('街道.tscn→街道.gd', street.includes('res://scripts/街道.gd'));

console.log('== 4. 单例契约 ==');
chk('Game: goto_scene + 只释放 current_scene(v5 契约)', gdFiles['Game.gd'].includes('goto_scene') && gdFiles['Game.gd'].includes('current_scene') && !gdFiles['Game.gd'].includes('change_scene_to_file'));
chk('EventBus: 信号与 web 版对齐', gdFiles['EventBus.gd'].includes('render_refresh') && gdFiles['EventBus.gd'].includes('npc_talked'));
chk('WorldData: dy_at 与 web 同算法(线性插值)', gdFiles['WorldData.gd'].includes('dy_at') && gdFiles['WorldData.gd'].includes('river_point'));
chk('DayNight: 九键曲线+真实时钟+四季+街灯', gdFiles['DayNight.gd'].includes('SKY_KEYS') && gdFiles['DayNight.gd'].includes('get_time_dict_from_system') && gdFiles['DayNight.gd'].includes('SEASON_TINT') && gdFiles['DayNight.gd'].includes('lamp_on'));
chk('DayNight: 两场景接入', gdFiles['街道.gd'].includes('DayNight.create_rig') && gdFiles['阳台.gd'].includes('DayNight.create_rig'));
chk('WorldData: world.json 从 data/ 加载', gdFiles['WorldData.gd'].includes('res://data/world.json'));
chk('街道: GLTFDocument 装载 + WorldData 自检', gdFiles['街道.gd'].includes('GLTFDocument') && gdFiles['街道.gd'].includes('WorldData.river_length_km()'));
chk('双向切换(阳台→街道→阳台)', /Game\.goto_scene\("街道"\)/.test(gdFiles['阳台.gd']) && /Game\.goto_scene\("阳台"\)/.test(gdFiles['街道.gd']));

// API 黑名单(4.x 已废弃/不存在——昨日事故类型)
for (const [f, src] of Object.entries(gdFiles)) {
  const codeOnly = src.split('\n').map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');
  const banned = ['get_last_mouse_velocity', 'ui_zoom', 'instance(', '.empty()', 'OS.get_ticks_msec'];
  const hit = banned.filter(b => codeOnly.includes(b));
  chk(f + ' 无禁用API', hit.length === 0, hit.length ? '命中: ' + hit.join(',') : '');
}

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
require('fs').writeFileSync(__dirname + '/_fails.json', JSON.stringify(failList));
process.exit(fail ? 1 : 0);
