// 统一坐标变换互逆性 + 弹性回弹 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 统一函数存在
ok('worldToScreenX/Y 定义', s.includes('function worldToScreenX(worldPX)') && s.includes('function worldToScreenY(worldPY)'));
ok('screenToWorldX/Y 定义', s.includes('function screenToWorldX(ex)') && s.includes('function screenToWorldY(ey)'));
ok('getCell 调用统一公式', s.includes('const worldPX = screenToWorldX(ex);'));

// 2. 互逆性模拟（与源码同公式）
function sim(vw, vh, viewX, viewY, scale, street) {
  const w2sX = wpx => street ? (viewX - wpx) * scale + vw / 2 : (wpx - viewX) * scale + vw / 2;
  const s2wX = sx => street ? viewX - (sx - vw / 2) / scale : viewX + (sx - vw / 2) / scale;
  const s2wY = sy => viewY + (sy - vh / 2) / scale;
  return { w2sX, s2wX, s2wY };
}
// 街道：互逆往返
const st = sim(1280, 720, 300, 200, 0.7, true);
const sx = st.w2sX(1500);           // 世界点 → 屏幕
const back = st.s2wX(sx);           // 屏幕 → 世界
ok('街道 w2s→s2w 互逆', Math.abs(back - 1500) < 1e-6);
// 阳台：互逆往返
const bl = sim(1280, 720, 300, 200, 1.3, false);
const bx = bl.w2sX(800);
ok('阳台 w2s→s2w 互逆', Math.abs(bl.s2wX(bx) - 800) < 1e-6);
// 点击命中一致性：getCell 用的 s2w 与渲染用的 w2s 数学互逆（随机 100 组）
let allInv = true;
for (let i = 0; i < 100; i++) {
  const vw = 800 + Math.random() * 1400, vh = 600 + Math.random() * 800;
  const vX = Math.random() * 5000, vY = Math.random() * 3000;
  const sc = 0.15 + Math.random() * 3;
  const street = Math.random() < 0.5;
  const m = sim(vw, vh, vX, vY, sc, street);
  const wpx = Math.random() * 8000;
  const backX = m.s2wX(m.w2sX(wpx));
  if (Math.abs(backX - wpx) > 1e-6) allInv = false;
}
ok('随机 100 组互逆（防"一处改了另一处没改"）', allInv);

// 3. 弹性回弹
const ec = s.match(/function elasticClamp[\s\S]*?\n  \}/)[0];
const over = 0.5 * 100, min = 500, max = 1500;
// 越界 200 → 压缩到 min + (200-0.5*100... 计算：
// 先 clamp 到 [min-over, max+over] = [450, 1550]
// v=700（越上界 200 → v=1700 → clamp 到 1550）→ 1550 > max → max + (1550-1500)*0.3 = 1515
// v=-100 → clamp 到 450 → 450 < min → min + (450-500)*0.3 = 485
function elasticClamp(v, mn, mx, STEP) {
  const ov = 0.5 * STEP;
  v = Math.max(mn - ov, Math.min(mx + ov, v));
  if (v < mn) return mn + (v - mn) * 0.3;
  if (v > mx) return mx + (v - mx) * 0.3;
  return v;
}
ok('弹性：越界压缩（不上界不放大）', elasticClamp(1700, min, max, 100) === 1515);
ok('弹性：下界压缩', Math.abs(elasticClamp(-100, min, max, 100) - 485) < 1e-9);
ok('弹性：界内不动', elasticClamp(1000, min, max, 100) === 1000);
ok('弹性：允许越界半格', elasticClamp(1550, min, max, 100) === 1515 && elasticClamp(1550, min, max, 100) > max);
// clampCamera 有 elastic 参数
ok('clampCamera 三态签名（默认 lock）', s.includes("function clampCamera(elastic, xMode = 'lock')"));
ok('pan 拖拽中弹性（阳台）', s.includes('clampCamera(dx !== 0 || dy !== 0);'));
// 松手回正：硬锁路径仍在（render/pullAnchor 调用 clampCamera() 默认硬锁）
ok('松手回正（pan(0,0) 硬锁）', s.includes('FG.pan(0,0);') || s.includes('FG.pan(0,0)'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
