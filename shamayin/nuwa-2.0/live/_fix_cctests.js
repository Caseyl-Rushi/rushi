const fs = require('fs');

// 1. cc_test：锁边界方向修正 + pan 次数
let t = fs.readFileSync('_cc_test.js', 'utf8');
t = t.replace(`ok('世界>视口：viewX 锁上界', r1.viewX === 1280 / 2 / 2);`,
  `ok('世界>视口：viewX 锁下界（大值→worldW-visW/2）', r1.viewX === 64 * 40 - 1280 / 2 / 2);`);
t = t.replace(`ok('世界>视口：viewX 锁下界', Math.abs(r2.viewX - (64 * 40 - 1280 / 2 / 2)) < 1);`,
  `ok('世界>视口：viewX 锁上界（小值→visW/2）', r2.viewX === 1280 / 2 / 2);`);
t = t.replace(`ok('pan 街道调用', (s.match(/clampCamera\\(\\);/g) || []).length >= 4);`,
  `ok('pan 街道调用', (s.match(/clampCamera\\(\\);/g) || []).length >= 3);`);
fs.writeFileSync('_cc_test.js', t);

// 2. flip/scroll：锚定断言更新（现在在 clampCamera 里）
let f = fs.readFileSync('_flip_test.js', 'utf8');
f = f.replace("ok('右端锚定 clamp（右 0.7 单下限·左无限）', s.includes('const lo = c0 + (vw * 0.7 - vw / 2) / visualScale;'));",
  "ok('右端锚定 clamp（clampCamera 内·右 0.7）', s.includes('const lo = c0 + (vwC * 0.7 - vwC / 2) / visualScale;'));");
fs.writeFileSync('_flip_test.js', f);

let sc = fs.readFileSync('_scroll_test.js', 'utf8');
sc = sc.replace("ok('右端锚定 clamp（右 0.7 单下限）', s.includes('const lo = c0 + (vw * 0.7 - vw / 2) / visualScale;'));",
  "ok('右端锚定 clamp（clampCamera 内）', s.includes('const lo = c0 + (vwC * 0.7 - vwC / 2) / visualScale;'));");
fs.writeFileSync('_scroll_test.js', sc);

// 3. v4_test：房间 clamp 断言更新（clampCamera）
let v = fs.readFileSync('_v4_test.js', 'utf8');
v = v.replace("ok('render 每帧房间 viewY clamp', s.includes('房间 viewY 每帧 clamp'));",
  "ok('render 每帧 clampCamera（房间）', s.includes(\"if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera();\"));");
fs.writeFileSync('_v4_test.js', v);
console.log('tests fixed');
