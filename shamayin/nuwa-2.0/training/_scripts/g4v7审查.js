// G4 v7 观沧海审查
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../../godot');
const gd = fs.readFileSync(path.join(ROOT, 'scripts', '阳台.gd'), 'utf8');
let pass = 0, fail = 0;
const failNames = [];
const chk = (n, c) => { if (c) pass++; else { fail++; failNames.push(n); } };

const lines = gd.split('\n');
const codeStripped = lines.map(l => l.split('#')[0]).join('\n').replace(/"[^"]*"/g, '""');

console.log('== 施工清单七件 ==');
chk('山体(梯形+护山, 玄色占位)', gd.includes('_build_mountain') && gd.includes('前斜面'));
chk('基座(平+厚重+月白前缘描边)', gd.includes('_build_base') && gd.includes('BASE_H := 2.2'));
chk('一层(北混凝土+南玻璃幕墙+竖梃)', gd.includes('_build_floor1') && gd.includes('WALL_CONCRETE') && gd.includes('mull'));
chk('楼梯(开放踏步12级沿西墙)', gd.includes('_build_stair') && gd.includes('steps := 12'));
chk('二层(北墙0.6高+南玻璃+楼板退进)', gd.includes('_build_floor2') && gd.includes('F2_H * 0.6'));
chk('平台(挑出+玻璃栏板+底面月白灯)', gd.includes('_build_platform') && gd.includes('under'));
chk('脊线(旗杆+双坡6段+雨棚+明珠+折光+彩虹)', gd.includes('_build_roof_ridge') && gd.includes('RIDGE_RISE := 0.5'));

console.log('== 关键参数 ==');
chk('脊坡度 tan0.5≈26.6°<30°', gd.includes('RIDGE_RISE := 0.5'));
chk('脊末探出(ridge_z1 = HALF_D + PLAT_D + 3.5)', gd.includes('ridge_z1 := HALF_D + PLAT_D + 3.5'));
chk('海(SEA 60m+海平线+岛影3无帆影)', gd.includes('SEA_Z := 60.0') && gd.includes('岛影×3') && !/帆/.test(codeStripped));
chk('出檐收窄(roof_w=6.2 不做翼状)', gd.includes('HALF_W - 0.8'));
chk('天暗示(薄云带3条)', gd.includes('_build_sky_hint'));
chk('明珠呼吸', gd.includes('_gem_mat') && gd.includes('sin(_time_acc * 0.9'));
chk('折光挂太阳', gd.includes('sun_t') && gd.includes('_beam_mesh.rotation_degrees.z'));
chk('晨昏彩虹', gd.includes('0.42 - DayNight.energy'));
chk('density 默认 0(盖房期)', gd.includes('@export var density: int = 0'));
chk('开局镜头(西南望: 房+海同框)', gd.includes('Vector3(-30.0, 10.0, 30.0)') && gd.includes('_yaw: float = 130.0'));

console.log('== 通用 ==');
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
const bad = [];
for (let i = 0; i < lines.length - 1; i++) {
  if (/^func /.test(lines[i])) {
    const n = lines[i + 1];
    if (n.trim().length && !n.startsWith('\t')) bad.push(lines[i].slice(0, 30));
  }
}
chk('函数体缩进完整', bad.length === 0);
chk('无悬空废行(and 表达式)', !/\d and \d/.test(codeStripped));
// 循环类型标注
chk('数组循环类型标注', !/for \w+ in \[/.test(codeStripped));

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
if (failNames.length) console.log('失败: ' + JSON.stringify(failNames));
fs.writeFileSync(__dirname + '/_g4v7fails.json', JSON.stringify({ pass, fail, names: failNames }));
process.exit(fail ? 1 : 0);
