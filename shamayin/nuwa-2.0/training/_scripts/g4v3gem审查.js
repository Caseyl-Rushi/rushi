// v3 皇冠明珠审查
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c) => { if (c) pass++; else { fail++; failNames.push(n); } };

const lines = gd.split('\n');
const codeStripped = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');

console.log('== 卡33 三件 ==');
chk('三棱柱(皇冠明珠: 21顶点=2端面+5纵面)', (() => { const seg = gd.slice(gd.indexOf('皇冠明珠'), gd.indexOf('# 塔内发光带')); return (seg.match(/st2\.add_vertex/g) || []).length === 21; })());
chk('明珠内芯光(呼吸)', gd.includes('_gem_mat') && gd.includes('sin(_time_acc * 0.9 + 1.7)'));
chk('折光柱(挂太阳角度)', gd.includes('_beam_mesh.rotation_degrees.z = lean'));
chk('晨昏彩虹(energy<0.42 现形)', gd.includes('0.42 - DayNight.energy'));
chk('三棱材质(半透明 a=0.55 低粗糙)', gd.includes('a = 0.55') && gd.includes('roughness = 0.08'));

console.log('== 语法与残留 ==');
chk('废行(and 表达式)已清', !gd.includes('4.65 and gy'));
chk('side 类型标注(学费7)', gd.includes('for side: float in'));
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0);
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('标点(剥字符串)', !cjk.test(codeStripped));
const decls = new Set([...gd.matchAll(/var (_[a-z_]+)\s*[:=]/g)].map(m => m[1]));
const funcs = new Set([...gd.matchAll(/func (_[a-z_]+)\(/g)].map(m => m[1]));
const used = new Set([...codeStripped.matchAll(/\b(_[a-z_]{2,})\b/g)].map(m => m[0]));
const undeclared = [...used].filter(u => !decls.has(u) && !funcs.has(u) && !['_ready', '_process', '_unhandled_input', '_exit_tree'].includes(u));
chk('声明使用一致', undeclared.length === 0);

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v3gemfails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
