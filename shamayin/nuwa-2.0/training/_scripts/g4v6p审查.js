// v6+ 斜顶整墙架审查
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

console.log('== 斜顶整墙架 ==');
chk('墙高函数 _wall_h_at', gd.includes('func _wall_h_at(z: float)'));
chk('梯形背板(SurfaceTool 同形)', gd.includes('_wall_h_at(-HALF_D)') && gd.includes('_wall_h_at(HALF_D)'));
chk('铺满整墙(≈13列)', /cols := int\(HALF_D \* 2\.0 \/ cw\)/.test(gd));
chk('逐列收形(按墙高定层数)', gd.includes('rows_here := int((local_h - 0.3) / ch)'));
chk('沿上沿(顶部留 0.25 呼吸)', gd.includes('- 0.25'));
chk('循环变量类型标注(学费7)', gd.includes('for col: int in'));
chk('竖隔到该处上沿', gd.includes('seg_h := _wall_h_at(zc)'));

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

// 几何复核(node 侧)
const H_N = 3.4, H_S = 7.8, HD = 5.5, cw = 0.82, ch = 0.58;
const wallH = z => H_N + (z + HD) / (HD * 2) * (H_S - H_N);
const cols = Math.floor(HD * 2 / cw);
chk('列数=' + cols + '(北端≈4层→南端≈11层)', cols >= 12 && cols <= 14);
const northRows = Math.floor((wallH(-HD + cw / 2) - 0.25 - 0.3) / ch);
const southRows = Math.floor((wallH(HD - cw / 2) - 0.25 - 0.3) / ch);
chk('北端层数' + northRows + '(低)→南端' + southRows + '(高)——阶梯收形', northRows >= 3 && southRows >= 10);
chk('北端架顶' + (0.3 + northRows * ch).toFixed(1) + '<墙高' + wallH(-HD).toFixed(1), 0.3 + northRows * ch < wallH(-HD));

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v6pfails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
