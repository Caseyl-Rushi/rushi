// G4 v3 审查: 清单五条落地验证 + 通用四查
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? ' — ' + d : '')); } else { fail++; failNames.push(n); console.log('  ✗ ' + n + (d ? ' — ' + d : '')); } };

const lines = gd.split('\n');
const codeOnly = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');

console.log('== 清单五条 ==');
chk('① 有顶(天花板面板)', /_add_glow_panel[\s\S]*?WALL_H \+ 0\.075/.test(gd));
chk('② 墙与顶微发光(非黑墙)', gd.includes('_add_glow_panel') && gd.includes('emission_energy_multiplier') && !/Color\(0\.055, 0\.06, 0\.085\)/.test(gd.replace('WALL_BASE := Color(0.135', '')) );
const blackCheck = /0\.055,\s*0\.06,\s*0\.085/.test(gd);
chk('②b 旧黑墙色已除', !blackCheck);
chk('③ 栏杆金属反光(metallic 0.9 / rough 0.18)', gd.includes('metallic = 0.9') && gd.includes('roughness = 0.18'));
chk('④ 格子架=整面墙(6×8矩阵, 非博古架)', gd.includes('rows := 6') && gd.includes('cols := 8') && gd.includes('层板') && gd.includes('竖隔'));
chk('⑤ 现代桌椅(石墨灰一体+单柱脚+微倾靠背)', gd.includes('哑光石墨灰') && gd.includes('pedestal') && gd.includes('微倾靠背'));

console.log('== 通用四查 ==');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0);
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('代码区(剥字符串)无中文标点', !cjk.test(codeOnly));
const banned = ['change_scene_to_file', 'HemisphereLight3D', 'get_last_mouse_velocity'];
chk('无禁用API', banned.every(b => !codeOnly.includes(b)));
const decls = new Set([...gd.matchAll(/var (_[a-z_]+)\s*[:=]/g)].map(m => m[1]));
const funcs = new Set([...gd.matchAll(/func (_[a-z_]+)\(/g)].map(m => m[1]));
const used = new Set([...codeOnly.matchAll(/\b(_[a-z_]{2,})\b/g)].map(m => m[0]));
const undeclared = [...used].filter(u => !decls.has(u) && !funcs.has(u) && !['_ready', '_process', '_unhandled_input', '_exit_tree'].includes(u));
chk('声明使用一致', undeclared.length === 0, undeclared.join(',') || '');

console.log('== 光的感觉(重读定义) ==');
chk('微发光是常态(墙+顶+地全 emissive)', (gd.match(/_add_glow_panel/g) || []).length >= 6);
chk('银河屋蓝紫底(非黑非灰)', gd.includes('Color(0.135, 0.145, 0.22)'));
chk('呼吸终端保留', gd.includes('_terminal_breathe'));
chk('拾光名牌保留', gd.includes('"拾 光"'));
chk('翻书入街保留', /goto_scene/.test(gd) && /KEY_SPACE/.test(gd));   // 在原文(含字符串)上查——剥字符串会误伤带参数调用

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
fs.writeFileSync(__dirname + '/_g4fails.json', JSON.stringify({ pass: pass, fail: fail, names: failNames }));
process.exit(fail ? 1 : 0);
