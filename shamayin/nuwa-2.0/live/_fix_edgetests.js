const fs = require('fs');
// flip_test：锚定断言更新（右 0.7 单下限）
let t = fs.readFileSync('_flip_test.js', 'utf8');
t = t.replace("ok('地标锚定 clamp（右 0.6~0.9）', s.includes('const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;') && s.includes('const hi = c0 + (vw * 0.9 - vw / 2) / visualScale;'));",
  "ok('右端锚定 clamp（右 0.7 单下限·左无限）', s.includes('const lo = c0 + (vw * 0.7 - vw / 2) / visualScale;'));");
t = t.replace(`ok('锚定区间 lo=148 hi=532', lo === 148 && hi === 532);
ok('首进 viewX=340 在区间内（地标右 1/4）', 340 >= lo && 340 <= hi);
ok('展开到 hi：地标在右 0.9', ((hi - c0) + vw / 2) === vw * 0.9);
ok('回卷到 lo：地标在右 0.6', ((lo - c0) + vw / 2) === vw * 0.6);`,
`const lo = c0 + (vw * 0.7 - vw / 2);
ok('回卷锚定 lo（地标右 0.7）', ((lo - c0) + vw / 2) === vw * 0.7);
ok('首进 viewX=340 ≥ lo（可自由展开）', 340 >= lo);
ok('左端无上限（无限展开）', !s.includes('if (viewX > hi)'));`);
fs.writeFileSync('_flip_test.js', t);

// scroll_test：锚定断言更新
let sc = fs.readFileSync('_scroll_test.js', 'utf8');
sc = sc.replace("ok('地标锚定 clamp（右 0.6~0.9）', s.includes('const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;'));",
  "ok('右端锚定 clamp（右 0.7 单下限）', s.includes('const lo = c0 + (vw * 0.7 - vw / 2) / visualScale;'));");
fs.writeFileSync('_scroll_test.js', sc);
console.log('tests updated');
