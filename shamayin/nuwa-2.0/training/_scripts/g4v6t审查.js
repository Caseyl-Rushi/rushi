// 天窗塔审查
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c) => { if (c) pass++; else { fail++; failNames.push(n); } };

const lines = gd.split('\n');
const codeStripped = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');

console.log('== 天窗塔 ==');
chk('塔身四坡(8三角=24顶点)', (() => { const seg = gd.slice(gd.indexOf('func _build_spike'), gd.indexOf('# 主斜顶面高度')); return (seg.match(/st\.add_vertex/g) || []).length === 24; })());
chk('底骑屋面(_roof_y 嵌入)', gd.includes('_roof_y(3.8) - 0.08') && gd.includes('_roof_y(5.4) - 0.08'));
chk('塔顶脊线 8.2', gd.includes('y1 := 8.2'));
chk('天窗面板(月白微透 a=0.32)', gd.includes('a = 0.32') && gd.includes('0.55, 0.62, 0.78'));
chk('天窗灌光(OmniLight)', gd.includes('shaft') && gd.includes('omni_range = 9.0'));
chk('天窗星点 6 粒', gd.includes('range(6)'));
chk('尖角残留清除(无 SPIKE_H 引用)', !/SPIKE_H/.test(gd.replace(/const SPIKE_H := 10.2/, '').replace(/# 尖角顶高(刺天)/, '')));

console.log('== 通用 ==');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0);
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('标点(剥字符串)', !cjk.test(codeStripped));
const decls = new Set([...gd.matchAll(/var (_[a-z_]+)\s*[:=]/g)].map(m => m[1]));
const funcs = new Set([...gd.matchAll(/func (_[a-z_]+)\(/g)].map(m => m[1]));
const used = new Set([...codeStripped.replace(/"[^"]*"/g, '""').matchAll(/\b(_[a-z_]{2,})\b/g)].map(m => m[0]));
const undeclared = [...used].filter(u => !decls.has(u) && !funcs.has(u) && !['_ready', '_process', '_unhandled_input', '_exit_tree'].includes(u));
chk('声明使用一致', undeclared.length === 0);

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v6tfails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
