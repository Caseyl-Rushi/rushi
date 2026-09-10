// 复现校验所有 chk 条件, 找 false 项(避开内联转义, 全部走 RegExp 构造)
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const proj = fs.readFileSync(path.join(ROOT, 'project.godot'), 'utf8');
const files = {};
for (const f of ['Game.gd', 'EventBus.gd', 'WorldData.gd', 'DayNight.gd', '阳台.gd', '街道.gd']) {
  files[f] = fs.readFileSync(path.join(ROOT, 'scripts', f), 'utf8');
}
const tscnB = fs.readFileSync(path.join(ROOT, 'scenes/阳台.tscn'), 'utf8');
const tscnS = fs.readFileSync(path.join(ROOT, 'scenes/街道.tscn'), 'utf8');
const checks = [
  ['主场景=阳台', proj.includes('res://scenes/阳台.tscn')],
  ['DayNight autoload', proj.includes('DayNight=')],
  ['阳台tscn引用', tscnB.includes('res://scripts/阳台.gd')],
  ['街道tscn引用', tscnS.includes('res://scripts/街道.gd')],
  ['EventBus信号', files['EventBus.gd'].includes('render_refresh') && files['EventBus.gd'].includes('npc_talked')],
  ['WorldData dy_at', files['WorldData.gd'].includes('dy_at') && files['WorldData.gd'].includes('river_point')],
  ['DayNight 九键', files['DayNight.gd'].includes('SKY_KEYS') && files['DayNight.gd'].includes('get_time_dict_from_system')],
  ['DayNight 两场景', files['街道.gd'].includes('DayNight.create_rig') && files['阳台.gd'].includes('DayNight.create_rig')],
  ['双向切换', new RegExp('Game' + String.fromCharCode(92) + '.goto_scene' + String.fromCharCode(92) + '(' + String.fromCharCode(92) + '"街道' + String.fromCharCode(92) + '"' + String.fromCharCode(92) + ')').test(files['阳台.gd'])],
];
let fails = 0;
checks.forEach(c => { if (!c[1]) { fails++; console.log('FALSE:', c[0]); } });
console.log(fails === 0 ? '全部条件在此复现中通过——失败项在别处(缩进/标点循环内)' : '找到 ' + fails + ' 个');
// 标点检查(剥字符串版)
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
for (const [f, src] of Object.entries(files)) {
  const codeOnly = src.split('\n').map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');
  if (cjk.test(codeOnly)) console.log('标点FAIL:', f);
}
// 缩进
for (const [f, src] of Object.entries(files)) {
  let mixed = 0;
  for (const l of src.split('\n')) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
  if (mixed > 0) console.log('缩进FAIL:', f, mixed);
}
console.log('复现完毕');
