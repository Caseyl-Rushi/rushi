// G4 v4 审查: 大开间+半开放落地验证
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c, d) => { if (c) { pass++; } else { fail++; failNames.push(n); } };

const lines = gd.split('\n');
const codeOnly = lines.map(l => l.split('#')[0]).join('\n');
const codeStripped = codeOnly.replace(/"[^"]*"/g, '""');

console.log('== A+B 结构 ==');
chk('大开间 12×9(HALF_W 6.0 / HALF_D 4.5)', gd.includes('HALF_W := 6.0') && gd.includes('HALF_D := 4.5'));
chk('层高 3.8(LOFT 感)', gd.includes('WALL_H := 3.8'));
chk('南面敞开(侧柱+顶梁而非整墙)', /^\t_add_glow_panel/gm.test(gd) && (gd.match(/^\t_add_glow_panel/gm) || []).length === 8);
chk('户外平台(DECK_D 2.2 木质感)', gd.includes('DECK_D := 2.2') && gd.includes('0.30, 0.24, 0.18'));
chk('金属栏杆(六柱双杆)', gd.includes('metallic = 0.9') && gd.includes('[-6.0, -3.6, -1.2, 1.2, 3.6, 6.0]'));

console.log('== 内容分区 ==');
chk('茶席(矮桌+坐垫+壶)', gd.includes('茶席') && gd.includes('0.9, 0.3, 0.55'));
chk('阅读角(呼吸落地灯+矮凳)', gd.includes('阅读角') && gd.includes('_lamp_mat'));
chk('睡眠角(低榻+枕+边几)', gd.includes('睡眠角') && gd.includes('2.0, 0.25, 1.5'));
chk('植物两株(向光而生)', gd.includes('植物两株') && gd.includes('4.8, 3.2'));
chk('矮柜', gd.includes('矮柜'));
chk('中央大地毯', gd.includes('4.2, 3.0'));
chk('格子架 5x10(总高2.6在墙内, 格0.9x0.45展示比例)', gd.includes('cols := 10') && gd.includes('rows := 5') && gd.includes('cw := 0.9') && gd.includes('ch := 0.45'));

console.log('== 保留项 ==');
chk('微发光壳(8面板: 顶/地/北/东/西/柱x2/梁)', (gd.match(/^\t_add_glow_panel/gm) || []).length === 8);
chk('名牌拾光', gd.includes('"拾 光"'));
chk('三通道文字流', gd.includes('_flow_channels'));
chk('月白呼吸终端', gd.includes('_term_mat'));
chk('翻书入街', /KEY_SPACE/.test(gd));
chk('双呼吸相位错开(灯 vs 终端)', gd.includes('sin(_time_acc * 0.8 + 2.0)') && gd.includes('sin(_time_acc * 1.1)'));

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
chk('声明使用一致', undeclared.length === 0, undeclared.join(','));

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败项: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v4fails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
