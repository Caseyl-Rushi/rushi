// G4 v6 形体重生审查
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

console.log('== 形体(卡29/32) ==');
chk('15×11(HALF_W 7.5 / HALF_D 5.5)', gd.includes('HALF_W := 7.5') && gd.includes('HALF_D := 5.5'));
chk('北低 3.4', gd.includes('H_N := 3.4'));
chk('南高 7.8', gd.includes('H_S := 7.8'));
chk('尖角 10.0', gd.includes('SPIKE_H := 10.0'));
chk('尖角四棱锥(SurfaceTool 四三角)', gd.includes('_build_spike') && (gd.match(/st\.add_vertex\(tip\)/g) || []).length === 4);
chk('梯形侧墙(quad)', gd.includes('_quad(st') && gd.includes('H_S, HALF_D'));
chk('北段厚顶(融山体 2.2m)', gd.includes('0.35, 2.2'));
chk('主斜顶(北 3.4→南 7.8)', /H_N \+ 0\.3, -HALF_D \+ 2\.2/.test(gd));

console.log('== 卡27-31 ==');
chk('通顶格子架(8行×11列 ≈5.1m 南段)', gd.includes('_build_shelf_tower') && gd.includes('rows := 8') && gd.includes('cols := 11'));
chk('拓黄灯带', gd.includes('0.90, 0.70, 0.40'));
chk('复合墙(工作区北段矮书立+挂画)', gd.includes('矮书立') && gd.includes('hang'));
chk('窗边座(卡28 调剂)', gd.includes('窗边座') && gd.includes('cushion'));
chk('茶炉(光域7.0)', gd.includes('omni_range = 7.0'));

console.log('== 保留 ==');
chk('密度系统', gd.includes('@export var density'));
chk('名牌/文字流/终端/翻书', gd.includes('"拾 光"') && gd.includes('_flow_channels') && gd.includes('_term_mat') && /KEY_SPACE/.test(gd));
chk('天窗(星点12粒)', gd.includes('range(12)'));
chk('远村灯16粒', gd.includes('range(16)'));
chk('仰角52°', gd.includes('52.0'));

console.log('== 通用 ==');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0);
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('标点(剥字符串)', !cjk.test(codeStripped));
const decls = new Set([...gd.matchAll(/var (_[a-z_]+)\s*[:=]/g)].map(m => m[1]));
const funcs = new Set([...gd.matchAll(/func (_[a-z_]+)\(/g)].map(m => m[1]));
const used = new Set([...codeOnly.matchAll(/\b(_[a-z_]{2,})\b/g)].map(m => m[0]));
const undeclared = [...used].filter(u => !decls.has(u) && !funcs.has(u) && !['_ready', '_process', '_unhandled_input', '_exit_tree'].includes(u));
chk('声明使用一致', undeclared.length === 0);
// SurfaceTool 三角顶点数=3的倍数(每 quad 6, 尖角 12, 侧墙 6)
const spikeSeg = gd.slice(gd.indexOf('func _build_spike'), gd.indexOf('func _build_contract_wall'));
chk('尖角顶点 12(4面×3)', (spikeSeg.match(/st\.add_vertex/g) || []).length === 12);

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v6fails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
