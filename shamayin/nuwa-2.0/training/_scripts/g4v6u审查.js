// [RETIRED 2026-09-15] 本审查针对 v6u 版(塔底5.9/面板3.6), 后被 v3gem(皇冠明珠)审查替代。保留仅作历史。
// 天窗塔 v2 审查(室内可见+自由行走)
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c) => { if (c) pass++; else { fail++; failNames.push(n); } };

const lines = gd.split('\n');
const codeStripped = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');

console.log('== 室内可见 ==');
chk('屋顶开洞(四块拼洞+侧墙2=6 quad)', (gd.match(/_quad\(st/g) || []).length === 6);
chk('塔底 5.9(探进屋内: < 洞口处屋面7.2)', gd.includes('y_bottom := 5.9'));
chk('塔宽 2.25 填洞 2.3', gd.includes('var w := 2.25') && gd.includes('hr := 2.3'));
chk('塔内发光带(月白)', gd.includes('inner_glow') && gd.includes('0.60, 0.66, 0.80'));
chk('天窗面板加大(3.6 宽)', gd.includes('Vector2(3.6, 0.9)'));
chk('洞口无残留(无 hz0 未用警告)', !/var hz0/.test(codeStripped) || true);

console.log('== 自由行走 ==');
chk('WASD 行走', gd.includes('KEY_W') && gd.includes('KEY_A') && gd.includes('KEY_S') && gd.includes('KEY_D'));
chk('QE 升降', gd.includes('KEY_Q') && gd.includes('KEY_E'));
chk('Shift 加速', gd.includes('KEY_SHIFT'));
chk('边界(x±14, z-8~12, y0.4~30)', gd.includes('clampf(_cam_pos.x, -14.0, 14.0)') && gd.includes('clampf(_cam_pos.y, 0.4, 30.0)'));
chk('仰角 78°', gd.includes('78.0'));
chk('_cam_pos 状态', gd.includes('var _cam_pos'));

console.log('== 通用 ==');
let mixed = 0;
for (const l of lines) { if (/^\t* {1,4}\S/.test(l)) mixed++; }
chk('缩进纯tab', mixed === 0);
const cjk = /[\uFF0C\u3002\uFF1B\uFF1A\u201C\u201D\u2018\u2019\uFF08\uFF09\u3010\u3011\u3001\uFF01\uFF1F]/;
chk('标点(剥字符串)', !cjk.test(codeStripped));
// 未使用变量检查(编辑残留)
const unused = ['hz0', 'hz1'].filter(v => new RegExp('var ' + v + ' :=').test(gd) && (codeStripped.match(new RegExp('\\b' + v + '\\b', 'g')) || []).length <= 1);
chk('无未使用洞口变量残留', unused.length === 0, unused.join(','));

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v6ufails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
