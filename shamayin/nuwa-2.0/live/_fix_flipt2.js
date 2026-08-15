const fs = require('fs');
let t = fs.readFileSync('_flip_test.js', 'utf8');
t = t.replace("ok('clamp 翻转（下限）', s.includes('const rightLimit = -4 * STEP + (vw / (2 * visualScale));') && s.includes('if (viewX < rightLimit)'));",
  "ok('地标锚定 clamp（右 0.6~0.9）', s.includes('const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;') && s.includes('const hi = c0 + (vw * 0.9 - vw / 2) / visualScale;'));");
t = t.replace(`ok('clamp 下限正确（480）', rightLimit === 480);
ok('clamp 后右边缘 = 呼吸边右端', (480 - vw / 2) / STEP === -4);`,
`// 地标锚定区间（翻转后）
const c0 = 0.5 * STEP;
const lo = c0 + (vw * 0.6 - vw / 2);
const hi = c0 + (vw * 0.9 - vw / 2);
ok('锚定区间 lo=148 hi=532', lo === 148 && hi === 532);
ok('首进 viewX=340 在区间内（地标右 1/4）', 340 >= lo && 340 <= hi);
ok('展开到 hi：地标在右 0.9', ((hi - c0) + vw / 2) === vw * 0.9);
ok('回卷到 lo：地标在右 0.6', ((lo - c0) + vw / 2) === vw * 0.6);`);
fs.writeFileSync('_flip_test.js', t);
console.log('flip_test updated');
