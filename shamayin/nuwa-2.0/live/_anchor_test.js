// 锚点方向修复验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('zoomAt 锚点用统一函数', s.includes('let wx = screenToWorldX(ax);') && s.includes('let wy = screenToWorldY(ay);'));
ok('阳台 wrap 保留', s.includes("if (sceneMode === 'balcony') {  // 房间环视：锚点回绕到有效范围"));
ok('不再有旧阳台公式锚点', !s.includes('let wx = viewX + (ax - vw2 / 2) / visualScale;'));

// 模拟：街道翻转下锚点与渲染互逆（指向屏幕右 = 地标方向）
const viewX = 10000, vw = 1280, scale = 1, street = true;
const w2sX = wpx => street ? (viewX - wpx) * scale + vw / 2 : (wpx - viewX) * scale + vw / 2;
const s2wX = sx => street ? viewX - (sx - vw / 2) / scale : viewX + (sx - vw / 2) / scale;
// 随机 50 组互逆
let allInv = true;
for (let i = 0; i < 50; i++) {
  const sx = Math.random() * vw;
  const back = w2sX(s2wX(sx));
  if (Math.abs(back - sx) > 1e-6) allInv = false;
}
ok('锚点与渲染互逆（随机 50 组）', allInv);
// 卷尾附近：指向内容区（屏幕左侧=内容）→ 锚点在画卷内
const wx = s2wX(200);  // 屏幕左侧 = col 大（内容方向）
ok('指向内容 → 锚点在画卷内', wx > viewX - 400 && wx < viewX);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
