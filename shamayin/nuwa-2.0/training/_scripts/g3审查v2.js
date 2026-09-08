// G3+ 完整静态审查 v2: 在原四查(缩进/标点/API/声明一致)上加"使用前必声明"全量扫描
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '街道.gd'), 'utf8');
let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? ' — ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? ' — ' + d : '')); } };

const lines = gd.split('\n');
const codeOnly = lines.map(l => l.split('#')[0]).join('\n');

// 1. 缩进
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0, '可疑 ' + mixed);

// 2. 代码区中文标点
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('代码区无中文标点', !cjk.test(codeOnly));

// 3. 禁用 API
const banned = ['get_last_mouse_velocity', 'ui_zoom', 'HemisphereLight3D', 'change_scene_to_file'];
chk('无禁用API', banned.every(b => !codeOnly.includes(b)));

// 4. 成员变量: 使用前必声明(本轮事故类型)
const memberDecls = new Set([...gd.matchAll(/var (_[a-z_]+)\s*[:=]/g)].map(m => m[1]));
const funcDecls = new Set([...gd.matchAll(/func (_[a-z_]+)\(/g)].map(m => m[1]));
const usedIdents = new Set([...codeOnly.matchAll(/\b(_[a-z_]{2,})\b/g)].map(m => m[1]));
const undeclared = [...usedIdents].filter(u => !memberDecls.has(u) && !funcDecls.has(u) && !['_ready', '_process', '_unhandled_input', '_exit_tree', '_delta', '_notification'].includes(u));
chk('使用的 _ 标识符全部有声明', undeclared.length === 0, undeclared.length ? '未声明: ' + undeclared.join(',') : '全 ' + usedIdents.size + ' 个标识符有源');

// 5. 轨道四变量
for (const v of ['_orbit_mode', '_orbit_yaw', '_orbit_pitch', '_orbit_dist']) {
  chk(v + ' 已声明且被使用', new RegExp('var ' + v).test(gd) && codeOnly.includes(v + ' '));
}
chk('轨道入口(RIGHT/MIDDLE)', codeOnly.includes('MOUSE_BUTTON_RIGHT') && codeOnly.includes('MOUSE_BUTTON_MIDDLE'));
chk('机头对准(look_at)', codeOnly.includes('look_at(target'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
