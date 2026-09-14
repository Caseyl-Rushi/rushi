// G4 v5 雪屋版审查: 七条启发落地 + 通用
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c) => { if (c) pass++; else { fail++; failNames.push(n); } };

const lines = gd.split('\n');
const codeOnly = lines.map(l => l.split('#')[0]).join('\n');
const codeStripped = codeOnly.replace(/"[^"]*"/g, '""');

console.log('== 七条启发 ==');
chk('① 层高 5.8', gd.includes('WALL_H := 5.8'));
chk('② 玻璃幕墙(黑细框+横档 1.0/2.5)', gd.includes('_build_glass_wall') && gd.includes('for hy in [1.0, 2.5'));
chk('③ 茶炉(炭火+呼吸光)', gd.includes('_fire_light') && gd.includes('sin(_time_acc * 3.3)'));
chk('④ 格子架灯带(拓黄系洗墙)', gd.includes('strip') && gd.includes('0.90, 0.70, 0.40'));
chk('⑤ 天窗(睡眠角上方+星空)', gd.includes('天窗') || gd.includes('sky') && gd.includes('star'));
chk('面板数=8(顶4+墙3+地1)', (gd.match(/^\t_add_glow_panel/gm) || []).length === 8);
chk('⑥ 生活痕迹(盖毯/烛灯/陶罐)', gd.includes('blanket') && gd.includes('lantern') && gd.includes('jar'));
chk('⑦ 冷暖(大地冷灰蓝+远村灯点)', gd.includes('0.10, 0.12, 0.15') && gd.includes('远村灯火'));

console.log('== 保留项 ==');
chk('密度系统', gd.includes('@export var density'));
chk('名牌拾光', gd.includes('"拾 光"'));
chk('三通道文字流', gd.includes('_flow_channels'));
chk('月白终端', gd.includes('_term_mat'));
chk('翻书入街', /KEY_SPACE/.test(gd));
chk('金属栏杆', gd.includes('metallic = 0.9'));
chk('仰望空间(仰角上限45°)', gd.includes('45.0'));

console.log('== 通用 ==');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0);
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('标点(剥字符串)', !cjk.test(codeStripped));
const banned = ['change_scene_to_file', 'HemisphereLight3D', 'get_last_mouse_velocity'];
chk('无禁用API', banned.every(b => !codeStripped.includes(b)));
const decls = new Set([...gd.matchAll(/var (_[a-z_]+)\s*[:=]/g)].map(m => m[1]));
const funcs = new Set([...gd.matchAll(/func (_[a-z_]+)\(/g)].map(m => m[1]));
const used = new Set([...codeOnly.matchAll(/\b(_[a-z_]{2,})\b/g)].map(m => m[0]));
const undeclared = [...used].filter(u => !decls.has(u) && !funcs.has(u) && !['_ready', '_process', '_unhandled_input', '_exit_tree'].includes(u));
chk('声明使用一致', undeclared.length === 0);
// 遗留死码检查: _build_shelf_wall 里 v5 写残的孤立块(strip/sbm/strip_mat 声明未用的三个悬空行)
const shelfSeg = gd.slice(gd.indexOf('func _build_shelf_wall'), gd.indexOf('func _build_living_zones'));
const dangling = /var strip := MeshInstance3D\.new\(\)\n\tvar sbm := BoxMesh\.new\(\)\n\tvar strip_mat/.test(shelfSeg);
chk('无悬空残留(v5 编辑遗留)', !dangling);

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v5fails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
