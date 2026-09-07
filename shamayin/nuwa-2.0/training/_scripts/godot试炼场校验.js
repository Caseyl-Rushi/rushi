// Godot 试炼场静态校验: 不开 Godot, 用文本规则验证项目完整性
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot-trial');
let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? ' — ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? ' — ' + d : '')); } };

console.log('== 1. 项目文件 ==');
chk('project.godot 存在', fs.existsSync(path.join(ROOT, 'project.godot')));
const proj = fs.readFileSync(path.join(ROOT, 'project.godot'), 'utf8');
chk('主场景指向 scenes/街角.tscn', proj.includes('res://scenes/街角.tscn'));
chk('Godot 4.x 配置', proj.includes('config_version=5'));

console.log('== 2. 场景文件 ==');
const tscn = fs.readFileSync(path.join(ROOT, 'scenes/街角.tscn'), 'utf8');
chk('tscn 引用主脚本', tscn.includes('res://scripts/街角.gd'));
chk('tscn 格式头合法(format=3)', tscn.includes('[gd_scene') && tscn.includes('format=3'));

console.log('== 3. 主脚本(gd) ==');
const gd = fs.readFileSync(path.join(ROOT, 'scripts/街角.gd'), 'utf8');
// 缩进一致性(gd 只允许 tab 或空格, 混用报错)
const lines = gd.split('\n');
let mixed = 0, tabLines = 0;
for (const l of lines) { if (/^\t/.test(l)) tabLines++; if (/^\t* /.test(l) && l.match(/^\t* {1,4}\S/)) mixed++; }
chk('缩进用 tab(无混合)', tabLines > 0 && mixed === 0, 'tab行=' + tabLines + ' 可疑混用=' + mixed);
chk('extends Node3D', gd.includes('extends Node3D'));
chk('心象卡09: 真实时钟', gd.includes('get_time_dict_from_system'));
chk('心象卡09: 底色+灯效', gd.includes('background_color') && gd.includes('light_energy'));
chk('轨道相机(拖拽+缩放)', gd.includes('MOUSE_BUTTON_LEFT') && gd.includes('cam_dist'));
chk('@export 调试旋钮', gd.includes('@export var time_scale') && gd.includes('@export var use_real_clock'));
chk('无中文标点进代码(注释外)', (() => {
  // 用 Unicode 转义避免正则字面量里弯引号被存成 ASCII 引号的坑(本次事故源)
  const cjkMarks = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
  const codeOnly = lines.map(l => l.split('#')[0]).join('\n');
  return !cjkMarks.test(codeOnly);
})(), '字符串字面量以外的中文标点会炸解析');
// 常见 API 拼写(4.x)——v2 修复后的正确形态(黑名单只查代码区, 剥离注释)
chk('Godot 4 API 用法(sanity)', (() => {
  const codeOnly = lines.map(l => l.split('#')[0]).join('\n');
  return gd.includes('rad_to_deg') && gd.includes('_unhandled_input') && gd.includes('MOUSE_BUTTON_WHEEL_UP') && !codeOnly.includes('get_last_mouse_velocity') && !codeOnly.includes('ui_zoom');
})());

console.log('== 4. readme ==');
chk('readme 存在且含运行说明', fs.readFileSync(path.join(ROOT, 'readme.md'), 'utf8').includes('F5'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
